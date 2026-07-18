"use client";

import { useEffect, useMemo, useState } from "react";
import { api, ApiError, EmergencyRequestOut, Goal } from "@/lib/api";
import { VaultDial } from "@/components/VaultDial";

function daysUntil(dateStr: string) {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

type Stage = "idle" | "amount" | "blocked_pin" | "upload" | "reviewed" | "auto_approved";

export default function StrictModePage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);

  const [amount, setAmount] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [emergency, setEmergency] = useState<EmergencyRequestOut | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strictGoals = useMemo(() => goals.filter((g) => g.strict_mode && !g.completed), [goals]);
  const selectedGoal = strictGoals.find((g) => g.id === selectedGoalId) ?? null;

  async function refresh() {
    setGoals(await api.goals.list());
  }

  useEffect(() => {
    refresh().finally(() => {
      setLoading(false);
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const goalId = params.get("goal_id");
        if (goalId) {
          setSelectedGoalId(goalId);
          setStage("amount");
        }
      }
    });
  }, []);

  function selectGoal(id: string) {
    setSelectedGoalId(id);
    setStage("amount");
    setAmount("");
    setFile(null);
    setEmergency(null);
    setMessage(null);
    setError(null);
  }

  async function attemptWithdraw(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGoal) return;
    setError(null);
    const value = parseFloat(amount);
    if (!value || value <= 0) {
      setError("Enter a valid amount.");
      return;
    }
    setBusy(true);
    try {
      const result = await api.wallets.transfer({
        from_wallet_type: "savings",
        to_wallet_type: "main",
        amount: value,
        goal_id: selectedGoal.id,
      });
      if (result.status === "completed") {
        setStage("auto_approved");
        setMessage(result.message);
        await refresh();
      } else if (result.status === "blocked_requires_emergency") {
        setStage("upload");
        setMessage(result.message);
      } else {
        setMessage(result.message);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Withdrawal failed.");
    } finally {
      setBusy(false);
    }
  }

  async function submitDocument(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGoal || !file) return;
    setError(null);
    setBusy(true);
    try {
      const result = await api.goals.emergencyRequest(selectedGoal.id, parseFloat(amount), file);
      setEmergency(result);
      setStage("reviewed");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not process the document.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmTransfer() {
    if (!selectedGoal || !emergency) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.goals.emergencyConfirm(selectedGoal.id, emergency.id);
      setMessage(result.message);
      setStage("idle");
      setSelectedGoalId(null);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not confirm transfer.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="text-ink/65 font-mono text-sm font-semibold">Checking the vault door…</p>;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display font-extrabold text-3xl text-ink">Strict Mode</h1>
        <p className="text-ink/75 font-body text-sm mt-1 font-semibold">
          Locked goals stay locked until an emergency clears AI review — or the amount is large enough to
          auto-approve.
        </p>
      </header>

      {strictGoals.length === 0 ? (
        <p className="text-ink/65 text-sm font-semibold">
          No Strict Mode goals yet. Toggle Strict Mode on when creating a goal to see it here.
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {strictGoals.map((g) => (
            <button
              key={g.id}
              onClick={() => selectGoal(g.id)}
              className={`vault-card p-6 text-left flex items-center gap-5 transition ${
                selectedGoalId === g.id ? "ring-4 ring-brand border-2 border-ink bg-brand/10" : ""
              }`}
            >
              <VaultDial progress={100 - Math.min(100, daysUntil(g.target_date))} size={84} color="#F43F5E" glow="rgba(244,63,94,0.3)">
                <div className="text-center">
                  <p className="font-mono font-bold text-sm text-ink">{daysUntil(g.target_date)}d</p>
                </div>
              </VaultDial>
              <div>
                <p className="text-ink font-display font-bold text-lg">{g.title}</p>
                <p className="text-xs text-ink/65 font-semibold mt-1">
                  ₹{g.current_balance.toFixed(2)} locked · threshold ₹{g.threshold.toFixed(2)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedGoal && (
        <div className="vault-card p-6 max-w-xl space-y-5">
          <h2 className="font-display font-bold text-xl text-ink">Withdraw from “{selectedGoal.title}”</h2>

          {(stage === "amount" || stage === "blocked_pin") && (
            <form onSubmit={attemptWithdraw} className="space-y-4">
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
                <p className="text-xs text-ink/60 font-semibold mt-1">
                  Above ₹{selectedGoal.threshold.toFixed(2)} auto-transfers to Main. At or under requires a
                  receipt.
                </p>
              </div>
              {error && <p className="text-rose-600 font-semibold text-sm">{error}</p>}
              <button disabled={busy} className="btn-primary w-full text-base py-3">
                {busy ? "Checking…" : "Request withdrawal"}
              </button>
            </form>
          )}

          {stage === "auto_approved" && (
            <div className="space-y-3">
              <p className="text-emerald-600 font-bold text-sm">{message}</p>
              <button className="btn-secondary" onClick={() => setSelectedGoalId(null)}>
                Done
              </button>
            </div>
          )}

          {stage === "upload" && (
            <form onSubmit={submitDocument} className="space-y-4">
              <p className="text-amber-600 font-bold text-sm">{message}</p>
              <div>
                <label className="text-xs uppercase tracking-widest text-ink/65 font-bold">
                  Upload receipt or invoice
                </label>
                <input
                  className="input-field mt-1"
                  type="file"
                  accept="image/*,application/pdf"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
              {error && <p className="text-rose-600 font-semibold text-sm">{error}</p>}
              <button disabled={busy || !file} className="btn-primary w-full text-base py-3">
                {busy ? "Running OCR + AI review…" : "Submit for AI review"}
              </button>
            </form>
          )}

          {stage === "reviewed" && emergency && (
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-ink p-4 bg-surface-alt">
                <p className="text-xs uppercase tracking-widest text-ink/60 font-bold mb-2">
                  Simulated OCR extraction
                </p>
                <pre className="text-xs font-mono font-semibold text-ink whitespace-pre-wrap">
                  {emergency.extracted_text}
                </pre>
              </div>
              <div
                className={`rounded-2xl border-2 p-4 ${
                  emergency.recommendation === "essential"
                    ? "border-emerald-400 bg-emerald-50 text-emerald-950"
                    : "border-rose-400 bg-rose-50 text-rose-950"
                }`}
              >
                <p className="text-xs uppercase tracking-widest text-ink/60 font-bold mb-2">AI recommendation</p>
                <p
                  className={`font-display font-extrabold text-sm mb-1 ${
                    emergency.recommendation === "essential" ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {emergency.recommendation === "essential" ? "Essential — approved" : "Non-essential — rejected"}
                </p>
                <p className="text-sm font-semibold opacity-90">{emergency.ai_analysis}</p>
              </div>

              {error && <p className="text-rose-600 font-semibold text-sm">{error}</p>}

              {emergency.recommendation === "essential" ? (
                <button onClick={confirmTransfer} disabled={busy} className="btn-primary w-full text-base py-3">
                  {busy ? "Transferring…" : "Confirm transfer to Main"}
                </button>
              ) : (
                <button onClick={() => setSelectedGoalId(null)} className="btn-secondary w-full text-base py-3">
                  Close
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
