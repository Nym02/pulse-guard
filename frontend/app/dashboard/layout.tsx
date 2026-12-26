"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Manrope } from "next/font/google";
import { useRouter } from "next/navigation";
import { Activity, LayoutDashboard, LogOut } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { DashboardSkeleton } from "@/components/dashboard/loading-skeleton";
import { Button } from "@/components/ui/button";
import { ApiError, getMe, logout, type User } from "@/lib/monitor-api";

const manrope = Manrope({ subsets: ["latin"] });

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getMe(controller.signal)
      .then(setUser)
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (
          cause instanceof ApiError &&
          (cause.status === 401 || cause.status === 404)
        ) {
          router.replace("/login");
          return;
        }
        setError("Could not load your account. Please refresh and try again.");
      });
    return () => controller.abort();
  }, [router]);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setError("");
    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Could not sign out. Please try again.");
      setSigningOut(false);
    }
  }

  return (
    <div
      className={`${manrope.className} min-h-screen bg-[#f6f8f5] text-slate-900 dark:bg-[#101a16] dark:text-slate-100`}
    >
      <header className="border-b border-[#e3ebe3] bg-white/90 dark:border-[#2a3a31] dark:bg-[#15251d]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#153a33] dark:text-emerald-100"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#153a33] text-[#b7eeaa]">
              <Activity size={20} />
            </span>
            PulseGuard<span className="-ml-2 text-emerald-600">.</span>
          </Link>
          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/dashboard"
              className="hidden items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300 sm:flex"
            >
              <LayoutDashboard size={16} />
              Overview
            </Link>
            <ThemeToggle />
            {user && (
              <>
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="max-w-40 truncate text-xs text-slate-500 dark:text-slate-400">
                    {user.email}
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={signOut}
                  disabled={signingOut}
                  className="h-10 rounded-xl px-3"
                >
                  <LogOut size={15} />
                  <span className="hidden sm:inline">
                    {signingOut ? "Signing out..." : "Sign out"}
                  </span>
                  <span className="sr-only sm:hidden">Sign out</span>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 lg:px-12 lg:pt-14">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200"
          >
            {error}
          </div>
        )}
        {!user && !error && (
          <DashboardSkeleton />
        )}
        {user && children}
      </main>
    </div>
  );
}
