"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock3,
  Globe2,
  RefreshCw,
  Settings2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DeleteMonitorDialog } from "@/components/dashboard/delete-monitor-dialog";
import { DashboardSkeleton } from "@/components/dashboard/loading-skeleton";
import { MonitorDialog } from "@/components/dashboard/monitor-dialog";
import { AUTOMATIC_CHECK_LIMIT } from "@/lib/monitor-api";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { MonitorStats } from "./monitor-stats";
import {
  ApiError,
  checkMonitor,
  deleteMonitor,
  getChecks,
  getMonitor,
  type CheckResult,
  type Monitor,
} from "@/lib/monitor-api";
import { formatInterval, formatTime } from "@/lib/monitor-display";

export function MonitorDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [deleting, setDeleting] = useState<Monitor | null>(null);
  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const latestRequest = useRef(0);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = ++latestRequest.current;
      try {
        const [nextMonitor, nextChecks] = await Promise.all([
          getMonitor(id, signal),
          getChecks(id, signal),
        ]);
        if (requestId === latestRequest.current && !signal?.aborted) {
          setMonitor(nextMonitor);
          setChecks(nextChecks);
          setError("");
        }
      } catch (cause) {
        if (signal?.aborted || requestId !== latestRequest.current) return;
        if (cause instanceof ApiError && cause.status === 401) {
          router.replace("/login");
          return;
        }
        if (cause instanceof ApiError && cause.status === 404) {
          setMonitor(null);
          setError("Monitor not found.");
          return;
        }
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load this monitor.",
        );
      } finally {
        if (!signal?.aborted && requestId === latestRequest.current)
          setLoading(false);
      }
    },
    [id, router],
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

  async function runCheck() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await checkMonitor(id);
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
      setBusy(false);
    }
  }

  async function remove() {
    if (!monitor || busy) return;
    setBusy(true);
    setError("");
    try {
      await deleteMonitor(id);
      setDeleting(null);
      router.push("/dashboard");
    } catch (cause) {
      setDeleting(null);
      if (cause instanceof ApiError && cause.status === 401)
        router.replace("/login");
      else
        setError(
          cause instanceof Error ? cause.message : "Could not delete monitor.",
        );
      setBusy(false);
    }
  }

  return (
    <>
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-700 dark:text-slate-400 dark:hover:text-emerald-300"
      >
        <ArrowLeft size={16} /> All monitors
      </Link>
      {error && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200"
        >
          <span>{error}</span>
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => void refresh()}
          >
            Try again
          </button>
        </div>
      )}
      {loading && !monitor && (
        <div className="mt-8">
          <DashboardSkeleton details />
        </div>
      )}
      {monitor && (
        <>
          <div className="mt-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
                Monitor details
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <h1 className="break-all text-3xl font-semibold tracking-tight">
                  {monitor.name}
                </h1>
                <StatusBadge status={monitor.lastStatus} />
              </div>
              <p className="mt-2 break-all text-sm text-slate-500 dark:text-slate-400">
                {monitor.url}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => setEditing(true)}
              >
                <Settings2 size={15} /> Edit
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => setDeleting(monitor)}
              >
                <Trash2 size={15} /> Delete
              </Button>
              <Button
                disabled={busy}
                onClick={() => void runCheck()}
                className="bg-[#153a33] text-white hover:bg-[#245849]"
              >
                <RefreshCw size={15} className={busy ? "animate-spin" : ""} />
                {busy ? "Working..." : "Check now"}
              </Button>
            </div>
          </div>
          <div className="mt-9 grid gap-3 sm:grid-cols-3">
            {[
              {
                label: "Current status",
                value:
                  monitor.lastStatus === "UP"
                    ? "Up"
                    : monitor.lastStatus === "DOWN"
                      ? "Down"
                      : "Not checked",
                icon: Globe2,
              },
              {
                label: `Automatic checks · ${monitor.automaticChecksUsed}/${AUTOMATIC_CHECK_LIMIT}`,
                value: monitor.automaticChecksUsed >= AUTOMATIC_CHECK_LIMIT
                  ? "Limit reached"
                  : `Every ${formatInterval(monitor.intervalSeconds)}`,
                icon: Clock3,
              },
              {
                label: "Last checked",
                value: formatTime(monitor.checkedAt),
                icon: RefreshCw,
              },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-2xl border border-[#e3ebe3] bg-white p-5 dark:border-[#2a3a31] dark:bg-[#18271f]"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {label}
                  <Icon size={16} />
                </div>
                <p className="mt-4 text-lg font-semibold">{value}</p>
              </div>
            ))}
          </div>
          <section
            className="mt-9 overflow-hidden rounded-2xl border border-[#e3ebe3] bg-white dark:border-[#2a3a31] dark:bg-[#18271f]"
            aria-labelledby="history-heading"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 dark:border-[#2a3a31]">
              <div>
                <h2 id="history-heading" className="font-bold">
                  Recent checks
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  The latest 20 saved results. History remains if the URL is
                  changed.
                </p>
              </div>
              <MonitorStats name={monitor.name} checks={checks} />
            </div>
            {checks.length === 0 ? (
              <p className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No checks recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                    <tr>
                      <th scope="col" className="px-5 py-3">
                        Result
                      </th>
                      <th scope="col" className="px-5 py-3">
                        HTTP status
                      </th>
                      <th scope="col" className="px-5 py-3">
                        Response time
                      </th>
                      <th scope="col" className="px-5 py-3">
                        Checked at
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#2a3a31]">
                    {checks.map((check) => (
                      <tr key={check.id}>
                        <td className="whitespace-nowrap px-5 py-4">
                          <StatusBadge status={check.success ? "UP" : "DOWN"} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-slate-600 dark:text-slate-300">
                          {check.statusCode ?? "—"}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-slate-600 dark:text-slate-300">
                          {check.latencyMs === null
                            ? "—"
                            : `${check.latencyMs} ms`}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-slate-600 dark:text-slate-300">
                          {formatTime(check.checkedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
      {deleting && (
        <DeleteMonitorDialog
          name={deleting.name}
          busy={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={() => void remove()}
        />
      )}
      {editing && monitor && (
        <MonitorDialog
          monitor={monitor}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            void refresh();
          }}
        />
      )}
    </>
  );
}
