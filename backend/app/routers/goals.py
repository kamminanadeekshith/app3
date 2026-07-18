from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user
from ..services import mcp_client

router = APIRouter(prefix="/api/goals", tags=["goals"])


def _goal_out(goal: models.Goal) -> schemas.GoalOut:
    return schemas.GoalOut(
        id=goal.id,
        title=goal.title,
        target_amount=float(goal.target_amount),
        target_date=goal.target_date,
        strict_mode=goal.strict_mode,
        threshold=float(goal.threshold),
        completed=goal.completed,
        savings_wallet_id=goal.savings_wallet_id,
        current_balance=float(goal.current_balance),
    )


@router.get("", response_model=list[schemas.GoalOut])
def list_goals(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    goals = db.query(models.Goal).filter(models.Goal.user_id == user.id).all()
    return [_goal_out(g) for g in goals]


@router.post("", response_model=schemas.GoalOut, status_code=201)
def create_goal(
    payload: schemas.GoalCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    savings_wallet = (
        db.query(models.Wallet)
        .filter(models.Wallet.user_id == user.id, models.Wallet.type == models.WalletType.savings)
        .first()
    )
    if not savings_wallet:
        raise HTTPException(status_code=404, detail="Savings wallet not found for user")

    goal = models.Goal(
        user_id=user.id,
        title=payload.title,
        target_amount=payload.target_amount,
        target_date=payload.target_date,
        savings_wallet_id=savings_wallet.id,
        strict_mode=payload.strict_mode,
        threshold=payload.threshold,
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return _goal_out(goal)


def _get_goal(db: Session, user: models.User, goal_id: str) -> models.Goal:
    goal = (
        db.query(models.Goal)
        .filter(models.Goal.id == goal_id, models.Goal.user_id == user.id)
        .first()
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    return goal


@router.post("/{goal_id}/emergency-request", response_model=schemas.EmergencyRequestOut, status_code=201)
async def create_emergency_request(
    goal_id: str,
    amount: float = Form(...),
    document: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    goal = _get_goal(db, user, goal_id)
    if not goal.strict_mode:
        raise HTTPException(status_code=400, detail="This goal is not in Strict Mode")
    if amount > float(goal.threshold):
        raise HTTPException(
            status_code=400,
            detail="Amounts above the threshold are auto-approved via /api/wallets/transfer, no document needed",
        )

    # 1. Simulate OCR extraction on the uploaded receipt/invoice.
    extracted_text = await mcp_client.call_ocr_document(document.filename or "receipt", amount)

    # 2. Simulate AI essential / non-essential analysis on the extracted text.
    analysis = await mcp_client.call_ai_analysis(extracted_text, document.filename or "receipt", amount)

    status_value = (
        models.EmergencyStatus.approved
        if analysis["recommendation"] == "essential"
        else models.EmergencyStatus.rejected
    )

    emergency = models.EmergencyRequest(
        goal_id=goal.id,
        amount=amount,
        document_url=f"uploaded://{document.filename}",
        extracted_text=extracted_text,
        ai_analysis=analysis["analysis"],
        recommendation=analysis["recommendation"],
        status=status_value,
    )
    db.add(emergency)
    db.commit()
    db.refresh(emergency)
    return emergency


@router.post("/{goal_id}/emergency-confirm", response_model=schemas.EmergencyConfirmResult)
def confirm_emergency_request(
    goal_id: str,
    emergency_request_id: str,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    goal = _get_goal(db, user, goal_id)
    emergency = (
        db.query(models.EmergencyRequest)
        .filter(models.EmergencyRequest.id == emergency_request_id, models.EmergencyRequest.goal_id == goal.id)
        .first()
    )
    if not emergency:
        raise HTTPException(status_code=404, detail="Emergency request not found")
    if emergency.status != models.EmergencyStatus.approved:
        raise HTTPException(status_code=400, detail=f"Request is '{emergency.status.value}', not approved")

    savings_wallet = goal.savings_wallet
    main_wallet = (
        db.query(models.Wallet)
        .filter(models.Wallet.user_id == user.id, models.Wallet.type == models.WalletType.main)
        .first()
    )
    amount = float(emergency.amount)
    if float(savings_wallet.balance) < amount:
        raise HTTPException(status_code=400, detail="Insufficient savings balance")

    savings_wallet.balance = float(savings_wallet.balance) - amount
    main_wallet.balance = float(main_wallet.balance) + amount
    goal.current_balance = float(goal.current_balance) - amount
    emergency.status = models.EmergencyStatus.confirmed

    db.add(models.Transaction(
        wallet_id=savings_wallet.id, amount=amount, type=models.TransactionType.debit,
        description=f"Emergency withdrawal: {goal.title}", category="emergency",
    ))
    db.add(models.Transaction(
        wallet_id=main_wallet.id, amount=amount, type=models.TransactionType.credit,
        description=f"Emergency withdrawal: {goal.title}", category="emergency",
    ))
    db.commit()

    return schemas.EmergencyConfirmResult(
        status="confirmed",
        message=f"₹{amount:.2f} transferred to your Main wallet.",
    )
