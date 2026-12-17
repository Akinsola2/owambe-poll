import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { LivePollResult } from "@/components/LiveResults";
import { createClient } from "@/lib/supabase/server";
import VoteExperience from "./vote-experience";

type PollPageProps = {
  params: Promise<{ code: string }>;
};

type PollOption = {
  id: string;
  label: string;
  position: number;
};

function PollLoading() {
  return (
    <main className="min-h-screen bg-[#fff8ec] px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-xl animate-pulse space-y-5">
        <div className="h-10 w-40 rounded-xl bg-[#eee5e9]" />
        <div className="h-56 rounded-3xl bg-[#29152f]" />
        <div className="h-72 rounded-3xl bg-white" />
      </div>
    </main>
  );
}

async function PollContent({ params }: PollPageProps) {
  await connection();
  const { code } = await params;
  const supabase = await createClient();
  const { data: poll, error: pollError } = await supabase
    .from("polls")
    .select("id, code, question, is_open")
    .eq("code", code)
    .maybeSingle();

  if (pollError) {
    console.error("Failed to load public poll", { code: pollError.code });
    throw pollError;
  }
  if (!poll) {
    notFound();
  }

  const { data: optionRows, error: optionsError } = await supabase
    .from("options")
    .select("id, label, position")
    .eq("poll_id", poll.id)
    .order("position", { ascending: true });

  if (optionsError) {
    console.error("Failed to load poll options", {
      code: optionsError.code,
    });
    throw optionsError;
  }

  const options: PollOption[] = (optionRows ?? []).map((option) => ({
    id: option.id,
    label: option.label,
    position: option.position,
  }));
  const cookieStore = await cookies();
  const voterId = cookieStore.get("voter_id")?.value;
  let hasVoted = false;

  if (voterId) {
    const { data: existingVote, error: voteLookupError } = await supabase
      .from("votes")
      .select("id")
      .eq("poll_id", poll.id)
      .eq("voter_id", voterId)
      .maybeSingle();

    if (voteLookupError) {
      console.error("Failed to check whether browser already voted", {
        code: voteLookupError.code,
      });
      throw voteLookupError;
    }

    hasVoted = Boolean(existingVote);
  }

  const showResults = !poll.is_open || hasVoted;
  let results: LivePollResult[] = [];

  if (showResults) {
    const { data: resultRows, error: resultsError } = await supabase
      .from("poll_results")
      .select("poll_id, option_id, label, position, votes")
      .eq("poll_id", poll.id)
      .order("position", { ascending: true });

    if (resultsError) {
      console.error("Failed to load poll results", {
        code: resultsError.code,
      });
      throw resultsError;
    }

    results = (resultRows ?? []).map((result) => ({
      option_id: result.option_id,
      label: result.label,
      position: result.position,
      votes: Number(result.votes),
    }));
  }

  return (
    <main className="min-h-screen bg-[#fff8ec] px-4 py-7 text-[#29152f] sm:py-12">
      <div className="mx-auto max-w-xl">
        <header className="mb-6 flex items-center justify-between gap-3">
          <Link
            aria-label="Owambe Polls home"
            className="inline-flex items-center gap-2.5 text-base font-black tracking-[-0.06em]"
            href="/"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-[#f36b48] text-lg text-[#29152f]">
              ✳
            </span>
            <span>
              owambe<span className="font-medium text-[#885d87]">polls</span>
            </span>
          </Link>
          <span className="rounded-full border border-[#e5d7df] bg-white/70 px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#795f7b]">
            You&apos;re invited
          </span>
        </header>

        <section className="relative mb-5 overflow-hidden rounded-3xl bg-[#29152f] px-6 py-8 text-[#fff9f0] shadow-xl shadow-[#29152f]/10 sm:px-8 sm:py-10">
          <span aria-hidden="true" className="absolute -right-2 top-1 text-7xl text-[#ff7959]/20">✳</span>
          <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.18em] text-[#e8d8e8]">
            THE PARTY HAS A SAY
          </p>
          <h1 className="relative max-w-[16ch] break-words text-4xl font-black leading-[1.05] tracking-[-0.065em] sm:text-5xl">
            {poll.question}
          </h1>
          <p className="mt-5 text-sm text-[#d2c1d4]">
            Pick your answer and see what everyone thinks.
          </p>
        </section>

        <Suspense fallback={<PollLoading />}>
          <VoteExperience
            code={code}
            hasVoted={hasVoted}
            isOpen={poll.is_open}
            options={options}
            pollId={poll.id}
            results={results}
          />
        </Suspense>

        <p className="mt-6 text-center text-xs text-[#8b7b8d]">
          Made for good food, great music, and the people we love.
        </p>
      </div>
    </main>
  );
}

export default function PollPage(props: PollPageProps) {
  return (
    <Suspense fallback={<PollLoading />}>
      <PollContent params={props.params} />
    </Suspense>
  );
}
