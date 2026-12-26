import { useRef, useState } from "react";
import { ChartLine, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CheckResult } from "@/lib/monitor-api";

function time(check: CheckResult) {
  return new Date(check.checkedAt).toLocaleTimeString();
}

function HistoryLine({
  samples,
  status,
  selected,
}: {
  samples: CheckResult[];
  status: boolean;
  selected: CheckResult;
}) {
  const first = Date.parse(samples[0].checkedAt);
  const span = Date.parse(samples[samples.length - 1].checkedAt) - first;
  const peak = Math.max(1, ...samples.map((sample) => sample.latencyMs ?? 0));
  const points = samples.map((sample, index) => {
    const x = span
      ? 6 + (588 * (Date.parse(sample.checkedAt) - first)) / span
      : ((index + 1) * 600) / (samples.length + 1);
    const y = status
      ? sample.success
        ? 12
        : 100
      : sample.latencyMs === null
        ? null
        : 100 - (88 * sample.latencyMs) / peak;
    return { x, y, sample };
  });
  const highlight = points.find((point) => point.sample.id === selected.id);
  const hasData = points.some((point) => point.y !== null);
  const value = status
    ? selected.success
      ? "UP"
      : "DOWN"
    : selected.latencyMs === null
      ? "No timing"
      : selected.latencyMs + " ms";

  return (
    <section className="rounded-2xl border border-slate-200 p-4 dark:border-white/10">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold">
          {status ? "Up / Down" : "Response time"}
        </h3>
        <span className="text-xs font-semibold tabular-nums">{value}</span>
      </div>
      <div className="mt-4 flex items-center gap-2">
        <div className="flex h-28 shrink-0 flex-col justify-between py-1 text-right text-xs text-slate-500 dark:text-slate-400">
          <span>{status ? "UP" : peak + " ms"}</span>
          <span>{status ? "DOWN" : "0 ms"}</span>
        </div>
        {hasData ? (
          <svg
            viewBox="0 0 600 112"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="h-28 min-w-0 flex-1"
          >
            {[12, 56, 100].map((y) => (
              <path
                key={y}
                d={`M0 ${y} H600`}
                stroke="currentColor"
                strokeDasharray="4 5"
                opacity=".15"
              />
            ))}
            {points.map(({ x, y, sample }, index) => {
              const prev = points[index - 1];
              if (y === null || !prev || prev.y === null) return null;
              return (
                <path
                  key={sample.id}
                  d={
                    status
                      ? `M${prev.x} ${prev.y} H${x} V${y}`
                      : `M${prev.x} ${prev.y} L${x} ${y}`
                  }
                  fill="none"
                  strokeWidth="2.5"
                  vectorEffect="non-scaling-stroke"
                  stroke="currentColor"
                  className={
                    status
                      ? prev.sample.success
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-500"
                      : "text-sky-600 dark:text-sky-400"
                  }
                />
              );
            })}
            {highlight && (
              <path
                d={`M${highlight.x} 0 V112`}
                stroke="currentColor"
                opacity=".35"
              />
            )}
            {points.map(
              ({ x, y, sample }) =>
                y !== null && (
                  <path
                    key={sample.id}
                    d={`M${x} ${y} h0.01`}
                    strokeLinecap="round"
                    stroke="currentColor"
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={sample.id === selected.id ? 10 : 6}
                    className={
                      status
                        ? sample.success
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-500"
                        : "text-sky-600 dark:text-sky-400"
                    }
                  />
                ),
            )}
          </svg>
        ) : (
          <p className="flex-1 text-center text-sm">
            No response times recorded.
          </p>
        )}
      </div>
      <div className="mt-2 flex justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{time(samples[0])}</span>
        {samples.length > 1 && <span>{time(samples[samples.length - 1])}</span>}
      </div>
    </section>
  );
}

export function MonitorStats({
  name,
  checks,
}: {
  name: string;
  checks: CheckResult[];
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const samples = [...checks].reverse();
  const [selection, setSelection] = useState<string>();
  const selected = checks.find((check) => check.id === selection) ?? checks[0];
  if (!selected) return null;
  return (
    <>
      <Button
        variant="outline"
        disabled={!checks.length}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <ChartLine /> Show stats
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="stats-title"
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl rounded-3xl bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm dark:bg-[#18271f] dark:text-white sm:p-7"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="stats-title" className="break-all text-xl font-bold">
              {name}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Latest {samples.length} saved checks, oldest to newest
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close stats"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </Button>
        </div>
        <div className="space-y-4">
          <HistoryLine selected={selected} samples={samples} status />
          <HistoryLine selected={selected} samples={samples} status={false} />
        </div>
        <label className="mt-5 block text-xs font-medium">
          Inspect check · {new Date(selected.checkedAt).toLocaleString()}
          <input
            type="range"
            min={0}
            max={samples.length - 1}
            disabled={samples.length === 1}
            value={samples.indexOf(selected)}
            aria-valuetext={new Date(selected.checkedAt).toLocaleString()}
            onChange={(event) =>
              setSelection(samples[event.target.valueAsNumber].id)
            }
            className="mt-2 block w-full accent-emerald-600"
          />
        </label>
      </dialog>
    </>
  );
}
