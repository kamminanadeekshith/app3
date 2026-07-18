"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", glyph: "◈" },
  { href: "/dashboard/goals", label: "Goals", glyph: "◎" },
  { href: "/dashboard/strict-mode", label: "Strict Mode", glyph: "◒" },
  { href: "/dashboard/chat", label: "Ask Tap & Save", glyph: "✦" },
  { href: "/dashboard/settings", label: "Settings", glyph: "⚙" },
  { href: "/dashboard/mcp", label: "MCP Integrations", glyph: "⚡" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { logout } = useAuth();

  return (
    <aside className="relative w-full md:w-64 shrink-0 border-b-2 md:border-b-0 md:border-r-2 border-ink bg-surface md:min-h-screen">
      <div className="p-6 border-b-2 border-ink/10 mb-4">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="Tap & Save Logo" width={36} height={36} className="object-contain" />
          <div>
            <p className="font-display font-extrabold text-xl text-ink tracking-tight">
              Tap &amp; Save
            </p>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-ink/50 leading-none mt-0.5">
              Commitment vault
            </p>
          </div>
        </div>
      </div>
      <nav className="px-3 flex md:flex-col gap-1 overflow-x-auto md:overflow-visible pb-3 md:pb-0">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-full text-sm font-bold whitespace-nowrap transition
                ${active ? "bg-ink text-surface shadow-sm" : "text-ink/70 hover:text-ink hover:bg-brand/20"}`}
            >
              <span className={active ? "text-brand" : "text-ink/40"}>{item.glyph}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="hidden md:block absolute bottom-6 left-3 right-3">
        <button onClick={logout} className="btn-secondary w-full text-sm">
          Sign out
        </button>
      </div>
    </aside>
  );
}
