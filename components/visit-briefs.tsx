"use client";

import { infiniteQueryOptions, useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ChevronRight, ClipboardList, Plus } from "lucide-react";
import { Feedback } from "@/components/ui/feedback";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requestError, useTRPC, useTRPCClient } from "@/lib/trpc/client";

const appointmentDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function VisitBriefs() {
  const trpc = useTRPC();
  const client = useTRPCClient();
  const draftId = useRef<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    function refreshAfterBack(event: PageTransitionEvent) {
      if (event.persisted) void queryClient.resetQueries(trpc.briefs.list.pathFilter());
    }
    window.addEventListener("pageshow", refreshAfterBack);
    return () => window.removeEventListener("pageshow", refreshAfterBack);
  }, [queryClient, trpc]);
  const drafts = useInfiniteQuery(infiniteQueryOptions({
    queryKey: trpc.briefs.list.infiniteQueryKey(),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => client.briefs.list.query(
      pageParam === undefined ? {} : { cursor: pageParam }, { signal },
    ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  }));
  const create = useMutation(trpc.briefs.create.mutationOptions({
    onSuccess: ({ brief }) => {
      // Enter the editor in its own document so browser Back triggers its unsaved-change warning.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/workspace/briefs/" + brief.id);
    },
  }));
  const items = drafts.data?.pages.flatMap(({ items }) => items) ?? [];

  return (
    <section aria-labelledby="visit-briefs" className="min-w-0 space-y-5 border-t pt-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 xl:pl-10">
      <div>
        <h2 id="visit-briefs" className="font-serif text-3xl leading-none tracking-tight sm:text-4xl">Visit briefs</h2>
        <p className="mt-2 text-sm text-muted-foreground">Records and questions to take to an appointment.</p>
      </div>
      <Button disabled={create.isPending || create.isSuccess} onClick={() => {
        draftId.current ??= crypto.randomUUID();
        create.mutate({ clientDraftId: draftId.current });
      }}>
        <Plus size={17} aria-hidden="true" /> {create.isPending || create.isSuccess ? "Opening draft…" : "New brief"}
      </Button>
      {create.isError && <Feedback tone="error">{requestError(create.error, "Could not create the brief. Try again.")}</Feedback>}
      {drafts.isPending && <Feedback tone="loading">Loading briefs&hellip;</Feedback>}
      {drafts.isError && (
        <div className="space-y-2">
          <Feedback tone="error">{requestError(drafts.error, "Could not load your briefs.")}</Feedback>
          <Button variant="outline" onClick={() => void (drafts.isFetchNextPageError ? drafts.fetchNextPage() : drafts.refetch())}>Retry</Button>
        </div>
      )}
      {drafts.isSuccess && !items.length && (
        <Card className="border-dashed bg-background p-5 shadow-none">
          <ClipboardList size={20} className="text-primary" aria-hidden="true" />
          <h3 className="mt-3 font-serif text-xl">No saved briefs</h3>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Start with a question for your clinician or add records from your timeline.</p>
        </Card>
      )}
      {items.length > 0 && (
        <ul className="divide-y rounded-lg border bg-card">
          {items.map((brief) => {
            const href = "/workspace/briefs/" + brief.id;
            return (
              <li key={brief.id}>
                <a href={href} className="flex min-h-18 items-center gap-3 px-4 py-3 hover:bg-muted/45 focus-visible:outline-offset-[-3px]">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground"><ClipboardList size={18} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-anywhere font-semibold">{brief.title}</span>
                    {brief.appointmentOn && <span className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><CalendarDays size={14} aria-hidden="true" /> <time dateTime={brief.appointmentOn}>{appointmentDate.format(new Date(`${brief.appointmentOn}T00:00:00Z`))}</time></span>}
                  </span>
                  <ChevronRight size={17} className="shrink-0 text-primary" aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {drafts.hasNextPage && !drafts.isFetchNextPageError && (
        <Button variant="outline" disabled={drafts.isFetchingNextPage} onClick={() => void drafts.fetchNextPage()}>
          {drafts.isFetchingNextPage ? "Loading…" : "Load more briefs"}
        </Button>
      )}
    </section>
  );
}
