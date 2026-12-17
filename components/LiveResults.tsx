"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type LivePollResult = {
  option_id: string;
  label: string;
  position: number;
  votes: number;
};

const resultColors = [
  "#ff704c",
  "#f2c744",
  "#43c4a0",
  "#ae81e8",
  "#6ba7f7",
  "#e982b1",
];

export default function LiveResults({
  pollId,
  startingResults,
}: {
  pollId: string;
  startingResults: LivePollResult[];
}) {
  const [results, setResults] = useState(startingResults);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    let isRefreshing = false;

    async function refreshResults() {
      if (isRefreshing) {
        return;
      }

      isRefreshing = true;
      try {
        const { data, error } = await supabase
          .from("poll_results")
          .select("poll_id, option_id, label, position, votes")
          .eq("poll_id", pollId)
          .order("position", { ascending: true });

        if (error) {
          console.error("Failed to refresh live poll results", {
            code: error.code,
          });
          return;
        }

        if (active) {
          setResults(
            (data ?? []).map((result) => ({
              option_id: result.option_id,
              label: result.label,
              position: result.position,
              votes: Number(result.votes),
            })),
          );
        }
      } catch (error) {
        console.error("Unexpected error while refreshing poll results", error);
      } finally {
        isRefreshing = false;
      }
    }

    const channel = supabase
      .channel(`poll-votes-${pollId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "votes",
          filter: `poll_id=eq.${pollId}`,
        },
        () => {
          void refreshResults();
        },
      )
      .subscribe((status, error) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Live poll subscription failed", error ?? status);
        }
      });

    const refreshTimer = window.setInterval(() => {
      void refreshResults();
    }, 5_000);
    void refreshResults();

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      void supabase.removeChannel(channel).catch((error: unknown) => {
        console.error("Failed to remove poll subscription", error);
      });
    };
  }, [pollId]);

  const totalVotes = results.reduce((total, result) => total + result.votes, 0);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-xl font-black tracking-[-0.04em] text-[#29152f]">
          Live results
        </h2>
        <span
          aria-live="polite"
          className="rounded-full bg-[#f7f0f3] px-3 py-1.5 text-xs font-bold text-[#604c64]"
        >
          {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
        </span>
      </div>

      {results.length === 0 ? (
        <p className="rounded-xl bg-[#faf6f3] px-4 py-5 text-sm text-[#78677b]">
          There are no results to show yet.
        </p>
      ) : (
        <ol className="space-y-5">
          {results.map((result, index) => {
            const percentage =
              totalVotes === 0
                ? 0
                : Math.round((result.votes / totalVotes) * 100);

            return (
              <li key={result.option_id}>
                <div className="mb-2 flex items-baseline justify-between gap-4">
                  <span className="min-w-0 break-words font-bold text-[#34223a]">
                    {result.label}
                  </span>
                  <span className="shrink-0 text-sm font-extrabold text-[#6f5c73]">
                    {result.votes} {result.votes === 1 ? "vote" : "votes"} ·{" "}
                    {percentage}%
                  </span>
                </div>
                <div
                  aria-label={`${result.label}: ${result.votes} votes, ${percentage}%`}
                  aria-valuemax={100}
                  aria-valuemin={0}
                  aria-valuenow={percentage}
                  className="h-3 overflow-hidden rounded-full bg-[#f0e9e7]"
                  role="progressbar"
                >
                  <span
                    className="block h-full rounded-full transition-[width] duration-700 ease-out"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: resultColors[index % resultColors.length],
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
