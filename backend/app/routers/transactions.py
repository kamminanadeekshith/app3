from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user

router = APIRouter(prefix="/api/transactions", tags=["transactions"])


@router.get("", response_model=list[schemas.TransactionOut])
def list_transactions(
    wallet_type: str | None = Query(default=None),
    limit: int = Query(default=50, le=200),
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    query = (
        db.query(models.Transaction)
        .join(models.Wallet, models.Transaction.wallet_id == models.Wallet.id)
        .filter(models.Wallet.user_id == user.id)
    )
    if wallet_type:
        query = query.filter(models.Wallet.type == models.WalletType(wallet_type))

    return (
        query.order_by(models.Transaction.created_at.desc())
        .limit(limit)
        .all()
    )
