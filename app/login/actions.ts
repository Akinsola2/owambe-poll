"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  error?: string;
  message?: string;
};

function getCredentials(formData: FormData) {
  const email = formData.get("email");
  const password = formData.get("password");

  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof password !== "string" ||
    password.length < 8
  ) {
    return null;
  }

  return { email: email.trim(), password };
}

export async function logIn(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const credentials = getCredentials(formData);
  if (!credentials) {
    return { error: "Wrong email or password" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials);

  if (error) {
    console.error("Supabase sign-in failed", {
      code: error.code,
      status: error.status,
    });

    if (error.code === "email_not_confirmed") {
      return {
        error: "Confirm your email from the link we sent before logging in.",
      };
    }

    if (error.status === 429) {
      return {
        error: "Too many login attempts. Please wait a moment and try again.",
      };
    }

    if (
      error.message.toLowerCase().includes("api key") ||
      error.message.toLowerCase().includes("apikey")
    ) {
      return {
        error:
          "The Supabase project key was rejected. Check the URL and publishable key in .env.local.",
      };
    }

    if (error.code === "invalid_credentials") {
      return {
        error:
          "We couldn't log you in with those details. Check your email and password, or create a host account first.",
      };
    }

    return {
      error: "We couldn't log you in right now. Please try again in a moment.",
    };
  }

  redirect("/dashboard");
}

export async function signUp(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const firstName = formData.get("firstName");
  const lastName = formData.get("lastName");
  const credentials = getCredentials(formData);
  const confirmPassword = formData.get("confirmPassword");

  if (
    typeof firstName !== "string" ||
    firstName.trim().length === 0 ||
    typeof lastName !== "string" ||
    lastName.trim().length === 0
  ) {
    return { error: "Enter your first and last name." };
  }

  if (!credentials) {
    return {
      error: "Enter a valid email and a password of at least 8 characters.",
    };
  }

  if (
    typeof confirmPassword !== "string" ||
    credentials.password !== confirmPassword
  ) {
    return { error: "Your passwords do not match." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...credentials,
    options: {
      data: {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      },
    },
  });

  if (error) {
    console.error("Supabase sign-up failed", {
      code: error.code,
      status: error.status,
    });

    if (error.code === "user_already_exists") {
      return {
        error:
          "An account with this email already exists. Switch to Log in, or use a different email to create a new account.",
      };
    }

    if (error.status === 401) {
      return {
        error:
          "Supabase rejected the project key. Check that the URL and publishable key in .env.local belong to the same project.",
      };
    }

    return { error: "Unable to create an account with those details." };
  }

  if (!data.session) {
    return {
      message:
        "If this email can be registered, check your inbox for a confirmation link, then log in.",
    };
  }

  redirect("/dashboard");
}
