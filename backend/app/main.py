import asyncio

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models
from .database import Base, engine, SessionLocal
from .routers import ai, auth, goals, transactions, wallets, mcp

app = FastAPI(title="Tap & Save API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten this for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(wallets.router)
app.include_router(goals.router)
app.include_router(transactions.router)
app.include_router(ai.router)
app.include_router(mcp.router, prefix="/mcp")


async def add_money_periodically():
    while True:
        try:
            await asyncio.sleep(3600)  # 1 hour
            db = SessionLocal()
            try:
                main_wallets = db.query(models.Wallet).filter(models.Wallet.type == models.WalletType.main).all()
                for wallet in main_wallets:
                    wallet.balance = float(wallet.balance) + 200.0
                    transaction = models.Transaction(
                        wallet_id=wallet.id,
                        amount=200.0,
                        type=models.TransactionType.credit,
                        description="Periodic allowance (₹200)",
                        category="allowance"
                    )
                    db.add(transaction)
                db.commit()
            except Exception as e:
                db.rollback()
                print(f"Error adding periodic allowance: {e}")
            finally:
                db.close()
        except asyncio.CancelledError:
            break
        except Exception as e:
            print(f"Loop error in periodic allowance: {e}")
            await asyncio.sleep(10)


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)
    asyncio.create_task(add_money_periodically())


@app.get("/api/health")
def health():
    return {"status": "ok"}
