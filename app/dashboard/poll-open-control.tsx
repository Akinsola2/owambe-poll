"use client";

import { useActionState } from "react";
import { setPollOpen, type PollOpenState } from "./actions";

const initialState: PollOpenState = {};

export default function PollOpenControl({
  pollId,
  isOpen,
}: {
  pollId: string;
  isOpen: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    setPollOpen.bind(null, pollId, !isOpen),
    initialState,
  );

  return (
    <div className="flex flex-col items-start gap-1">
      <form action={formAction}>
        <button
          className={`inline-flex min-h-10 items-center justify-center rounded-xl border px-4 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60 ${
            isOpen
              ? "border-[#f1c8b9] text-[#a9432d] hover:bg-[#fff2e8] focus-visible:outline-[#d95739]"
              : "border-emerald-200 text-emerald-800 hover:bg-emerald-50 focus-visible:outline-emerald-700"
          }`}
          disabled={isPending}
          type="submit"
        >
          {isPending ? "Updating…" : isOpen ? "Close voting" : "Reopen"}
        </button>
      </form>
      {(state.error || state.success) && (
        <p
          aria-live="polite"
          className={`text-xs font-semibold ${
            state.error ? "text-red-700" : "text-emerald-800"
          }`}
          role={state.error ? "alert" : "status"}
        >
          {state.error || state.success}
        </p>
      )}
    </div>
  );
}
