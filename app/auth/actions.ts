"use server";

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { minimumPasswordLength } from "@/lib/auth/settings";
import { createClient } from "@/lib/supabase/server";

function authMessage(error: AuthError, mode: "login" | "signup") {
  switch (error.code) {
    case "invalid_credentials":
      return "The email or password is incorrect.";
    case "email_not_confirmed":
      return "You need to confirm your email address before signing in.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Try signing in.";
    case "weak_password":
      return "Choose a stronger password with at least 8 characters.";
    case "email_address_invalid":
    case "validation_failed":
      return "Enter a valid email address.";
    case "signup_disabled":
      return "Account creation is currently disabled.";
    default:
      if (error.status === 429) {
        return "Too many attempts. Wait a moment and try again.";
      }
      return mode === "signup"
        ? "Could not create your account. Try again in a moment."
        : "Could not sign you in. Try again in a moment.";
  }
}

async function authenticate(mode: "login" | "signup", formData: FormData) {
  const rawEmail = formData.get("email");
  const email = typeof rawEmail === "string" ? rawEmail.trim() : "";
  const password = formData.get("password");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid email address.";
  }
  if (typeof password !== "string" || password.length < minimumPasswordLength) {
    return `Use a password with at least ${minimumPasswordLength} characters.`;
  }

  const supabase = await createClient();
  const credentials = { email, password };
  const { data, error } = mode === "signup"
    ? await supabase.auth.signUp(credentials)
    : await supabase.auth.signInWithPassword(credentials);

  if (error) {
    return authMessage(error, mode);
  }
  if (!data.session) {
    return "Check your email for a confirmation link, then sign in.";
  }
  redirect("/workspace");
}

export async function login(_previous: string | null, formData: FormData) {
  return authenticate("login", formData);
}

export async function signup(_previous: string | null, formData: FormData) {
  return authenticate("signup", formData);
}

export async function logout(): Promise<string | null> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error) {
    return "Could not sign you out. Try again in a moment.";
  }
  redirect("/");
}
