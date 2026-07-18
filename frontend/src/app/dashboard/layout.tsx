"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Sidebar } from "@/components/Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace("/login");
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center text-parchment-muted font-ledger text-sm">
        Verifying session…
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-brand/15">
      <Sidebar />
      <main className="flex-1 p-5 md:p-10 max-w-6xl mx-auto w-full">{children}</main>
    </div>
  );
}
