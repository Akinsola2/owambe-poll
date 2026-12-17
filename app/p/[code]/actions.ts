"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type VoteActionState = {
  error?: string;
  success?: string;
};

function refreshPoll(code: string) {
  revalidatePath(`/p/${code}`);
}

export async function vote(
  code: string,
  _previousState: VoteActionState,
  formData: FormData,
): Promise<VoteActionState> {
  if (!/^[a-z0-9]{6}$/i.test(code)) {
    return { error: "Poll not found." };
  }

  const optionId = formData.get("option_id");
  if (typeof optionId !== "string" || optionId.length === 0) {
    return { error: "Choose an option to vote." };
  }

  const supabase = await createClient();
  const { data: poll, error: pollError } = await supabase
    .from("polls")
    .select("id")
    .eq("code", code)
    .maybeSingle();

  if (pollError) {
    console.error("Failed to load poll before voting", {
      code: pollError.code,
    });
    return { error: "This poll could not be loaded. Please try again." };
  }
  if (!poll) {
    return { error: "Poll not found." };
  }

  const { data: option, error: optionError } = await supabase
    .from("options")
    .select("id")
    .eq("poll_id", poll.id)
    .eq("id", optionId)
    .maybeSingle();

  if (optionError) {
    console.error("Failed to validate poll option", {
      code: optionError.code,
    });
    return { error: "That option could not be checked. Please try again." };
  }
  if (!option) {
    return { error: "Choose a valid option for this poll." };
  }

  const cookieStore = await cookies();
  let voterId = cookieStore.get("voter_id")?.value;

  if (!voterId) {
    voterId = crypto.randomUUID();
    cookieStore.set("voter_id", voterId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
  }

  const { error: voteError } = await supabase.from("votes").insert({
    poll_id: poll.id,
    option_id: option.id,
    voter_id: voterId,
  });

  if (voteError?.code === "23505") {
    refreshPoll(code);
    return { error: "You've already voted on this poll." };
  }
  if (voteError?.code === "42501") {
    refreshPoll(code);
    return { error: "This poll is closed." };
  }
  if (voteError) {
    console.error("Failed to save poll vote", { code: voteError.code });
    return { error: "Your vote could not be saved. Please try again." };
  }

  refreshPoll(code);
  return { success: "Your vote is in!" };
}
