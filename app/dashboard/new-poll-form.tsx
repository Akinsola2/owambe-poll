"use client";

import { useActionState, useEffect, useRef } from "react";
import { createPoll, type CreatePollState } from "./actions";

const initialState: CreatePollState = {};

export default function NewPollForm() {
  const [state, formAction, isPending] = useActionState(
    createPoll,
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <form
      action={formAction}
      className="space-y-6"
      ref={formRef}
    >
      <label className="block">
        <span className="mb-2 block text-sm font-bold text-[#3b2740]">
          What do you want everyone to decide?
        </span>
        <textarea
          className="min-h-28 w-full resize-y rounded-2xl border border-[#e8dce2] bg-white px-4 py-3 text-base text-[#29152f] outline-none transition placeholder:text-[#aa9eaa] focus:border-[#ef7152] focus:ring-4 focus:ring-[#ef7152]/10"
          maxLength={120}
          name="question"
          placeholder="Whose jollof wins tonight?"
          required
        />
        <span className="mt-1 block text-xs text-[#8b7b8d]">
          Keep it short and let the room decide.
        </span>
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-bold text-[#3b2740]">
          Add your options
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, index) => (
            <label className="relative block" key={index}>
              <span className="absolute left-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-lg bg-[#fff1e9] text-xs font-extrabold text-[#d95739]">
                {index + 1}
              </span>
              <input
                autoComplete="off"
                className="min-h-12 w-full rounded-xl border border-[#e8dce2] bg-white py-3 pl-12 pr-3 text-sm text-[#29152f] outline-none transition placeholder:text-[#aa9eaa] focus:border-[#ef7152] focus:ring-4 focus:ring-[#ef7152]/10"
                maxLength={60}
                name="options"
                placeholder={`Option ${index + 1}`}
                type="text"
              />
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#8b7b8d]">
          Add 2–6 options. Leave the rest blank.
        </p>
      </fieldset>

      {state.error && (
        <p
          aria-live="polite"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          role="alert"
        >
          {state.error}
        </p>
      )}
      {state.success && (
        <p
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
          role="status"
        >
          {state.success}
        </p>
      )}

      <button
        className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-[#f36b48] px-5 font-extrabold text-[#29152f] shadow-lg shadow-[#f36b48]/15 transition hover:-translate-y-0.5 hover:bg-[#ff805e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#29152f] disabled:cursor-wait disabled:opacity-60"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Making your poll…" : "Create poll"}
        <span aria-hidden="true">↗</span>
      </button>
    </form>
  );
}
