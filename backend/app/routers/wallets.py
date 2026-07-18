from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import verify_value
from ..database import get_db
from ..deps import get_current_user

router = APIRouter(prefix="/api/wallets", tags=["wallets"])


def _get_wallet(db: Session, user: models.User, wallet_type: str) -> models.Wallet:
    try:
        wtype = models.WalletType(wallet_type)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Unknown wallet type '{wallet_type}'")
    wallet = (
        db.query(models.Wallet)
        .filter(models.Wallet.user_id == user.id, models.Wallet.type == wtype)
        .first()
    )
    if not wallet:
        raise HTTPException(status_code=404, detail=f"{wallet_type} wallet not found")
    return wallet


@router.get("", response_model=list[schemas.WalletOut])
def list_wallets(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    return db.query(models.Wallet).filter(models.Wallet.user_id == user.id).all()


@router.post("/savings/verify-pin", response_model=schemas.VerifyPinResult)
def verify_savings_pin(
    payload: schemas.VerifyPinRequest,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    wallet = _get_wallet(db, user, "savings")
    if not wallet.pin_hash or not verify_value(payload.pin, wallet.pin_hash):
        raise HTTPException(status_code=401, detail="Incorrect savings PIN")
    return schemas.VerifyPinResult(verified=True)


@router.post("/transfer", response_model=schemas.TransferResult)
def transfer(
    payload: schemas.TransferRequest,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    from_wallet = _get_wallet(db, user, payload.from_wallet_type)
    to_wallet = _get_wallet(db, user, payload.to_wallet_type)

    if from_wallet.id == to_wallet.id:
        raise HTTPException(status_code=400, detail="Source and destination wallets must differ")

    if from_wallet.balance < payload.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance in source wallet")

    # ---- Savings wallet has special Normal / Strict rules ----
    if from_wallet.type == models.WalletType.savings:
        goal = None
        if payload.goal_id:
            goal = (
                db.query(models.Goal)
                .filter(models.Goal.id == payload.goal_id, models.Goal.user_id == user.id)
                .first()
            )
            if not goal:
                raise HTTPException(status_code=404, detail="Goal not found")

        strict_mode = bool(goal and goal.strict_mode)
        threshold = float(goal.threshold) if goal else 100.0

        if strict_mode:
            if payload.amount > threshold:
                # Auto-approved: strict mode still lets big planned transfers
                # through, but always routes to Main, never anywhere else.
                return _execute_transfer(
                    db, from_wallet, _get_wallet(db, user, "main"), payload.amount,
                    payload.description or "Strict savings auto-approved transfer",
                    goal_id=payload.goal_id,
                )
            else:
                return schemas.TransferResult(
                    status="blocked_requires_emergency",
                    message=(
                        f"This withdrawal is ₹{payload.amount:.2f}, at or under the "
                        f"₹{threshold:.2f} Strict Mode threshold, so it's locked. "
                        "Submit an emergency request with a receipt or invoice to "
                        "unlock it via /api/goals/{goal_id}/emergency-request."
                    ),
                )
        else:
            # Normal savings mode: PIN required for every withdrawal.
            if not payload.pin:
                return schemas.TransferResult(
                    status="blocked_pin_required",
                    message="Enter your savings wallet PIN to authorize this transfer.",
                )
            if not from_wallet.pin_hash or not verify_value(payload.pin, from_wallet.pin_hash):
                raise HTTPException(status_code=401, detail="Incorrect savings PIN")
            return _execute_transfer(
                db, from_wallet, to_wallet, payload.amount,
                payload.description or "Savings withdrawal",
                goal_id=payload.goal_id,
            )

    # ---- Any other wallet pair: plain transfer ----
    return _execute_transfer(
        db, from_wallet, to_wallet, payload.amount,
        payload.description or "Transfer",
        goal_id=payload.goal_id,
    )


def _execute_transfer(
    db: Session,
    from_wallet: models.Wallet,
    to_wallet: models.Wallet,
    amount: float,
    description: str,
    goal_id: Optional[str] = None,
) -> schemas.TransferResult:
    from_wallet.balance = float(from_wallet.balance) - amount
    to_wallet.balance = float(to_wallet.balance) + amount

    if goal_id:
        goal = db.query(models.Goal).filter(models.Goal.id == goal_id).first()
        if goal:
            if to_wallet.type == models.WalletType.savings:
                goal.current_balance = float(goal.current_balance) + amount
            elif from_wallet.type == models.WalletType.savings:
                goal.current_balance = float(goal.current_balance) - amount

    db.add(models.Transaction(
        wallet_id=from_wallet.id, amount=amount, type=models.TransactionType.debit,
        description=description, category="transfer",
    ))
    db.add(models.Transaction(
        wallet_id=to_wallet.id, amount=amount, type=models.TransactionType.credit,
        description=description, category="transfer",
    ))
    db.commit()

    wallets = db.query(models.Wallet).filter(models.Wallet.user_id == from_wallet.user_id).all()
    return schemas.TransferResult(
        status="completed",
        message=f"₹{amount:.2f} moved from {from_wallet.type.value} to {to_wallet.type.value}.",
        wallets=wallets,
    )


@router.post("/p2p-transfer", response_model=schemas.TransferResult)
def p2p_transfer(
    payload: schemas.P2PTransferRequest,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    from_wallet = _get_wallet(db, user, payload.from_wallet_type)
    
    # Verify PIN if withdrawing from savings
    if from_wallet.type == models.WalletType.savings:
        if not payload.pin:
            return schemas.TransferResult(
                status="blocked_pin_required",
                message="Enter your savings wallet PIN to authorize this transfer.",
            )
        if not from_wallet.pin_hash or not verify_value(payload.pin, from_wallet.pin_hash):
            raise HTTPException(status_code=401, detail="Incorrect savings PIN")

    if from_wallet.balance < payload.amount:
        raise HTTPException(status_code=400, detail="Insufficient balance in source wallet")

    # Find recipient user
    target_user = db.query(models.User).filter(models.User.email == payload.to_user_email).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="Recipient user not found")
        
    to_wallet = db.query(models.Wallet).filter(
        models.Wallet.user_id == target_user.id, models.Wallet.type == models.WalletType.main
    ).first()
    if not to_wallet:
        raise HTTPException(status_code=404, detail="Recipient Main wallet not found")

    if from_wallet.id == to_wallet.id:
        raise HTTPException(status_code=400, detail="Cannot transfer to yourself")

    # Execute transfer
    from_wallet.balance = float(from_wallet.balance) - payload.amount
    to_wallet.balance = float(to_wallet.balance) + payload.amount

    db.add(models.Transaction(
        wallet_id=from_wallet.id, amount=payload.amount, type=models.TransactionType.debit,
        description=f"P2P Sent to {payload.to_user_email}", category="transfer",
    ))
    db.add(models.Transaction(
        wallet_id=to_wallet.id, amount=payload.amount, type=models.TransactionType.credit,
        description=f"P2P Received from {user.email}", category="transfer",
    ))
    db.commit()

    wallets = db.query(models.Wallet).filter(models.Wallet.user_id == user.id).all()
    return schemas.TransferResult(
        status="completed",
        message=f"₹{payload.amount:.2f} successfully transferred to {payload.to_user_email}.",
        wallets=wallets,
    )
