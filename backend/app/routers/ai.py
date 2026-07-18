from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/chat", response_model=schemas.ChatResponse)
def chat(
    payload: schemas.ChatRequest,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    wallets = db.query(models.Wallet).filter(models.Wallet.user_id == user.id).all()
    goals = db.query(models.Goal).filter(models.Goal.user_id == user.id).all()
    balances = {w.type.value: float(w.balance) for w in wallets}
    text = payload.message.lower()

    if "goal" in text or "progress" in text:
        if not goals:
            reply = "You don't have any savings goals yet — head to the Goals tab to create one."
        else:
            lines = []
            for g in goals:
                pct = 0.0
                if float(g.target_amount) > 0:
                    pct = min(100.0, float(g.savings_wallet.balance) / float(g.target_amount) * 100)
                lines.append(f"'{g.title}': {pct:.0f}% of ₹{float(g.target_amount):.0f}")
            reply = "Here's where your goals stand — " + "; ".join(lines) + "."
    elif "spend" in text or "afford" in text or "buy" in text:
        main_bal = balances.get("main", 0)
        reply = (
            f"Your Main wallet has ₹{main_bal:.2f} available. If this purchase fits inside that, "
            "you're good to go. Want me to check it against a specific goal?"
        )
    elif "balance" in text or "wallet" in text:
        reply = (
            f"Main: ₹{balances.get('main', 0):.2f} · Savings: ₹{balances.get('savings', 0):.2f}"
        )
    else:
        reply = (
            "I can help with your savings goals, wallet balances, or whether a purchase fits your "
            "budget — ask me things like 'how are my goals doing?' or 'can I afford this?'"
        )

    return schemas.ChatResponse(reply=reply)
