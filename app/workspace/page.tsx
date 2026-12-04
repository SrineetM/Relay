import { ShieldCheck } from "lucide-react";
import { RelayHeader } from "@/components/relay-header";
import { redirect } from "next/navigation";
import { VisitBriefs } from "@/components/visit-briefs";
import { HealthTimeline } from "@/components/health-timeline";
import { LogoutForm } from "@/components/logout-form";
import { createClient } from "@/lib/supabase/server";
import { RelayQueryProvider } from "@/lib/trpc/client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Workspace | Relay" };

export default async function WorkspacePage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return (
    <RelayQueryProvider key={user.id}>
      <RelayHeader>
        <nav aria-label="Account"><LogoutForm /></nav>
      </RelayHeader>
      <main className="mx-auto max-w-7xl px-4 pb-12 sm:px-8">
        <div className="my-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-muted px-5 py-5 sm:my-7 sm:px-7">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your workspace</h1>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">Review your timeline and prepare briefs for upcoming appointments.</p>
          </div>
          {user.email && (
            <p className="flex min-w-0 items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm text-muted-foreground">
              <ShieldCheck size={17} className="shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 break-all">Signed in as {user.email}</span>
            </p>
          )}
        </div>
        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
          <HealthTimeline />
          <VisitBriefs />
        </div>
      </main>
    </RelayQueryProvider>
  );
}
