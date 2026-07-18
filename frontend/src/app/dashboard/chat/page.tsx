"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  text: string;
}

const SUGGESTIONS = ["How are my goals doing?", "Can I afford a ₹400 dinner tonight?", "What are my wallet balances?"];

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Hi! I can talk through your goals, balances, or whether a purchase fits your budget." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(text: string) {
    if (!text.trim()) return;
    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");
    setBusy(true);
    try {
      const { reply } = await api.ai.chat(text);
      setMessages((m) => [...m, { role: "assistant", text: reply }]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", text: err instanceof ApiError ? err.message : "Something went wrong." },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] max-w-2xl">
      <header className="mb-4">
        <h1 className="font-display font-extrabold text-3xl text-ink">Ask Tap &amp; Save</h1>
        <p className="text-ink/75 font-body text-sm mt-1 font-semibold">Your savings habits, explained.</p>
      </header>

      <div className="vault-card flex-1 p-5 overflow-y-auto space-y-4 bg-surface-alt">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm font-semibold border-2 border-ink shadow-sm ${
                m.role === "user" ? "bg-brand text-ink" : "bg-surface text-ink border-dashed"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {busy && <p className="text-ink/50 text-xs font-mono font-bold animate-pulse">thinking…</p>}
      </div>

      <div className="flex flex-wrap gap-2 my-3">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => send(s)}
            className="text-xs px-3 py-1.5 rounded-full border-2 border-ink bg-surface text-ink/70 font-semibold hover:bg-brand/20 hover:text-ink transition"
          >
            {s}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex gap-2"
      >
        <input
          className="input-field"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your goals, balances, or a purchase…"
        />
        <button className="btn-primary px-8" disabled={busy}>
          Send
        </button>
      </form>
    </div>
  );
}
