"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ApiError,
  AUTOMATIC_CHECK_LIMIT,
  createMonitor,
  updateMonitor,
  type Monitor,
  type MonitorInput,
} from "@/lib/monitor-api";

type Props = { monitor?: Monitor; onClose: () => void; onSaved: () => void };

export function MonitorDialog({ monitor, onClose, onSaved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const input: MonitorInput = {
      name: String(form.get("name") ?? "").trim(),
      url: String(form.get("url") ?? "").trim(),
      intervalSeconds: Number(form.get("intervalSeconds")),
    };
    if (!input.name) {
      setError("Enter a monitor name.");
      return;
    }
    try {
      const url = new URL(input.url);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error();
    } catch {
      setError("Enter a valid HTTP or HTTPS URL.");
      return;
    }
    if (
      !Number.isInteger(input.intervalSeconds) ||
      input.intervalSeconds < 30 ||
      input.intervalSeconds > 86400
    ) {
      setError("Interval must be between 30 and 86,400 seconds.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      if (monitor) {
        const changes: Partial<MonitorInput> = {};
        if (input.name !== monitor.name) changes.name = input.name;
        if (input.url !== monitor.url) changes.url = input.url;
        if (input.intervalSeconds !== monitor.intervalSeconds)
          changes.intervalSeconds = input.intervalSeconds;
        if (Object.keys(changes).length)
          await updateMonitor(monitor.id, changes);
      } else {
        await createMonitor(input);
      }
      onSaved();
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        router.replace("/login");
        return;
      }
      setError(
        cause instanceof Error ? cause.message : "Could not save the monitor.",
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-[#122019] dark:text-white dark:focus:ring-emerald-900";
  return (
    <dialog
      ref={dialog}
      aria-labelledby="monitor-dialog-title"
      onClose={onClose}
      onCancel={(event) => {
        if (saving) event.preventDefault();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-black/50 dark:border-slate-700 dark:bg-[#1a2a21] dark:text-slate-100"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-6 dark:border-slate-700">
        <div>
          <h2 id="monitor-dialog-title" className="text-lg font-bold">
            {monitor ? "Edit monitor" : "Add a monitor"}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {monitor
              ? "Editing keeps the current automatic check count."
              : `Automatic monitoring stops after ${AUTOMATIC_CHECK_LIMIT} checks. You can still use Check now.`}
          </p>
        </div>
        <button
          type="button"
          aria-label="Close"
          disabled={saving}
          onClick={() => dialog.current?.close()}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:hover:bg-slate-700"
        >
          <X size={18} />
        </button>
      </div>
      <form onSubmit={submit} className="space-y-5 p-6">
        <div>
          <label htmlFor="monitor-name" className="text-sm font-semibold">
            Monitor name
          </label>
          <input
            id="monitor-name"
            name="name"
            className={inputClass}
            defaultValue={monitor?.name}
            placeholder="My website"
            required
            maxLength={100}
          />
        </div>
        <div>
          <label htmlFor="monitor-url" className="text-sm font-semibold">
            Website URL
          </label>
          <input
            id="monitor-url"
            name="url"
            className={inputClass}
            type="url"
            defaultValue={monitor?.url}
            placeholder="https://example.com"
            required
          />
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Use a public HTTP or HTTPS address.
          </p>
        </div>
        <div>
          <label htmlFor="monitor-interval" className="text-sm font-semibold">
            Check interval{" "}
            <span className="font-normal text-slate-500">(seconds)</span>
          </label>
          <input
            id="monitor-interval"
            name="intervalSeconds"
            className={inputClass}
            type="number"
            defaultValue={monitor?.intervalSeconds ?? 60}
            min={30}
            max={86400}
            step={1}
            required
          />
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Between 30 seconds and 24 hours. Checks can be delayed if the worker
            is busy.
          </p>
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-200"
          >
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="bg-[#153a33] text-white hover:bg-[#245849]"
          >
            {saving ? "Saving..." : monitor ? "Save changes" : "Add monitor"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
