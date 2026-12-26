import { useEffect, useRef } from "react";
import { Globe2, LoaderCircle, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  name: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteMonitorDialog({
  name,
  busy,
  onCancel,
  onConfirm,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="delete-title"
      aria-describedby="delete-description delete-target"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-black/5 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-[#091e19]/55 backdrop:backdrop-blur-sm dark:border-white/10 dark:bg-[#18271f] dark:text-white"
    >
      <div className="p-6 sm:p-7">
        <div className="mb-5 flex items-start justify-between">
          <span className="grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-100 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/20">
            <Trash2 size={22} aria-hidden />
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close"
            disabled={busy}
            onClick={onCancel}
            className="text-slate-500 dark:text-slate-300"
          >
            <X />
          </Button>
        </div>
        <h2 id="delete-title" className="text-2xl font-bold tracking-tight">
          Delete monitor?
        </h2>
        <p
          id="delete-description"
          className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300"
        >
          This will stop monitoring and permanently delete all check history.
          You can’t undo this action.
        </p>
        <div
          id="delete-target"
          className="mt-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-white/5"
        >
          <Globe2
            aria-hidden
            size={18}
            className="shrink-0 text-emerald-700 dark:text-emerald-300"
          />
          <strong className="min-w-0 text-sm [overflow-wrap:anywhere]">
            {name}
          </strong>
        </div>
      </div>
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 px-6 py-5 sm:px-7 dark:border-white/10">
        <Button
          autoFocus
          variant="outline"
          disabled={busy}
          onClick={onCancel}
          className="h-10 rounded-xl px-4"
        >
          Cancel
        </Button>
        <Button
          disabled={busy}
          onClick={onConfirm}
          className="h-10 rounded-xl bg-rose-700 px-4 font-semibold text-white hover:bg-rose-800 focus-visible:ring-rose-400/50"
        >
          {busy && <LoaderCircle aria-hidden className="animate-spin" />}
          {busy ? "Deleting..." : "Delete monitor"}
        </Button>
      </div>
    </dialog>
  );
}
