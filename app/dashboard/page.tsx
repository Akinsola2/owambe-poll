import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logOut } from "@/app/actions";
import CopyLinkButton from "./copy-link-button";
import NewPollForm from "./new-poll-form";
import PollOpenControl from "./poll-open-control";

type Poll = {
  id: string;
  code: string;
  question: string;
  is_open: boolean;
};

async function AccountBar() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw error;
  }
  if (!user) {
    redirect("/login");
  }

  return (
    <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
      <Link aria-label="Owambe Polls home" className="inline-flex items-center gap-3" href="/">
        <span className="grid size-10 place-items-center rounded-xl bg-[#f36b48] text-lg font-black text-[#29152f]">
          ✳
        </span>
        <span className="text-lg font-black tracking-[-0.06em]">
          owambe<span className="font-medium text-[#885d87]">polls</span>
        </span>
      </Link>
      <div className="flex items-center gap-3">
        <p className="text-sm text-[#6d5a70]">
          Logged in as <span className="font-bold text-[#29152f]">{user.email}</span>
        </p>
        <form action={logOut}>
          <button
            className="rounded-full border border-[#e8dce2] px-4 py-2 text-sm font-bold text-[#5b465f] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95739]"
            type="submit"
          >
            Log out
          </button>
        </form>
      </div>
    </header>
  );
}

async function PollList() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }
  if (!user) {
    redirect("/login");
  }

  const { data: polls, error } = await supabase
    .from("polls")
    .select("id, code, question, is_open, created_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to load host polls", { code: error.code });
    return (
      <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800" role="alert">
        {error.code === "PGRST205"
          ? "The poll database has not been set up yet. Run db/schema.sql in your Supabase SQL Editor, then refresh this page."
          : "Your polls could not be loaded. Please refresh and try again."}
      </p>
    );
  }

  if (polls.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#d9c9d7] bg-white/70 px-6 py-10 text-center">
        <span aria-hidden="true" className="mb-3 inline-block text-3xl text-[#f36b48]">✳</span>
        <h3 className="text-lg font-extrabold text-[#29152f]">Your first poll starts a conversation.</h3>
        <p className="mt-2 text-sm text-[#78677b]">
          Make one above, then share the link or put its QR code on the big screen.
        </p>
      </div>
    );
  }

  return (
    <ul className="grid gap-4">
      {polls.map((poll: Poll) => {
        const sharePath = `/p/${poll.code}`;

        return (
          <li
            className="rounded-2xl border border-[#eee2e6] bg-white p-5 shadow-sm shadow-[#29152f]/[0.03] sm:p-6"
            key={poll.id}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="mb-3 flex items-center gap-2">
                  <span
                    className={`size-2 rounded-full ${poll.is_open ? "bg-emerald-500" : "bg-[#a59aa6]"}`}
                  />
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide ${poll.is_open ? "bg-emerald-50 text-emerald-800" : "bg-[#f3eef2] text-[#726674]"}`}
                  >
                    {poll.is_open ? "Open" : "Closed"}
                  </span>
                </div>
                <h3 className="break-words text-lg font-extrabold leading-snug text-[#29152f] sm:text-xl">
                  {poll.question}
                </h3>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link
                    className="text-sm font-semibold text-[#795f7b] underline decoration-[#d9c9d7] underline-offset-4 hover:text-[#d95739]"
                    href={sharePath}
                  >
                    {sharePath}
                  </Link>
                  <CopyLinkButton href={sharePath} />
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                <PollOpenControl isOpen={poll.is_open} pollId={poll.id} />
                <Link
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#29152f] px-4 text-sm font-bold text-white transition hover:bg-[#49284f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f36b48]"
                  href={`${sharePath}/present`}
                >
                  Present <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function LoadingCard({ label }: { label: string }) {
  return (
    <div
      aria-label={label}
      className="h-16 animate-pulse rounded-2xl bg-[#eee5e9]"
      role="status"
    />
  );
}

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-[#fff8ec] px-4 py-6 text-[#29152f] sm:px-8 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <Suspense fallback={<LoadingCard label="Loading your account" />}>
          <AccountBar />
        </Suspense>

        <section
          className="mb-10 rounded-[28px] bg-white p-5 shadow-xl shadow-[#29152f]/[0.05] sm:p-8"
          id="new-poll"
        >
          <div className="mb-6">
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#d95739]">
              MAKE THE ROOM DECIDE
            </p>
            <h1 className="text-3xl font-black tracking-[-0.06em] sm:text-4xl">
              New poll<span className="text-[#f36b48]">.</span>
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#78677b]">
              One question, a few choices, and the whole party gets a say.
            </p>
          </div>
          <NewPollForm />
        </section>

        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="mb-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#d95739]">
                YOUR PARTY, YOUR POLLS
              </p>
              <h2 className="text-2xl font-black tracking-[-0.05em]">Your polls</h2>
            </div>
          </div>
          <Suspense
            fallback={
              <div className="grid gap-4">
                <LoadingCard label="Loading your polls" />
                <LoadingCard label="Loading your polls" />
              </div>
            }
          >
            <PollList />
          </Suspense>
        </section>
      </div>
    </main>
  );
}
