"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import Link from "next/link";
import Image from "next/image";

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [accountType, setAccountType] = useState<"personal" | "business">("personal");

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center text-ink-soft font-body text-sm bg-surface">
        Loading Tap &amp; Save…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand flex flex-col font-display text-ink">
      {/* Navbar */}
      <header className="bg-surface px-8 py-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="Tap & Save Logo" width={50} height={50} className="object-contain" />
          <span className="text-3xl font-extrabold tracking-tight">Tap &amp; Save</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login" className="px-8 py-3 rounded-full border border-ink text-ink font-bold hover:bg-surface-alt transition-all duration-200">
            Log In
          </Link>
          <Link href="/register" className="px-8 py-3 rounded-full bg-ink text-surface font-bold hover:bg-ink-soft transition-all duration-200">
            Sign Up
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col justify-center px-8 md:px-16 lg:px-24 py-16">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Side: Content & Toggle */}
          <div className="lg:col-span-7 space-y-8">
            {/* Toggle */}
            <div className="inline-flex items-center rounded-full border border-ink bg-brand p-0.5">
              <button
                onClick={() => setAccountType("personal")}
                className={`px-8 py-2.5 text-xl font-bold transition-all rounded-full ${
                  accountType === "personal" ? "bg-ink text-surface" : "text-ink"
                }`}
              >
                Personal
              </button>
              <button
                onClick={() => setAccountType("business")}
                className={`px-8 py-2.5 text-xl font-bold transition-all rounded-full ${
                  accountType === "business" ? "bg-ink text-surface" : "text-ink"
                }`}
              >
                Business
              </button>
            </div>

            {/* Headline */}
            <h1 className="text-[3.5rem] sm:text-[4.5rem] md:text-[5.5rem] font-extrabold tracking-tighter leading-[0.95]">
              Save smart,<br />
              commit fully,<br />
              and request<br />
              payments.
            </h1>

            <p className="text-xl md:text-2xl font-medium max-w-xl leading-relaxed text-ink/80 font-body">
              Tap &amp; Save is an AI-powered savings commitment platform that helps you build discipline and reach your financial goals.
            </p>

            <div className="flex gap-4">
              <Link href="/register" className="px-8 py-4 rounded-full bg-ink text-surface font-bold text-xl hover:bg-ink-soft transition-all shadow-md">
                Get Started Free
              </Link>
            </div>
          </div>

          {/* Right Side: Feature Visualizer / App Info */}
          <div className="lg:col-span-5 bg-surface border-2 border-ink rounded-3xl p-8 space-y-6 shadow-xl">
            <div className="flex items-center gap-4 border-b border-ink/10 pb-4">
              <div className="bg-brand/35 p-3 rounded-2xl">
                <Image src="/logo.png" alt="Logo" width={40} height={40} />
              </div>
              <div>
                <h3 className="font-extrabold text-2xl">Your Financial Vault</h3>
                <p className="text-sm font-medium opacity-70 font-body">Two dedicated wallets in one app</p>
              </div>
            </div>

            <div className="space-y-4 font-body">
              {/* Wallet Types */}
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-ink/10 p-4 rounded-2xl bg-surface-alt">
                  <span className="block text-xs uppercase font-bold tracking-wider opacity-60">01. Main</span>
                  <span className="text-base font-bold text-ink">Everyday funds</span>
                </div>
                <div className="border border-ink/10 p-4 rounded-2xl bg-surface-alt">
                  <span className="block text-xs uppercase font-bold tracking-wider opacity-60">02. Savings</span>
                  <span className="text-base font-bold text-ink">PIN-protected goals</span>
                </div>
              </div>

              {/* Strict Mode Explainer */}
              <div className="border-2 border-dashed border-ink p-5 rounded-2xl space-y-3 bg-brand/10">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold uppercase tracking-wider text-ink bg-brand px-2.5 py-0.5 rounded-full font-display">Strict Mode Savings</span>
                  <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse"></span>
                </div>
                <p className="text-sm font-semibold opacity-90 leading-snug">
                  Withdrawals at or under your threshold are gated by AI. Upload a receipt/invoice, and our OCR analyzes it to ensure it is an essential purchase before allowing the transfer!
                </p>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
