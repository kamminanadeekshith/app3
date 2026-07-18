"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError, Goal } from "@/lib/api";
import { VaultDial } from "@/components/VaultDial";

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [withdrawGoalId, setWithdrawGoalId] = useState<string | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawPin, setWithdrawPin] = useState("");
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawSuccess, setWithdrawSuccess] = useState<string | null>(null);
  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [strictMode, setStrictMode] = useState(false);
  const [threshold, setThreshold] = useState("100");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function refresh() {
    setGoals(await api.goals.list());
  }

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.goals.create({
        title,
        target_amount: parseFloat(targetAmount),
        target_date: new Date(targetDate).toISOString(),
        strict_mode: strictMode,
        threshold: parseFloat(threshold || "100"),
      });
      setTitle("");
      setTargetAmount("");
      setTargetDate("");
      setStrictMode(false);
      setThreshold("100");
      setShowForm(false);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create goal.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDirectWithdraw(e: React.FormEvent, goalId: string) {
    e.preventDefault();
    setWithdrawError(null);
    setWithdrawSuccess(null);
    const value = parseFloat(withdrawAmount);
    if (!value || value <= 0) {
      setWithdrawError("Enter a valid amount.");
      return;
    }
    if (!withdrawPin) {
      setWithdrawError("Enter your savings PIN.");
      return;
    }
    setWithdrawSubmitting(true);
    try {
      const result = await api.wallets.transfer({
        from_wallet_type: "savings",
        to_wallet_type: "main",
        amount: value,
        goal_id: goalId,
        pin: withdrawPin,
      });
      if (result.status === "completed") {
        setWithdrawSuccess(result.message);
        setWithdrawAmount("");
        setWithdrawPin("");
        await refresh();
        setTimeout(() => {
          setWithdrawGoalId(null);
          setWithdrawSuccess(null);
        }, 2000);
      } else {
        setWithdrawError(result.message);
      }
    } catch (err) {
      setWithdrawError(err instanceof ApiError ? err.message : "Withdrawal failed.");
    } finally {
      setWithdrawSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-ink">Goals</h1>
          <p className="text-ink/75 font-body text-sm mt-1 font-semibold">Set a target, lock it, and watch it grow.</p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? "Cancel" : "New goal"}
        </button>
      </header>

      {showForm && (
        <form onSubmit={onCreate} className="vault-card p-6 space-y-4 max-w-lg">
          <div>
            <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">Title</label>
            <input
              className="input-field mt-1"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="New laptop"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">Target amount</label>
              <input
                className="input-field mt-1 font-mono font-bold"
                type="number"
                min="1"
                step="0.01"
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="1000"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">Target date</label>
              <input
                className="input-field mt-1"
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border-2 border-ink px-4 py-3 bg-brand/10">
            <div>
              <p className="text-sm font-bold text-ink">Strict Mode</p>
              <p className="text-xs text-ink/60 font-semibold">
                Withdrawals at or under the threshold require a receipt + AI review.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStrictMode((v) => !v)}
              className={`w-12 h-7 rounded-full border-2 border-ink relative transition-colors ${
                strictMode ? "bg-brand" : "bg-surface-alt"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-ink transition-transform ${
                  strictMode ? "translate-x-5" : ""
                }`}
              />
            </button>
          </div>

          {strictMode && (
            <div>
              <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">
                Threshold (₹ — amounts above this auto-transfer, at/under require review)
              </label>
              <input
                className="input-field mt-1 font-mono font-bold"
                type="number"
                min="1"
                step="0.01"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
              />
            </div>
          )}

          {error && <p className="text-rose-600 font-semibold text-sm">{error}</p>}
          <button type="submit" disabled={submitting} className="btn-primary w-full text-base py-3">
            {submitting ? "Creating…" : "Create goal"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-ink/65 font-mono text-sm font-semibold">Loading goals…</p>
      ) : goals.length === 0 ? (
        <p className="text-ink/65 text-sm font-semibold">No goals yet — create your first one above.</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {goals.map((g) => {
            const pct = g.target_amount > 0 ? (g.current_balance / g.target_amount) * 100 : 0;
            return (
              <div key={g.id} className="vault-card p-6 flex flex-col gap-4">
                <div className="flex items-center gap-5">
                  <VaultDial
                    progress={pct}
                    size={92}
                    color={g.strict_mode ? "#F43F5E" : "#2DD4BF"}
                    glow={g.strict_mode ? "rgba(244,63,94,0.3)" : "rgba(45,212,191,0.3)"}
                  >
                    <span className="font-mono font-bold text-sm text-ink">{Math.round(pct)}%</span>
                  </VaultDial>
                  <div className="flex-1">
                    <p className="text-ink font-display font-bold text-lg leading-tight">{g.title}</p>
                    <p className="text-xs text-ink/65 mt-1 font-semibold">
                      ₹{g.current_balance.toFixed(2)} of ₹{g.target_amount.toFixed(2)}
                    </p>
                    <p className="text-xs text-ink/65 font-semibold">
                      Due {new Date(g.target_date).toLocaleDateString()}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span
                        className={`text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full border ${
                          g.strict_mode ? "bg-rose-100 text-rose-700 border-rose-200" : "bg-teal-100 text-teal-700 border-teal-200"
                        }`}
                      >
                        {g.strict_mode ? "Strict" : "Normal"}
                      </span>
                      {g.strict_mode && (
                        <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full border bg-amber-100 text-amber-700 border-amber-200">
                          Lock: ₹{g.threshold}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-ink/10 pt-3 flex items-center justify-between">
                  {g.strict_mode ? (
                    <Link
                      href={`/dashboard/strict-mode?goal_id=${g.id}`}
                      className="btn-secondary w-full text-xs py-2 justify-center text-center font-bold"
                    >
                      Strict Withdrawal ◒
                    </Link>
                  ) : (
                    <button
                      onClick={() => {
                        setWithdrawError(null);
                        setWithdrawSuccess(null);
                        setWithdrawAmount("");
                        setWithdrawPin("");
                        setWithdrawGoalId(withdrawGoalId === g.id ? null : g.id);
                      }}
                      className="btn-primary w-full text-xs py-2 justify-center font-bold"
                    >
                      {withdrawGoalId === g.id ? "Cancel" : "Direct Withdrawal (PIN) ◈"}
                    </button>
                  )}
                </div>

                {withdrawGoalId === g.id && !g.strict_mode && (
                  <form
                    onSubmit={(e) => handleDirectWithdraw(e, g.id)}
                    className="border-t border-ink/10 pt-3 space-y-3"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] uppercase tracking-wider text-ink/60 font-bold">Amount</label>
                        <input
                          className="input-field mt-1 text-xs py-1.5 font-mono font-bold"
                          type="number"
                          min="0.01"
                          step="0.01"
                          required
                          value={withdrawAmount}
                          onChange={(e) => setWithdrawAmount(e.target.value)}
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase tracking-wider text-ink/60 font-bold">Savings PIN</label>
                        <input
                          className="input-field mt-1 text-xs py-1.5 font-mono tracking-[0.3em]"
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          required
                          value={withdrawPin}
                          onChange={(e) => setWithdrawPin(e.target.value.replace(/\D/g, ""))}
                          placeholder="••••"
                        />
                      </div>
                    </div>
                    {withdrawError && <p className="text-rose-600 font-bold text-xs">{withdrawError}</p>}
                    {withdrawSuccess && <p className="text-emerald-600 font-bold text-xs">{withdrawSuccess}</p>}
                    <button
                      type="submit"
                      disabled={withdrawSubmitting}
                      className="btn-primary w-full text-xs py-2 justify-center font-bold"
                    >
                      {withdrawSubmitting ? "Withdrawing…" : "Confirm Withdrawal"}
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
