"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { access_token } = await api.login(email, password);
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
          <p className="text-ink/80 text-sm mt-2 font-medium">Welcome back to your vault.</p>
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          {error && <p className="text-rose font-semibold text-sm">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full text-base py-3">
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="text-center text-sm text-ink/80 mt-6 font-medium">
          New to Tap &amp; Save?{" "}
          <Link href="/register" className="text-ink font-bold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
