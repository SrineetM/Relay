import { ShieldCheck } from "lucide-react";
import { RelayHeader } from "@/components/relay-header";
import { redirect } from "next/navigation";
import { VisitBriefs } from "@/components/visit-briefs";
import { HealthTimeline } from "@/components/health-timeline";
import { WorkspaceOverview } from "@/components/workspace-overview";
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
      <main className="mx-auto max-w-7xl px-5 pt-9 pb-16 sm:px-8 sm:pt-13 lg:px-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 border-b pb-7 sm:mb-10 sm:pb-9">
          <div className="min-w-0">
            <h1 className="font-serif text-5xl leading-[0.97] tracking-tight sm:text-6xl lg:text-7xl">Your workspace</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">Review your health records and prepare a brief for your next specialist visit.</p>
          </div>
          {user.email && (
            <p className="flex min-w-0 max-w-full items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck size={16} className="shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 wrap-anywhere">{user.email}</span>
            </p>
          )}
        </div>
        <WorkspaceOverview />
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] lg:gap-10 xl:gap-14">
          <HealthTimeline />
          <VisitBriefs />
        </div>
      </main>
    </RelayQueryProvider>
  );
}
