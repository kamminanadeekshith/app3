import uuid
import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user

router = APIRouter(tags=["mcp"])


# ---------- 1. Browser MCP: Warn before shopping ----------
class CheckUrlRequest(BaseModel):
    url: str

class CheckUrlResponse(BaseModel):
    shopping_site: bool
    warning: str

@router.post("/browser/check-url", response_model=CheckUrlResponse)
def check_url(payload: CheckUrlRequest):
    url_lower = payload.url.lower()
    shopping_keywords = ["amazon", "ebay", "flipkart", "walmart", "shopify", "myntra", "target", "aliexpress"]
    is_shopping = any(k in url_lower for k in shopping_keywords)
    
    warning_msg = ""
    if is_shopping:
        warning_msg = "Discretionary spending warning: You are visiting an online shopping site. Buying non-essential items will impact your commitment goals."
        
    return CheckUrlResponse(shopping_site=is_shopping, warning=warning_msg)


# ---------- 2. Files MCP: Read uploaded document ----------
class FileReadResponse(BaseModel):
    filename: str
    content_preview: str
    char_count: int

@router.post("/files/read", response_model=FileReadResponse)
async def read_uploaded_document(file: UploadFile = File(...)):
    try:
        content = await file.read()
        text = content.decode("utf-8", errors="ignore")
        return FileReadResponse(
            filename=file.filename or "unknown",
            content_preview=text[:1000],  # preview first 1000 chars
            char_count=len(text)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read file: {e}")


# ---------- 3. Calendar MCP: Track goal deadline ----------
class GoalDeadline(BaseModel):
    goal_id: str
    title: str
    target_date: datetime.datetime
    days_remaining: int
    status: str

@router.get("/calendar/deadlines", response_model=list[GoalDeadline])
def get_goal_deadlines(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    goals = db.query(models.Goal).filter(models.Goal.user_id == user.id).all()
    results = []
    now = datetime.datetime.now(datetime.timezone.utc)
    
    for g in goals:
        # Normalize target_date to offset-aware to avoid mixing offset-naive and offset-aware datetimes
        t_date = g.target_date
        if t_date.tzinfo is None:
            t_date = t_date.replace(tzinfo=datetime.timezone.utc)
        
        diff = t_date - now
        days_left = diff.days
        
        status_desc = "On track"
        if days_left < 0:
            status_desc = "Past deadline"
        elif days_left <= 7:
            status_desc = "Urgent: Deadline near"
            
        results.append(GoalDeadline(
            goal_id=g.id,
            title=g.title,
            target_date=g.target_date,
            days_remaining=days_left,
            status=status_desc
        ))
    return results


# ---------- 4. Notification MCP: Send budget alerts ----------
class BudgetAlertRequest(BaseModel):
    amount: float = Field(gt=0)
    wallet_type: str

class BudgetAlertResponse(BaseModel):
    alert_triggered: bool
    alert_message: str

@router.post("/notifications/budget-check", response_model=BudgetAlertResponse)
def check_budget_alert(
    payload: BudgetAlertRequest,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    wallet = db.query(models.Wallet).filter(
        models.Wallet.user_id == user.id,
        models.Wallet.type == models.WalletType(payload.wallet_type)
    ).first()
    
    if not wallet:
        raise HTTPException(status_code=404, detail="Wallet not found")
        
    bal = float(wallet.balance)
    alert = False
    msg = ""
    
    # Alert if transfer exceeds 50% of wallet balance
    if payload.amount > (bal * 0.5):
        alert = True
        msg = f"Alert: Transfer of ₹{payload.amount:.2f} exceeds 50% of your current {wallet.type.value} wallet balance (₹{bal:.2f})."
    # Alert if balance is low
    elif bal < 100:
        alert = True
        msg = f"Alert: Your {wallet.type.value} wallet balance is low (₹{bal:.2f})."
        
    return BudgetAlertResponse(alert_triggered=alert, alert_message=msg)


# ---------- 5. Banking MCP: Simulate payment ----------
class SimulatePaymentRequest(BaseModel):
    amount: float = Field(gt=0)
    merchant: str

class SimulatePaymentResponse(BaseModel):
    status: str
    message: str
    transaction_id: str
    remaining_balance: float

@router.post("/banking/pay", response_model=SimulatePaymentResponse)
def simulate_payment(
    payload: SimulatePaymentRequest,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    main_wallet = db.query(models.Wallet).filter(
        models.Wallet.user_id == user.id,
        models.Wallet.type == models.WalletType.main
    ).first()
    
    if not main_wallet:
        raise HTTPException(status_code=404, detail="Main wallet not found")
        
    if float(main_wallet.balance) < payload.amount:
        raise HTTPException(status_code=400, detail="Insufficient funds in Main wallet")
        
    # Execute direct payment
    main_wallet.balance = float(main_wallet.balance) - payload.amount
    
    tx_id = uuid.uuid4().hex
    db.add(models.Transaction(
        id=tx_id,
        wallet_id=main_wallet.id,
        amount=payload.amount,
        type=models.TransactionType.debit,
        description=f"Banking Payment: {payload.merchant}",
        category="shopping"
    ))
    db.commit()
    
    return SimulatePaymentResponse(
        status="completed",
        message=f"Payment of ₹{payload.amount:.2f} to {payload.merchant} completed successfully.",
        transaction_id=tx_id,
        remaining_balance=float(main_wallet.balance)
    )
