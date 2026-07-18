"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";

export default function McpPage() {
  const [loading, setLoading] = useState(true);

  // 1. Browser MCP States
  const [url, setUrl] = useState("amazon.in");
  const [urlResult, setUrlResult] = useState<{ shopping_site: boolean; warning: string } | null>(null);
  const [urlLoading, setUrlLoading] = useState(false);

  // 2. Files MCP States
  const [fileResult, setFileResult] = useState<{ filename: string; content_preview: string; char_count: number } | null>(null);
  const [fileLoading, setFileLoading] = useState(false);

  // 3. Calendar MCP States
  const [deadlines, setDeadlines] = useState<Array<{ goal_id: string; title: string; target_date: string; days_remaining: number; status: string }>>([]);
  const [deadlinesLoading, setDeadlinesLoading] = useState(false);

  // 4. Notification MCP States
  const [walletType, setWalletType] = useState("main");
  const [alertAmount, setAlertAmount] = useState("100");
  const [alertResult, setAlertResult] = useState<{ alert_triggered: boolean; alert_message: string } | null>(null);
  const [alertLoading, setAlertLoading] = useState(false);

  // 5. Banking MCP States
  const [merchant, setMerchant] = useState("Apple Store");
  const [paymentAmount, setPaymentAmount] = useState("250");
  const [paymentResult, setPaymentResult] = useState<{ status: string; message: string; transaction_id: string } | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);

  async function loadCalendar() {
    setDeadlinesLoading(true);
    try {
      const list = await api.mcp.getCalendarDeadlines();
      setDeadlines(list);
    } catch (err) {
      console.error("Could not load calendar deadlines", err);
    } finally {
      setDeadlinesLoading(false);
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCalendar();
  }, []);

  // 1. Browser MCP Handler
  async function handleCheckUrl(e: React.FormEvent) {
    e.preventDefault();
    setUrlLoading(true);
    setUrlResult(null);
    try {
      const res = await api.mcp.checkBrowserUrl(url);
      setUrlResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setUrlLoading(false);
    }
  }

  // 2. Files MCP Handler
  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileLoading(true);
    setFileResult(null);
    try {
      const res = await api.mcp.readFile(file);
      setFileResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setFileLoading(false);
    }
  }

  // 4. Notification MCP Handler
  async function handleCheckBudget(e: React.FormEvent) {
    e.preventDefault();
    setAlertLoading(true);
    setAlertResult(null);
    try {
      const res = await api.mcp.checkBudgetAlert(walletType, parseFloat(alertAmount));
      setAlertResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setAlertLoading(false);
    }
  }

  // 5. Banking MCP Handler
  async function handleSimulatePayment(e: React.FormEvent) {
    e.preventDefault();
    setPaymentLoading(true);
    setPaymentResult(null);
    setPaymentError(null);
    try {
      const res = await api.mcp.simulateBankingPay(parseFloat(paymentAmount), merchant);
      setPaymentResult(res);
      setPaymentAmount("");
    } catch (err) {
      setPaymentError(err instanceof ApiError ? err.message : "Simulate payment failed.");
    } finally {
      setPaymentLoading(false);
    }
  }

  if (loading) {
    return <p className="text-ink/60 font-semibold">Loading MCP Dashboard…</p>;
  }

  return (
    <div className="space-y-8 max-w-4xl pb-10">
      <header>
        <h1 className="font-display font-extrabold text-3xl text-ink">MCP Integrations</h1>
        <p className="text-ink/75 font-body text-sm mt-1 font-semibold">
          NitroStack Model Context Protocol (MCP) isolated tools inside `/mcp` endpoints.
        </p>
      </header>

      <div className="grid md:grid-cols-2 gap-6">
        {/* 1. Browser MCP Card */}
        <div className="vault-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-ink mb-1 flex items-center gap-2">
              <span>🌐</span> Browser MCP
            </h2>
            <p className="text-xs text-ink/65 mb-4 font-semibold">
              Warns the user when they visit online e-commerce shopping platforms.
            </p>
            <form onSubmit={handleCheckUrl} className="space-y-3">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-ink/60 font-bold">Shopping URL</label>
                <input
                  type="text"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="e.g. amazon.in"
                  className="input-field mt-1 w-full"
                />
              </div>
              <button type="submit" disabled={urlLoading} className="btn-primary w-full py-2.5 text-xs font-bold justify-center">
                {urlLoading ? "Checking URL…" : "Check URL"}
              </button>
            </form>
          </div>
          {urlResult && (
            <div className={`mt-4 border-2 p-4 rounded-2xl ${
              urlResult.shopping_site ? "bg-rose-50 border-rose-500 text-rose-700" : "bg-emerald-50 border-emerald-500 text-emerald-700"
            }`}>
              <p className="text-xs font-bold">
                {urlResult.shopping_site ? "🚨 Shopping Site Warning" : "✅ Safe Site"}
              </p>
              <p className="text-xs mt-1 font-semibold leading-relaxed">
                {urlResult.shopping_site ? urlResult.warning : "This URL is not classified as a discretionary online shop."}
              </p>
            </div>
          )}
        </div>

        {/* 2. Files MCP Card */}
        <div className="vault-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-ink mb-1 flex items-center gap-2">
              <span>📄</span> Files MCP
            </h2>
            <p className="text-xs text-ink/65 mb-4 font-semibold">
              Read document files to extract raw texts and character counts.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-ink/60 font-bold">Upload Document (TXT/PDF)</label>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="input-field mt-1 w-full text-xs font-semibold py-2"
                />
              </div>
              {fileLoading && <p className="text-xs text-ink/60 font-bold">Reading document contents…</p>}
            </div>
          </div>
          {fileResult && (
            <div className="mt-4 border-2 border-ink/10 p-4 rounded-2xl bg-surface-alt space-y-2">
              <p className="text-xs font-bold text-brand">File read successfully</p>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-bold text-ink/60">
                <p>Name: <span className="text-ink">{fileResult.filename}</span></p>
                <p>Chars: <span className="text-ink">{fileResult.char_count}</span></p>
              </div>
              <div className="bg-surface p-2 border border-ink/10 rounded-lg max-h-24 overflow-y-auto">
                <p className="font-mono text-[10px] leading-relaxed break-words whitespace-pre-wrap">
                  {fileResult.content_preview || "(Empty document)"}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 3. Calendar MCP Card */}
        <div className="vault-card p-6 md:col-span-2">
          <h2 className="font-display text-lg font-bold text-ink mb-1 flex items-center gap-2">
            <span>📅</span> Calendar MCP
          </h2>
          <p className="text-xs text-ink/65 mb-4 font-semibold">
            Track saving goals deadlines and calculate remaining commitment timelines.
          </p>
          <div className="overflow-x-auto">
            {deadlinesLoading ? (
              <p className="text-xs text-ink/60 font-bold">Checking deadlines…</p>
            ) : deadlines.length === 0 ? (
              <p className="text-xs text-rose-600 font-bold">No commitment goals found. Deadlines list empty.</p>
            ) : (
              <table className="w-full text-left border-collapse text-xs font-semibold">
                <thead>
                  <tr className="border-b border-ink/10 uppercase tracking-wider text-[10px] text-ink/60">
                    <th className="py-2">Goal Title</th>
                    <th className="py-2">Target Date</th>
                    <th className="py-2">Days Remaining</th>
                    <th className="py-2 text-right">Commitment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {deadlines.map((d) => (
                    <tr key={d.goal_id} className="py-2">
                      <td className="py-2 text-ink font-bold">{d.title}</td>
                      <td className="py-2">{new Date(d.target_date).toLocaleDateString()}</td>
                      <td className="py-2 font-mono font-bold">{d.days_remaining} days</td>
                      <td className="py-2 text-right">
                        <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                          d.status.startsWith("Urgent") ? "bg-amber-50 border-amber-300 text-amber-700" :
                          d.status.startsWith("Past") ? "bg-rose-50 border-rose-300 text-rose-700" :
                          "bg-emerald-50 border-emerald-300 text-emerald-700"
                        }`}>
                          {d.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* 4. Notification MCP Card */}
        <div className="vault-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-ink mb-1 flex items-center gap-2">
              <span>🔔</span> Notification MCP
            </h2>
            <p className="text-xs text-ink/65 mb-4 font-semibold">
              Checks potential spends and generates notifications/budget alerts for high amounts.
            </p>
            <form onSubmit={handleCheckBudget} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-ink/60 font-bold">Wallet</label>
                  <select
                    value={walletType}
                    onChange={(e) => setWalletType(e.target.value)}
                    className="input-field mt-1 w-full py-2.5 text-xs font-bold"
                  >
                    <option value="main">Main Wallet</option>
                    <option value="savings">Savings Wallet</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-ink/60 font-bold">Check Amount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={alertAmount}
                    onChange={(e) => setAlertAmount(e.target.value)}
                    placeholder="100"
                    className="input-field mt-1 w-full font-mono font-bold"
                  />
                </div>
              </div>
              <button type="submit" disabled={alertLoading} className="btn-primary w-full py-2.5 text-xs font-bold justify-center">
                {alertLoading ? "Checking budget…" : "Check Budget Alert"}
              </button>
            </form>
          </div>
          {alertResult && (
            <div className={`mt-4 border-2 p-4 rounded-2xl ${
              alertResult.alert_triggered ? "bg-amber-50 border-amber-400 text-amber-700" : "bg-emerald-50 border-emerald-400 text-emerald-700"
            }`}>
              <p className="text-xs font-bold">
                {alertResult.alert_triggered ? "⚠️ Budget Alert Triggered" : "✅ Budget Safe"}
              </p>
              <p className="text-xs mt-1 font-semibold leading-relaxed">
                {alertResult.alert_triggered ? alertResult.alert_message : "This payment size fits comfortably inside your balance thresholds."}
              </p>
            </div>
          )}
        </div>

        {/* 5. Banking MCP Card */}
        <div className="vault-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-ink mb-1 flex items-center gap-2">
              <span>💳</span> Banking MCP
            </h2>
            <p className="text-xs text-ink/65 mb-4 font-semibold">
              Simulates a direct payment checkout from your Main wallet.
            </p>
            <form onSubmit={handleSimulatePayment} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-ink/60 font-bold">Merchant Name</label>
                  <select
                    value={merchant}
                    onChange={(e) => setMerchant(e.target.value)}
                    className="input-field mt-1 w-full py-2.5 text-xs font-bold"
                  >
                    <option value="Starbucks Coffee">Starbucks Coffee</option>
                    <option value="Netflix Premium">Netflix Premium</option>
                    <option value="Apple Store">Apple Store</option>
                    <option value="Nike Shoes">Nike Shoes</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-ink/60 font-bold">Pay Amount (₹)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="250.00"
                    className="input-field mt-1 w-full font-mono font-bold"
                  />
                </div>
              </div>
              <button type="submit" disabled={paymentLoading} className="btn-primary w-full py-2.5 text-xs font-bold justify-center">
                {paymentLoading ? "Paying…" : `Pay ${merchant}`}
              </button>
            </form>
          </div>
          {paymentResult && (
            <div className="mt-4 border-2 border-emerald-500 bg-emerald-50 p-4 rounded-2xl text-emerald-700">
              <p className="text-xs font-bold">✅ Payment Success</p>
              <p className="text-xs mt-1 font-semibold leading-relaxed">{paymentResult.message}</p>
              <p className="text-[9px] font-mono font-bold text-emerald-600 mt-1">Tx: {paymentResult.transaction_id}</p>
            </div>
          )}
          {paymentError && (
            <div className="mt-4 border-2 border-rose-500 bg-rose-50 p-4 rounded-2xl text-rose-700">
              <p className="text-xs font-bold">❌ Payment Failed</p>
              <p className="text-xs mt-1 font-semibold leading-relaxed">{paymentError}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
