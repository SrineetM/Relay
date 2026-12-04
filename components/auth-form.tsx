"use client";

import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { RelayHeader } from "@/components/relay-header";
import { Feedback } from "@/components/ui/feedback";
import { useActionState, useState } from "react";
import { login, signup } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { minimumPasswordLength } from "@/lib/auth/settings";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const isSignup = mode === "signup";
  const [message, action, pending] = useActionState(isSignup ? signup : login, null);
  const [email, setEmail] = useState("");
  const title = isSignup ? "Create your account" : "Sign in to Relay";

  return (
    <>
      <RelayHeader />
      <main className="mx-auto max-w-md px-4 py-8 sm:py-15">
        <Card className="p-5 sm:p-8">
          <span className="mb-4 grid size-10 place-items-center rounded-lg bg-muted text-primary">
            <LockKeyhole size={19} aria-hidden="true" />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {isSignup ? "Set up a private workspace to prepare for specialist visits." : "Continue to your health timeline and saved visit briefs."}
          </p>
          <form action={action} className="mt-6 grid gap-5">
            <div className="grid gap-2">
              <label htmlFor="email" className="text-sm font-medium">Email</label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.currentTarget.value)}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="password" className="text-sm font-medium">Password</label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={isSignup ? "new-password" : "current-password"}
                minLength={minimumPasswordLength}
                aria-describedby={isSignup ? "password-hint" : undefined}
                required
              />
              {isSignup && (
                <p id="password-hint" className="text-sm text-muted-foreground">
                  Use at least {minimumPasswordLength} characters.
                </p>
              )}
            </div>
            {message && <Feedback tone="error">{message}</Feedback>}
            <Button type="submit" disabled={pending}>
              {pending
                ? (isSignup ? "Creating account…" : "Signing in…")
                : (isSignup ? "Create account" : "Sign in")}
            </Button>
          </form>
          <p className="mt-6 border-t pt-5 text-sm text-muted-foreground">
            {isSignup ? "Already have an account? " : "New to Relay? "}
            <Link
              className="font-semibold text-primary underline underline-offset-4"
              href={isSignup ? "/login" : "/signup"}
            >
              {isSignup ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </Card>
      </main>
    </>
  );
}
