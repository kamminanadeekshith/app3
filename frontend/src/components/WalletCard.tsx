"use client";

import Image from "next/image";
import { VaultDial } from "./VaultDial";

const WALLET_COPY: Record<string, { label: string; hint: string; color: string; glow: string }> = {
  main: { label: "Main", hint: "Spendable, unrestricted", color: "#D4A24C", glow: "rgba(212,162,76,0.35)" },
  daily: { label: "Daily", hint: "Everyday budget", color: "#94A3B8", glow: "rgba(148,163,184,0.25)" },
  savings: { label: "Savings", hint: "Locked toward goals", color: "#2DD4BF", glow: "rgba(45,212,191,0.3)" },
  emergency: { label: "Emergency", hint: "Reserved for approvals", color: "#F43F5E", glow: "rgba(244,63,94,0.3)" },
};

export function WalletCard({
  type,
  balance,
  referenceMax,
}: {
  type: string;
  balance: number;
  referenceMax?: number;
}) {
  const copy = WALLET_COPY[type] ?? WALLET_COPY.main;
  const progress = referenceMax ? Math.min(100, (balance / referenceMax) * 100) : 68;

  return (
    <div className="vault-card p-6 flex items-center gap-5">
      <VaultDial progress={progress} size={92} color={copy.color} glow={copy.glow} ticks={20}>
        <div className="flex flex-col items-center justify-center">
          {type === "main" && (
            <Image src="/wallet.png" alt="Main wallet icon" width={26} height={26} className="object-contain" />
          )}
          {type === "savings" && (
            <Image src="/piggybank.png" alt="Savings wallet icon" width={26} height={26} className="object-contain" />
          )}
          {type === "daily" && (
            <span className="text-lg">📅</span>
          )}
          <span className="text-[9px] uppercase tracking-widest text-ink/65 font-display font-bold mt-1">
            {copy.label}
          </span>
        </div>
      </VaultDial>
      <div>
        <p className="text-xs uppercase tracking-widest text-ink/65 font-display font-bold">
          {copy.label} wallet
        </p>
        <p className="text-2xl font-mono font-bold text-ink mt-1">
          ₹{balance.toFixed(2)}
        </p>
        <p className="text-xs text-ink/60 font-medium mt-1">{copy.hint}</p>
      </div>
    </div>
  );
}
