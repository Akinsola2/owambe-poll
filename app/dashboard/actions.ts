"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CreatePollState = {
  error?: string;
  success?: string;
};

export type PollOpenState = {
  error?: string;
  success?: string;
};

function characterCount(value: string) {
  return [...value].length;
}

export async function setPollOpen(
  pollId: string,
  isOpen: boolean,
  previousState: PollOpenState,
  formData: FormData,
): Promise<PollOpenState> {
  void previousState;
  void formData;

  if (
    typeof pollId !== "string" ||
    pollId.length === 0 ||
    typeof isOpen !== "boolean"
  ) {
    return { error: "That poll doesn't exist, or it isn't yours." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("polls")
    .update({ is_open: isOpen })
    .eq("id", pollId)
    .select("id");

  if (error?.code === "42501") {
    return { error: "That poll doesn't exist, or it isn't yours." };
  }
  if (error) {
    console.error("Failed to update poll status", { code: error.code });
    return { error: "Poll status could not be updated. Please try again." };
  }
  if (!data || data.length === 0) {
    return { error: "That poll doesn't exist, or it isn't yours." };
  }

  revalidatePath("/dashboard");
  return { success: isOpen ? "Voting reopened." : "Voting closed." };
}

export async function createPoll(
  _previousState: CreatePollState,
  formData: FormData,
): Promise<CreatePollState> {
  const questionValue = formData.get("question");

  if (typeof questionValue !== "string") {
    return { error: "Enter a question for your poll." };
  }

  const question = questionValue.trim();
  if (characterCount(question) < 1 || characterCount(question) > 120) {
    return { error: "Your question must be between 1 and 120 characters." };
  }

  const optionValues = formData.getAll("options");
  if (optionValues.some((value) => typeof value !== "string")) {
    return { error: "Check each poll option and try again." };
  }

  const options = optionValues
    .filter((option): option is string => typeof option === "string")
    .map((option) => option.trim())
    .filter((option) => option.length > 0);

  if (options.length < 2 || options.length > 6) {
    return { error: "Add between 2 and 6 options to your poll." };
  }

  if (options.some((option) => characterCount(option) > 60)) {
    return { error: "Each option must be 60 characters or fewer." };
  }

  const normalizedOptions = options.map((option) => option.toLowerCase());
  if (new Set(normalizedOptions).size !== normalizedOptions.length) {
    return { error: "Poll options must be different from one another." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    console.error("Could not verify the poll host", { code: authError.code });
    return { error: "Please log in again before creating a poll." };
  }

  if (!user) {
    redirect("/login");
  }

  const { data: poll, error: pollError } = await supabase
    .from("polls")
    .insert({ question })
    .select("id, code")
    .single();

  if (pollError) {
    console.error("Failed to create poll", { code: pollError.code });
    if (pollError.code === "PGRST205") {
      return {
        error:
          "The poll database has not been set up yet. Run db/schema.sql in your Supabase SQL Editor.",
      };
    }
    return { error: "Your poll could not be created. Please try again." };
  }

  const { error: optionsError } = await supabase.from("options").insert(
    options.map((label, position) => ({
      poll_id: poll.id,
      label,
      position,
    })),
  );

  if (optionsError) {
    console.error("Failed to save poll options", {
      code: optionsError.code,
      pollId: poll.id,
    });

    const { error: cleanupError } = await supabase
      .from("polls")
      .delete()
      .eq("id", poll.id)
      .eq("owner_id", user.id);

    if (cleanupError) {
      console.error("Failed to remove poll with unsaved options", {
        code: cleanupError.code,
        pollId: poll.id,
      });
      revalidatePath("/dashboard");
      return {
        error:
          "Your poll was saved, but its options were not. Please contact the app host before retrying.",
      };
    }

    return {
      error: "Your poll's options could not be saved. Please try again.",
    };
  }

  revalidatePath("/dashboard");
  return { success: "Poll created" };
}
