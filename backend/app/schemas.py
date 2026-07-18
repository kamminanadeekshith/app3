from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# ---------- Auth ----------
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    savings_pin: str = Field(min_length=4, max_length=4, description="4-digit PIN for the savings wallet")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: str
    email: EmailStr
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Wallets ----------
class WalletOut(BaseModel):
    id: str
    type: str
    balance: float

    class Config:
        from_attributes = True


class TransferRequest(BaseModel):
    from_wallet_type: str
    to_wallet_type: str
    amount: float = Field(gt=0)
    goal_id: Optional[str] = None
    description: Optional[str] = None
    pin: Optional[str] = Field(default=None, min_length=4, max_length=4)


class TransferResult(BaseModel):
    status: str  # completed | blocked_requires_emergency | blocked_pin_required
    message: str
    emergency_request_id: Optional[str] = None
    wallets: Optional[list[WalletOut]] = None


class P2PTransferRequest(BaseModel):
    from_wallet_type: str
    to_user_email: str
    amount: float = Field(gt=0)
    pin: Optional[str] = Field(default=None, min_length=4, max_length=4)


class VerifyPinRequest(BaseModel):
    pin: str = Field(min_length=4, max_length=4)


class VerifyPinResult(BaseModel):
    verified: bool


# ---------- Goals ----------
class GoalCreate(BaseModel):
    title: str
    target_amount: float = Field(gt=0)
    target_date: datetime
    strict_mode: bool = False
    threshold: float = 100


class GoalOut(BaseModel):
    id: str
    title: str
    target_amount: float
    target_date: datetime
    strict_mode: bool
    threshold: float
    completed: bool
    savings_wallet_id: str
    current_balance: float = 0

    class Config:
        from_attributes = True


# ---------- Emergency workflow ----------
class EmergencyRequestOut(BaseModel):
    id: str
    goal_id: str
    amount: float
    extracted_text: Optional[str] = None
    ai_analysis: Optional[str] = None
    recommendation: Optional[str] = None
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class EmergencyConfirmResult(BaseModel):
    status: str
    message: str


# ---------- Transactions ----------
class TransactionOut(BaseModel):
    id: str
    wallet_id: str
    amount: float
    type: str
    description: str
    category: str
    created_at: datetime

    class Config:
        from_attributes = True


# ---------- Chat ----------
class ChatRequest(BaseModel):
    message: str


class ChatResponse(BaseModel):
    reply: str
