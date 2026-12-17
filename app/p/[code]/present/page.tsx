import { headers } from "next/headers";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { QRCodeSVG } from "qrcode.react";
import LiveResults, { type LivePollResult } from "@/components/LiveResults";
import { createClient } from "@/lib/supabase/server";

type PresentPageProps = {
  params: Promise<{ code: string }>;
};

function getPublicOrigin(requestHeaders: Headers) {
  const forwardedHost = requestHeaders.get("x-forwarded-host");
  const host = (forwardedHost ?? requestHeaders.get("host"))
    ?.split(",")[0]
    .trim();
  const forwardedProtocol = requestHeaders.get("x-forwarded-proto");
  const protocol =
    forwardedProtocol?.split(",")[0].trim() ||
    (process.env.NODE_ENV === "development" ? "http" : "https");

  if (
    !host ||
    /[\s/@\\?#]/.test(host) ||
    (protocol !== "http" && protocol !== "https")
  ) {
    throw new Error("Unable to determine a valid public poll URL.");
  }

  const origin = new URL(`${protocol}://${host}`);
  if (
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  ) {
    throw new Error("Unable to determine a valid public poll URL.");
  }

  return origin.origin;
}

function PresentLoading() {
  return (
    <main className="min-h-screen animate-pulse bg-[#29152f] p-8">
      <div className="mx-auto grid min-h-[80vh] max-w-7xl grid-cols-2 gap-10">
        <div className="rounded-3xl bg-white/10" />
        <div className="rounded-3xl bg-white/10" />
      </div>
    </main>
  );
}

async function PresentContent({ params }: PresentPageProps) {
  await connection();
  const { code } = await params;
  const supabase = await createClient();
  const { data: poll, error: pollError } = await supabase
    .from("polls")
    .select("id, code, question, is_open")
    .eq("code", code)
    .maybeSingle();

  if (pollError) {
    console.error("Failed to load poll for presentation", {
      code: pollError.code,
    });
    throw pollError;
  }
  if (!poll) {
    notFound();
  }

  const { data: resultRows, error: resultsError } = await supabase
    .from("poll_results")
    .select("poll_id, option_id, label, position, votes")
    .eq("poll_id", poll.id)
    .order("position", { ascending: true });

  if (resultsError) {
    console.error("Failed to load presentation results", {
      code: resultsError.code,
    });
    throw resultsError;
  }

  const startingResults: LivePollResult[] = (resultRows ?? []).map(
    (result) => ({
      option_id: result.option_id,
      label: result.label,
      position: result.position,
      votes: Number(result.votes),
    }),
  );
  const requestHeaders = await headers();
  const origin = getPublicOrigin(requestHeaders);
  const voteUrl = new URL(`/p/${encodeURIComponent(poll.code)}`, origin).toString();

  return (
    <main className="min-h-screen bg-[#29152f] px-5 py-6 text-[#fff9f0] sm:px-10 sm:py-8">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1500px] flex-col">
        <header className="mb-8 flex items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-[#f36b48] text-xl text-[#29152f]">
              ✳
            </span>
            <span className="text-lg font-black tracking-[-0.06em]">
              owambe<span className="font-medium text-[#cbb5cf]">polls</span>
            </span>
          </div>
          <span className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.12em] text-[#eee1ef]">
            {poll.is_open && (
              <span className="size-2 rounded-full bg-[#65e0b0] shadow-[0_0_0_4px_rgb(101_224_176_/_14%)]" />
            )}
            {poll.is_open ? "Live poll" : "Poll closed"}
          </span>
        </header>

        {!poll.is_open && (
          <div
            aria-live="polite"
            className="mb-6 rounded-2xl bg-[#ff704c] px-5 py-4 text-center text-xl font-black text-[#29152f] sm:text-2xl"
            role="status"
          >
            Voting closed
          </div>
        )}

        <div className="grid flex-1 items-center gap-8 pb-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
          <section className="min-w-0">
            <p className="mb-5 text-xs font-extrabold uppercase tracking-[0.2em] text-[#f4c744]">
              THE ROOM DECIDES
            </p>
            <h1 className="mb-10 max-w-5xl break-words text-5xl font-black leading-[0.98] tracking-[-0.07em] sm:text-6xl lg:text-7xl xl:text-8xl">
              {poll.question}
            </h1>
            <div className="rounded-3xl bg-[#fff9f0] p-5 text-[#29152f] sm:p-8">
              <LiveResults
                pollId={poll.id}
                startingResults={startingResults}
              />
            </div>
          </section>

          <aside className="mx-auto w-full max-w-[340px] rounded-3xl bg-[#fff9f0] p-5 text-center text-[#29152f] shadow-2xl shadow-black/20 sm:p-7 lg:mx-0">
            <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.16em] text-[#795f7b]">
              SCAN TO HAVE YOUR SAY
            </p>
            <div className="mx-auto grid aspect-square w-full place-items-center rounded-2xl bg-white p-3">
              <QRCodeSVG
                bgColor="#ffffff"
                fgColor="#29152f"
                level="H"
                marginSize={4}
                size={256}
                title="Scan to vote on this poll"
                value={voteUrl}
              />
            </div>
            <a
              className="mt-4 block break-all rounded-xl bg-[#f7f0f3] px-3 py-3 text-sm font-bold text-[#604c64] underline decoration-[#bba6be] underline-offset-4"
              href={voteUrl}
            >
              {voteUrl}
            </a>
            <p className="mt-3 text-xs text-[#8b7b8d]">
              Open the link on your phone to vote.
            </p>
          </aside>
        </div>

        <footer className="pt-4 text-center text-xs font-medium text-[#cbb5cf]">
          Owambe Polls · Good food. Great music. Everyone gets a vote.
        </footer>
      </div>
    </main>
  );
}

export default function PresentPage(props: PresentPageProps) {
  return (
    <Suspense fallback={<PresentLoading />}>
      <PresentContent params={props.params} />
    </Suspense>
  );
}
