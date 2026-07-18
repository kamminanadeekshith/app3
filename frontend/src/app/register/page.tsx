"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{4}$/.test(pin)) {
      setError("Your savings PIN must be exactly 4 digits.");
      return;
    }
    setLoading(true);
    try {
      const { access_token } = await api.register(email, password, pin);
      login(access_token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-brand flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8 flex flex-col items-center">
          <Image src="/logo.png" alt="Tap & Save Logo" width={60} height={60} className="object-contain mb-3" />
          <p className="font-display font-extrabold text-3xl text-ink tracking-tight">
            Tap &amp; Save
          </p>
          <p className="text-ink/80 text-sm mt-2 font-medium">Open your Main &amp; Savings wallets.</p>
        </div>

        <form onSubmit={onSubmit} className="vault-card p-6 space-y-4">
          <div>
            <label className="text-xs uppercase tracking-widest text-ink/60 font-bold">Email</label>
            <input
              className="input-field mt-1"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-ink/60 font-bold">Password</label>
            <input
              className="input-field mt-1"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-ink/60 font-bold">
              Savings wallet PIN (4 digits)
            </label>
            <input
              className="input-field mt-1 font-ledger tracking-[0.4em]"
              type="password"
              inputMode="numeric"
              required
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
            />
            <p className="text-xs text-ink/50 mt-1 font-semibold">
              This unlocks Normal Savings withdrawals — keep it private.
            </p>
          </div>
          {error && <p className="text-rose font-semibold text-sm">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full text-base py-3">
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="text-center text-sm text-ink/80 mt-6 font-medium">
          Already have an account?{" "}
          <Link href="/login" className="text-ink font-bold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
