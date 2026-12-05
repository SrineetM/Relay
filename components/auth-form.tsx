"use client";

import { ArrowRight, ClipboardList } from "lucide-react";
import Link from "next/link";
import { RelayHeader } from "@/components/relay-header";
import { Feedback } from "@/components/ui/feedback";
import { useActionState, useState } from "react";
import { login, signup } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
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
      <main className="mx-auto grid max-w-5xl items-start gap-8 px-4 py-10 sm:px-8 sm:py-14 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:gap-8 lg:gap-14">
        <section aria-labelledby="auth-title" className="min-w-0">
          <h1 id="auth-title" className="font-serif text-6xl leading-[0.92] tracking-tight sm:text-7xl">{title}</h1>
          <p className="mt-4 max-w-[44ch] text-base leading-7 text-muted-foreground">
            {isSignup ? "Set up a private workspace to prepare for specialist visits." : "Continue to your health timeline and saved visit briefs."}
          </p>
          <form action={action} className="mt-6 grid max-w-md gap-5 border-t border-foreground/30 pt-6">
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
            <Button type="submit" disabled={pending} className="justify-self-start">
              {pending
                ? (isSignup ? "Creating account…" : "Signing in…")
                : (isSignup ? "Create account" : "Sign in")}
              {!pending && <ArrowRight size={17} aria-hidden="true" />}
            </Button>
          </form>
          <p className="mt-6 max-w-md border-t pt-5 text-sm text-muted-foreground">
            {isSignup ? "Already have an account? " : "New to Relay? "}
            <Link
              className="font-semibold text-primary underline underline-offset-4"
              href={isSignup ? "/login" : "/signup"}
            >
              {isSignup ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </section>
        <aside aria-label="Sample visit brief" className="rounded-xl bg-accent px-5 py-6 text-accent-foreground sm:px-7 sm:py-8">
          <ClipboardList size={25} strokeWidth={1.7} aria-hidden="true" />
          <h2 className="mt-4 font-serif text-4xl leading-none tracking-tight">Try it with sample records.</h2>
          <p className="mt-3 max-w-[34ch] text-sm leading-6">Use fictional visits and lab results to make your first visit brief.</p>
          <Link href="/#sample-brief" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold underline underline-offset-4">
            See a sample brief <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </aside>
      </main>
    </>
  );
}
