"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { api } from "@/lib/api";

interface UserProfile {
  id: string;
  email: string;
  created_at: string;
}

export default function SettingsPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile() {
    try {
      const profile = await api.auth.me();
      setUser(profile);
    } catch (err) {
      console.error("Could not load user profile", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  if (loading) {
    return <p className="text-ink/60 font-semibold">Loading settings…</p>;
  }

  if (!user) {
    return <p className="text-rose-600 font-bold">Could not fetch account details.</p>;
  }

  // Generate QR code encoding the unique user's email address
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&color=22-29-45&bgcolor=246-248-251&data=${encodeURIComponent(
    user.email
  )}`;

  return (
    <div className="space-y-8 max-w-2xl">
      <header>
        <h1 className="font-display font-extrabold text-3xl text-ink">Settings</h1>
        <p className="text-ink/75 font-body text-sm mt-1 font-semibold">
          Your unique account details and transfer address.
        </p>
      </header>

      <div className="vault-card p-6 flex flex-col md:flex-row items-center gap-8">
        <div className="bg-surface-alt p-5 rounded-3xl border-2 border-ink shadow-sm relative shrink-0">
          <Image
            src={qrUrl}
            alt="My personal account QR Code"
            width={240}
            height={240}
            unoptimized
            className="rounded-xl object-contain"
          />
        </div>
        <div className="space-y-5">
          <div>
            <h2 className="text-[10px] uppercase font-bold tracking-widest text-ink/50">Your Transfer Address</h2>
            <p className="font-display font-extrabold text-xl text-ink mt-0.5">{user.email}</p>
          </div>
          <div>
            <h2 className="text-[10px] uppercase font-bold tracking-widest text-ink/50">Account Reference ID</h2>
            <p className="font-mono text-xs font-semibold text-ink/70 mt-0.5 break-all">{user.id}</p>
          </div>
          <p className="text-xs text-ink/65 font-medium leading-relaxed">
            This QR code is unique to your account. Other Tap & Save users can scan it from their main **Overview** dashboard to quickly send peer-to-peer transfers directly into your Main wallet.
          </p>
        </div>
      </div>
    </div>
  );
}
