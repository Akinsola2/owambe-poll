"use client";

import { useActionState } from "react";
import LiveResults, { type LivePollResult } from "@/components/LiveResults";
import { vote, type VoteActionState } from "./actions";

type PollOption = {
  id: string;
  label: string;
  position: number;
};

type VoteExperienceProps = {
  code: string;
  pollId: string;
  isOpen: boolean;
  hasVoted: boolean;
  options: PollOption[];
  results: LivePollResult[];
};

const initialState: VoteActionState = {};

export default function VoteExperience({
  code,
  pollId,
  isOpen,
  hasVoted,
  options,
  results,
}: VoteExperienceProps) {
  const [state, formAction, isPending] = useActionState(
    vote.bind(null, code),
    initialState,
  );
  const showResults = !isOpen || hasVoted;

  if (showResults) {
    return (
      <section className="rounded-3xl border border-[#eee2e6] bg-white p-5 shadow-lg shadow-[#29152f]/[0.04] sm:p-7">
        {!isOpen && (
          <p className="mb-5 rounded-xl bg-[#fff2e8] px-4 py-3 text-sm font-bold text-[#a9432d]">
            Voting is closed
          </p>
        )}
        {state.success && (
          <p className="mb-5 rounded-xl bg-[#eaf9f2] px-4 py-3 text-sm font-bold text-[#17694f]">
            <span aria-hidden="true">🎉 </span>
            Thanks for voting! Your voice is in.
          </p>
        )}
        {state.error && (
          <p
            aria-live="polite"
            className="mb-5 rounded-xl border border-[#f1c8b9] bg-[#fff7f2] px-4 py-3 text-sm font-semibold text-[#9c3527]"
            role="alert"
          >
            {state.error}
          </p>
        )}
        <LiveResults pollId={pollId} startingResults={results} />
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-[#eee2e6] bg-white p-5 shadow-lg shadow-[#29152f]/[0.04] sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-xl font-black tracking-[-0.04em] text-[#29152f]">
          Pick your favourite
        </h2>
        <span className="rounded-full bg-[#eaf9f2] px-3 py-1.5 text-xs font-extrabold text-[#17694f]">
          OPEN
        </span>
      </div>

      <form action={formAction}>
        <fieldset className="space-y-3">
          <legend className="sr-only">Choose one poll option</legend>
          {options.map((option, index) => (
            <button
              className="flex min-h-16 w-full items-center justify-between gap-4 rounded-2xl border-2 border-[#eee2e6] bg-[#fffdfa] px-5 py-4 text-left text-lg font-extrabold text-[#35223a] transition hover:-translate-y-0.5 hover:border-[#f36b48] hover:bg-[#fff3ec] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95739] disabled:cursor-wait disabled:opacity-60 sm:min-h-[72px] sm:px-6 sm:text-xl"
              disabled={isPending}
              key={option.id}
              name="option_id"
              type="submit"
              value={option.id}
            >
              <span className="flex min-w-0 items-center gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#fff0e8] text-sm font-black text-[#d95739]">
                  {index + 1}
                </span>
                <span className="break-words">{option.label}</span>
              </span>
              <span aria-hidden="true" className="text-[#d95739]">↗</span>
            </button>
          ))}
        </fieldset>

        {isPending && (
          <p aria-live="polite" className="mt-4 text-sm font-semibold text-[#78677b]">
            Sending your vote…
          </p>
        )}
        {state.error && (
          <p
            aria-live="polite"
            className="mt-4 rounded-xl border border-[#f1c8b9] bg-[#fff7f2] px-4 py-3 text-sm font-semibold text-[#9c3527]"
            role="alert"
          >
            {state.error}
          </p>
        )}
      </form>

      <p className="mt-5 text-center text-xs text-[#8b7b8d]">
        One tap, one vote. No sign-up needed.
      </p>
    </section>
  );
}
