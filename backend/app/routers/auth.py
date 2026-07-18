from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from .. import models, schemas
from ..auth import create_access_token, hash_value, verify_value
from ..database import get_db
from ..deps import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=schemas.TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: schemas.RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists")

    user = models.User(email=payload.email, hashed_password=hash_value(payload.password))
    db.add(user)
    db.flush()

    # Seed the wallets every account starts with (Main, Savings).
    main_wallet = models.Wallet(user_id=user.id, type=models.WalletType.main, balance=2000)
    wallets = [
        main_wallet,
        models.Wallet(
            user_id=user.id,
            type=models.WalletType.savings,
            balance=0,
            pin_hash=hash_value(payload.savings_pin),
        ),
    ]
    db.add_all(wallets)
    db.flush()

    # Log the signup credit transaction
    signup_transaction = models.Transaction(
        wallet_id=main_wallet.id,
        amount=2000.0,
        type=models.TransactionType.credit,
        description="Signup bonus allowance (₹2000)",
        category="bonus"
    )
    db.add(signup_transaction)
    db.commit()

    token = create_access_token(subject=user.id)
    return schemas.TokenResponse(access_token=token)


@router.post("/token", response_model=schemas.TokenResponse)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not verify_value(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token(subject=user.id)
    return schemas.TokenResponse(access_token=token)


@router.get("/me", response_model=schemas.UserOut)
def get_me(user: models.User = Depends(get_current_user)):
    return user


@router.get("/others", response_model=list[str])
def get_others(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    users = db.query(models.User).filter(models.User.id != user.id).all()
    return [u.email for u in users]
