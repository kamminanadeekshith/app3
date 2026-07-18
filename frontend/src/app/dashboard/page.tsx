"use client";

import { useEffect, useState } from "react";
import { api, ApiError, Goal, Transaction, Wallet } from "@/lib/api";
import { WalletCard } from "@/components/WalletCard";

const WALLET_ORDER = ["main", "savings"];

export default function DashboardPage() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [others, setOthers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [fromType, setFromType] = useState("main");
  const [toType, setToType] = useState("savings");
  const [selectedGoalId, setSelectedGoalId] = useState("");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [needsPin, setNeedsPin] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "ok" | "warn" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // QR Scanner Simulation States
  const [scannedEmail, setScannedEmail] = useState("");
  const [p2pFromWallet, setP2PFromWallet] = useState("main");
  const [p2pAmount, setP2PAmount] = useState("");
  const [p2pPin, setP2PPin] = useState("");
  const [p2pNeedsPin, setP2PNeedsPin] = useState(false);
  const [p2pFeedback, setP2PFeedback] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [submittingP2P, setSubmittingP2P] = useState(false);

  async function refresh() {
    const [w, t, g, o] = await Promise.all([
      api.wallets.list(),
      api.transactions.list(),
      api.goals.list(),
      api.auth.others().catch(() => []),
    ]);
    setWallets(w);
    setTransactions(t);
    setGoals(g);
    setOthers(o);
  }

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if ((toType === "savings" || fromType === "savings") && goals.length > 0 && !selectedGoalId) {
      setSelectedGoalId(goals[0].id);
    }
  }, [toType, fromType, goals, selectedGoalId]);

  const byType = Object.fromEntries(wallets.map((w) => [w.type, w]));
  const maxBalance = Math.max(1, ...wallets.map((w) => w.balance));

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const value = parseFloat(amount);
    if (!value || value <= 0) {
      setFeedback({ tone: "error", text: "Enter a valid amount." });
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.wallets.transfer({
        from_wallet_type: fromType,
        to_wallet_type: toType,
        amount: value,
        goal_id: toType === "savings" || fromType === "savings" ? selectedGoalId || undefined : undefined,
        pin: pin || undefined,
      });
      if (result.status === "blocked_pin_required") {
        setNeedsPin(true);
        setFeedback({ tone: "warn", text: result.message });
      } else if (result.status === "blocked_requires_emergency") {
        setFeedback({ tone: "warn", text: result.message });
      } else {
        setFeedback({ tone: "ok", text: result.message });
        setAmount("");
        setPin("");
        setNeedsPin(false);
        await refresh();
      }
    } catch (err) {
      setFeedback({ tone: "error", text: err instanceof ApiError ? err.message : "Transfer failed." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleP2PTransfer(e: React.FormEvent) {
    e.preventDefault();
    setP2PFeedback(null);
    const value = parseFloat(p2pAmount);
    if (!value || value <= 0) {
      setP2PFeedback({ tone: "error", text: "Enter a valid transfer amount." });
      return;
    }
    setSubmittingP2P(true);
    try {
      const result = await api.wallets.p2pTransfer({
        from_wallet_type: p2pFromWallet,
        to_user_email: scannedEmail,
        amount: value,
        pin: p2pFromWallet === "savings" ? p2pPin : undefined,
      });

      if (result.status === "blocked_pin_required") {
        setP2PNeedsPin(true);
        setP2PFeedback({ tone: "error", text: "Savings wallet PIN is required." });
      } else {
        setP2PFeedback({ tone: "ok", text: result.message });
        setP2PAmount("");
        setP2PPin("");
        setP2PNeedsPin(false);
        await refresh();
        setTimeout(() => {
          setScannedEmail("");
          setP2PFeedback(null);
        }, 3000);
      }
    } catch (err) {
      setP2PFeedback({
        tone: "error",
        text: err instanceof ApiError ? err.message : "P2P Transfer failed.",
      });
    } finally {
      setSubmittingP2P(false);
    }
  }

  if (loading) {
    return <p className="text-ink/60 font-body text-sm font-semibold">Opening the vault…</p>;
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display font-extrabold text-3xl text-ink">Overview</h1>
        <p className="text-ink/75 font-body text-sm mt-1 font-semibold">Your Main &amp; Savings wallets, at a glance.</p>
      </header>

      <div className="grid sm:grid-cols-2 gap-4">
        {WALLET_ORDER.map((type) =>
          byType[type] ? (
            <WalletCard key={type} type={type} balance={byType[type].balance} referenceMax={maxBalance} />
          ) : null
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="vault-card p-6">
            <h2 className="font-display text-xl font-bold text-ink mb-4">Quick transfer</h2>
            <form onSubmit={handleTransfer} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">From</label>
                  <select
                    className="input-field mt-1"
                    value={fromType}
                    onChange={(e) => {
                      const nextFrom = e.target.value;
                      setFromType(nextFrom);
                      setNeedsPin(false);
                      setFeedback(null);
                      if (toType === nextFrom) {
                        setToType(WALLET_ORDER.find((t) => t !== nextFrom) || "savings");
                      }
                    }}
                  >
                    {WALLET_ORDER.map((t) => (
                      <option key={t} value={t}>
                        {t[0].toUpperCase() + t.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">To</label>
                  <select className="input-field mt-1" value={toType} onChange={(e) => setToType(e.target.value)}>
                    {WALLET_ORDER.filter((t) => t !== fromType).map((t) => (
                      <option key={t} value={t}>
                        {t[0].toUpperCase() + t.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">Amount</label>
                <input
                  className="input-field mt-1 font-mono font-bold"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                />
              </div>
              {(toType === "savings" || fromType === "savings") && (
                <div>
                  <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">
                    {toType === "savings" ? "Deposit Target Goal" : "Withdraw Source Goal"}
                  </label>
                  {goals.length === 0 ? (
                    <p className="text-xs text-rose-600 font-bold mt-1">
                      No savings goals found. Create a goal in the Goals tab first.
                    </p>
                  ) : (
                    <select
                      className="input-field mt-1 font-semibold"
                      value={selectedGoalId}
                      onChange={(e) => setSelectedGoalId(e.target.value)}
                      required
                    >
                      <option value="">-- Select Goal --</option>
                      {goals.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.title} (₹{g.current_balance.toFixed(2)})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
              {needsPin && (
                <div>
                  <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">Savings PIN</label>
                  <input
                    className="input-field mt-1 font-mono tracking-[0.4em]"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••"
                  />
                </div>
              )}
              {feedback && (
                <p
                  className={`text-sm font-bold ${
                    feedback.tone === "ok" ? "text-emerald-600" : feedback.tone === "warn" ? "text-amber-600" : "text-rose-600"
                  }`}
                >
                  {feedback.text}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting || ((toType === "savings" || fromType === "savings") && !selectedGoalId)}
                className="btn-primary w-full text-base py-3"
              >
                {submitting ? "Processing…" : "Transfer"}
              </button>
            </form>
          </div>

          <div className="vault-card p-6">
            <h2 className="font-display text-xl font-bold text-ink mb-2">QR Code Scanner Simulation</h2>
            <p className="text-xs text-ink/65 mb-4 font-semibold">
              Scan another user's account QR code to transfer funds instantly.
            </p>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">Select QR to Scan</label>
                <select
                  value={scannedEmail}
                  onChange={(e) => {
                    setScannedEmail(e.target.value);
                    setP2PFeedback(null);
                  }}
                  className="input-field mt-1 w-full font-semibold"
                >
                  <option value="">-- Choose Account --</option>
                  {others.map((email) => (
                    <option key={email} value={email}>
                      [QR Code] {email}
                    </option>
                  ))}
                </select>
              </div>
              <div className="border-2 border-dashed border-ink/20 rounded-2xl flex items-center justify-center p-3 bg-surface-alt">
                {scannedEmail ? (
                  <div className="text-center">
                    <span className="text-xl">✅</span>
                    <p className="text-xs font-bold text-ink mt-0.5">Scan Successful</p>
                    <p className="text-[10px] font-bold text-brand">{scannedEmail}</p>
                  </div>
                ) : (
                  <div className="text-center text-ink/40">
                    <span className="text-xl">📷</span>
                    <p className="text-xs font-semibold mt-0.5">Scan preview...</p>
                  </div>
                )}
              </div>
            </div>

            {scannedEmail && (
              <form onSubmit={handleP2PTransfer} className="border-t border-ink/10 pt-4 mt-4 space-y-4">
                <p className="text-xs font-bold text-ink/75">
                  Transfer to recipient: <span className="underline text-brand">{scannedEmail}</span>
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">From Wallet</label>
                    <select
                      value={p2pFromWallet}
                      onChange={(e) => {
                        setP2PFromWallet(e.target.value);
                        setP2PNeedsPin(e.target.value === "savings");
                        setP2PFeedback(null);
                      }}
                      className="input-field mt-1 w-full"
                    >
                      <option value="main">Main Wallet</option>
                      <option value="savings">Savings Wallet</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">Amount (₹)</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={p2pAmount}
                      onChange={(e) => setP2PAmount(e.target.value)}
                      placeholder="0.00"
                      className="input-field mt-1 w-full font-mono font-bold"
                    />
                  </div>
                </div>

                {p2pNeedsPin && (
                  <div>
                    <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">Savings PIN</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={p2pPin}
                      onChange={(e) => setP2PPin(e.target.value.replace(/\D/g, ""))}
                      placeholder="••••"
                      className="input-field mt-1 w-full font-mono tracking-[0.4em]"
                    />
                  </div>
                )}

                {p2pFeedback && (
                  <p
                    className={`text-sm font-bold ${
                      p2pFeedback.tone === "ok" ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {p2pFeedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingP2P}
                  className="btn-primary w-full text-base py-3 justify-center font-bold"
                >
                  {submittingP2P ? "Processing Transfer…" : "Send P2P Transfer"}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="vault-card p-6">
          <h2 className="font-display text-xl font-bold text-ink mb-4">Recent activity</h2>
          <ul className="divide-y divide-ink/10">
            {transactions.length === 0 && (
              <li className="text-ink/60 text-sm py-3 font-semibold">No transactions yet.</li>
            )}
            {transactions.slice(0, 8).map((t) => (
              <li key={t.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-ink">{t.description}</p>
                  <p className="text-xs text-ink/60 font-semibold">{new Date(t.created_at).toLocaleString()}</p>
                </div>
                <span className={`font-mono font-bold text-sm ${t.type === "credit" ? "text-emerald-600" : "text-rose-600"}`}>
                  {t.type === "credit" ? "+" : "-"}₹{t.amount.toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
