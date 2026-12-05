import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { TRPCError } from "@trpc/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PrintableBrief } from "@/components/printable-brief";
import { PrintBriefButton } from "@/components/print-brief-button";
import { Card } from "@/components/ui/card";
import { briefGetInput } from "@/lib/briefs/contracts";
import { canPrintBrief } from "@/lib/briefs/print";
import { createClient } from "@/lib/supabase/server";
import { appRouter } from "@/server/api/root";
import { getDatabase } from "@/server/db/client";
import "./print.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Print visit brief | Relay", robots: { index: false, follow: false } };

async function readSavedBrief(id: string, userId: string) {
  try {
    const { brief } = await appRouter.createCaller({ userId, db: getDatabase() }).briefs.get({ id });
    return brief;
  } catch (error) {
    if (error instanceof TRPCError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
}

export default async function PrintBriefPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const parsed = briefGetInput.safeParse(await params);
  if (!parsed.success) notFound();

  const brief = await readSavedBrief(parsed.data.id, user.id);
  const printable = canPrintBrief(brief);

  return (
    <main className="relay-print-page mx-auto max-w-3xl px-4 py-6 sm:px-8">
      <div className="brief-print-controls mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={"/workspace/briefs/" + brief.id} className={buttonVariants("ghost")}>
          <ArrowLeft size={17} aria-hidden="true" /> Back to brief editor
        </Link>
        {printable && <PrintBriefButton />}
      </div>
      {printable ? <PrintableBrief brief={brief} /> : (
        <Card className="brief-print-controls print:hidden">
          <h1 className="text-2xl font-semibold">This brief is empty</h1>
          <p className="mt-2 text-muted-foreground">Save at least one selected record or question before printing.</p>
        </Card>
      )}
    </main>
  );
}
