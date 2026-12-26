"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Clock3,
  Globe2,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeleteMonitorDialog } from "@/components/dashboard/delete-monitor-dialog";
import {
  MonitorRowsSkeleton,
  Skeleton,
} from "@/components/dashboard/loading-skeleton";
import { MonitorDialog } from "@/components/dashboard/monitor-dialog";
import { AUTOMATIC_CHECK_LIMIT, MONITOR_LIMIT } from "@/lib/monitor-api";
import { StatusBadge } from "@/components/dashboard/status-badge";
import {
  ApiError,
  checkMonitor,
  deleteMonitor,
  getMonitors,
  type Monitor,
} from "@/lib/monitor-api";
import { formatInterval, formatTime } from "@/lib/monitor-display";

export default function DashboardPage() {
  const router = useRouter();
  const [deleting, setDeleting] = useState<Monitor | null>(null);
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Monitor | "new" | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = ++latestRequest.current;
      try {
        const result = await getMonitors(signal);
        if (requestId === latestRequest.current && !signal?.aborted) {
          setMonitors(result);
          setError("");
        }
      } catch (cause) {
        if (signal?.aborted || requestId !== latestRequest.current) return;
        if (cause instanceof ApiError && cause.status === 401) {
          router.replace("/login");
          return;
        }
        setError(
          cause instanceof Error ? cause.message : "Could not load monitors.",
        );
      } finally {
        if (!signal?.aborted && requestId === latestRequest.current)
          setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    const controller = new AbortController();
    const requestCounter = latestRequest;
    let polling = false;
    async function poll() {
      if (
        controller.signal.aborted ||
        polling ||
        document.visibilityState !== "visible"
      )
        return;
      polling = true;
      try {
        await refresh(controller.signal);
      } finally {
        polling = false;
      }
    }
    void Promise.resolve().then(poll);
    const timer = window.setInterval(() => void poll(), 15000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      requestCounter.current++;
    };
  }, [refresh]);

  async function runCheck(monitor: Monitor) {
    if (busyId) return;
    setBusyId(monitor.id);
    setError("");
    try {
      await checkMonitor(monitor.id);
      await refresh();
    } catch (cause) {
      setDeleting(null);
      if (cause instanceof ApiError && cause.status === 401)
        router.replace("/login");
      else
        setError(
          cause instanceof Error ? cause.message : "Could not check monitor.",
        );
    } finally {
      setBusyId(null);
    }
  }

  async function remove(monitor: Monitor) {
    if (busyId) return;
    setBusyId(monitor.id);
    setError("");
    try {
      await deleteMonitor(monitor.id);
      setDeleting(null);
      await refresh();
    } catch (cause) {
      setDeleting(null);
      if (cause instanceof ApiError && cause.status === 401)
        router.replace("/login");
      else
        setError(
          cause instanceof Error ? cause.message : "Could not delete monitor.",
        );
    } finally {
      setBusyId(null);
    }
  }

  const visible = monitors.filter((monitor) =>
    `${monitor.name} ${monitor.url}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const up = monitors.filter((monitor) => monitor.lastStatus === "UP").length;
  const down = monitors.filter(
    (monitor) => monitor.lastStatus === "DOWN",
  ).length;
  const unchecked = monitors.length - up - down;

  return (
    <>
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
            Your workspace
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Monitor overview
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {loading ? "Loading your workspace…" : `${monitors.length} of ${MONITOR_LIMIT} monitors used.`}
            {monitors.length >= MONITOR_LIMIT && " Delete one to add another."}
          </p>
        </div>
        <Button
          disabled={loading || monitors.length >= MONITOR_LIMIT}
          onClick={() => setEditing("new")}
          className="h-11 rounded-xl bg-[#153a33] px-5 font-semibold text-white hover:bg-[#245849]"
        >
          <Plus size={17} /> Add monitor
        </Button>
      </div>
      {error && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Total monitors",
            value: monitors.length,
            icon: Globe2,
            color: "text-emerald-700 dark:text-emerald-300",
          },
          {
            label: "Up",
            value: up,
            icon: Activity,
            color: "text-emerald-700 dark:text-emerald-300",
          },
          {
            label: "Down",
            value: down,
            icon: Activity,
            color: "text-rose-700 dark:text-rose-300",
          },
          {
            label: "Not checked",
            value: unchecked,
            icon: Clock3,
            color: "text-slate-500 dark:text-slate-400",
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-2xl border border-[#e3ebe3] bg-white p-5 dark:border-[#2a3a31] dark:bg-[#18271f]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {label}
              </p>
              <Icon size={17} className={color} />
            </div>
            {loading ? (
              <Skeleton className="mt-5 h-9 w-12" />
            ) : (
              <p className="mt-5 text-3xl font-semibold tracking-tight">
                {value}
              </p>
            )}
          </div>
        ))}
      </div>
      <section
        className="mt-9 overflow-hidden rounded-2xl border border-[#e3ebe3] bg-white dark:border-[#2a3a31] dark:bg-[#18271f]"
        aria-labelledby="monitor-list-heading"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 dark:border-[#2a3a31] sm:flex-row sm:items-center">
          <div>
            <h2 id="monitor-list-heading" className="font-bold">
              Your monitors
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Latest saved results, refreshed every 15 seconds while this page
              is visible.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="relative block">
              <span className="sr-only">Search monitors</span>
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search monitors"
                className="h-10 w-full rounded-xl border border-slate-200 bg-transparent pl-9 pr-3 text-sm outline-none focus:border-emerald-600 dark:border-slate-700 sm:w-56"
              />
            </label>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Refresh monitor list"
              onClick={() => void refresh()}
            >
              <RefreshCw size={16} />
            </Button>
          </div>
        </div>
        {loading ? (
          <MonitorRowsSkeleton />
        ) : error && monitors.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">
            Monitor list is unavailable.
          </p>
        ) : visible.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <Globe2 size={21} />
            </span>
            <h3 className="mt-4 font-bold">
              {query ? "No matching monitors" : "No monitors yet"}
            </h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {query
                ? "Try a different search."
                : "Add a website to start tracking its checks."}
            </p>
            {!query && (
              <Button
                onClick={() => setEditing("new")}
                variant="outline"
                className="mt-5"
              >
                <Plus size={15} /> Add your first monitor
              </Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-[#2a3a31]">
            {visible.map((monitor) => (
              <li
                key={monitor.id}
                className="flex flex-col gap-4 p-5 transition hover:bg-slate-50/70 dark:hover:bg-white/[0.02] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <Globe2 size={18} />
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/monitors/${encodeURIComponent(monitor.id)}`}
                      className="inline-flex items-center gap-1 font-bold hover:text-emerald-700 dark:hover:text-emerald-300"
                    >
                      {monitor.name}
                      <ArrowUpRight size={14} />
                    </Link>
                    <p className="mt-1 break-all text-xs text-slate-500 dark:text-slate-400">
                      {monitor.url}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3 lg:justify-end">
                  <StatusBadge status={monitor.lastStatus} />
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium">
                      {monitor.automaticChecksUsed >= AUTOMATIC_CHECK_LIMIT
                        ? "Auto checks finished"
                        : `Every ${formatInterval(monitor.intervalSeconds)}`}
                      {" · "}{monitor.automaticChecksUsed}/{AUTOMATIC_CHECK_LIMIT} automatic
                    </span>
                    <span className="mx-2">·</span>
                    {formatTime(monitor.checkedAt)}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      disabled={busyId !== null}
                      onClick={() => void runCheck(monitor)}
                    >
                      <RefreshCw
                        size={14}
                        className={busyId === monitor.id ? "animate-spin" : ""}
                      />
                      {busyId === monitor.id ? "Working..." : "Check now"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={busyId !== null}
                      aria-label={`Edit ${monitor.name}`}
                      onClick={() => setEditing(monitor)}
                    >
                      <Settings2 size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={busyId !== null}
                      aria-label={`Delete ${monitor.name}`}
                      onClick={() => setDeleting(monitor)}
                      className="text-slate-500 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-300"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {deleting && (
        <DeleteMonitorDialog
          name={deleting.name}
          busy={busyId !== null}
          onCancel={() => setDeleting(null)}
          onConfirm={() => void remove(deleting)}
        />
      )}
      {editing && (
        <MonitorDialog
          monitor={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void refresh();
          }}
        />
      )}
    </>
  );
}
