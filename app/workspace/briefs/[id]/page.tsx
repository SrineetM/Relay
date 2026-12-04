import { notFound, redirect } from "next/navigation";
import { RelayHeader } from "@/components/relay-header";
import { BriefEditor } from "@/components/brief-editor";
import { briefGetInput } from "@/lib/briefs/contracts";
import { createClient } from "@/lib/supabase/server";
import { RelayQueryProvider } from "@/lib/trpc/client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Visit brief | Relay" };

export default async function BriefPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const parsed = briefGetInput.safeParse(await params);
  if (!parsed.success) notFound();

  return (
    <RelayQueryProvider key={user.id}>
      <RelayHeader homeLink={false} />
      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-8 sm:py-7">
        <BriefEditor id={parsed.data.id} />
      </main>
    </RelayQueryProvider>
  );
}
