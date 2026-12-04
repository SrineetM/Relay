"use client";

import { infiniteQueryOptions, useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ChevronRight, ClipboardList, Plus } from "lucide-react";
import { Feedback } from "@/components/ui/feedback";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requestError, useTRPC, useTRPCClient } from "@/lib/trpc/client";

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
    <section aria-labelledby="visit-briefs" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="visit-briefs" className="flex items-center gap-2 text-xl font-semibold tracking-tight sm:text-2xl"><ClipboardList size={21} className="text-primary" aria-hidden="true" /> Visit briefs</h2>
        <Button disabled={create.isPending || create.isSuccess} onClick={() => {
          draftId.current ??= crypto.randomUUID();
          create.mutate({ clientDraftId: draftId.current });
        }}>
          <Plus size={17} aria-hidden="true" /> {create.isPending || create.isSuccess ? "Opening draft…" : "New brief"}
        </Button>
      </div>
      {create.isError && <Feedback tone="error">{requestError(create.error, "Could not create the brief. Try again.")}</Feedback>}
      {drafts.isPending && <Feedback tone="loading">Loading briefs&hellip;</Feedback>}
      {drafts.isError && (
        <div className="space-y-2">
          <Feedback tone="error">{requestError(drafts.error, "Could not load your briefs.")}</Feedback>
          <Button variant="outline" onClick={() => void (drafts.isFetchNextPageError ? drafts.fetchNextPage() : drafts.refetch())}>Retry</Button>
        </div>
      )}
      {drafts.isSuccess && !items.length && (
        <Card className="border-dashed bg-background p-5"><p className="font-semibold">No saved briefs</p><p className="mt-1 text-sm leading-6 text-muted-foreground">Start a brief to organize records and questions for your next visit.</p></Card>
      )}
      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((brief) => {
            const href = "/workspace/briefs/" + brief.id;
            return (
              <li key={brief.id}>
                <a href={href} className="flex min-h-18 items-center gap-3 rounded-xl border bg-card p-3.5 shadow-xs hover:border-primary/50 hover:bg-muted/40">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-primary"><ClipboardList size={18} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-anywhere font-semibold">{brief.title}</span>
                    {brief.appointmentOn && <span className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><CalendarDays size={14} aria-hidden="true" /> <time dateTime={brief.appointmentOn}>{brief.appointmentOn}</time></span>}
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
