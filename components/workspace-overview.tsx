"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ClipboardList, FlaskConical, Stethoscope } from "lucide-react";
import { BriefDate } from "@/components/printable-brief";
import { useTRPC } from "@/lib/trpc/client";

export function WorkspaceOverview() {
  const trpc = useTRPC();
  const timeline = useQuery(trpc.records.list.queryOptions({ limit: 100 }));
  const records = timeline.data?.items ?? [];
  const latest = records[0];
  const countLabel = timeline.data?.nextCursor ? records.length + "+" : records.length;
  const providers = new Set(records.map(({ source }) => source.key)).size;

  return (
    <section aria-labelledby="overview-title" className="mb-9 grid gap-3 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col items-start justify-between rounded-xl bg-primary p-5 text-primary-foreground sm:p-7">
        <ClipboardList size={23} aria-hidden="true" />
        <div className="mt-5">
          <h2 id="overview-title" className="font-serif text-4xl leading-none sm:text-5xl">Ready for your next visit?</h2>
          <p className="mt-3 max-w-sm text-sm leading-6 text-white/90">Pick the records you want to discuss or start a brief with a note in your own words.</p>
        </div>
        <a href="#visit-briefs" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-primary focus-visible:outline-white">
          Go to visit briefs <ArrowDownRight size={17} aria-hidden="true" />
        </a>
      </div>
      <div className="min-w-0 rounded-xl border bg-card p-5 sm:p-7">
        <h2 className="text-sm font-semibold">Timeline at a glance</h2>
        {timeline.isPending && <p role="status" className="mt-5 text-sm text-muted-foreground">Loading your timeline…</p>}
        {timeline.isError && <p role="status" className="mt-5 text-sm text-muted-foreground">Timeline overview unavailable. Try again in the timeline below.</p>}
        {timeline.isSuccess && (latest ? <>
          <dl className="mt-3 grid grid-cols-2 gap-3 border-b pb-4">
            <div className="flex flex-col-reverse"><dt className="text-sm text-muted-foreground">Records</dt><dd className="font-serif text-5xl leading-none">{countLabel}</dd></div>
            <div className="flex flex-col-reverse"><dt className="text-sm text-muted-foreground">Providers</dt><dd className="font-serif text-5xl leading-none">{providers}{timeline.data.nextCursor && "+"}</dd></div>
          </dl>
          <div className="mt-4 flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
              {latest.kind === "lab" ? <FlaskConical size={18} aria-hidden="true" /> : <Stethoscope size={18} aria-hidden="true" />}
            </span>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Most recent record · <BriefDate date={latest.occurredOn} /></p>
              <p className="wrap-anywhere font-semibold">{latest.title}</p>
              <p className="wrap-anywhere text-sm text-muted-foreground">{latest.source.name}</p>
            </div>
          </div>
        </> : <p className="mt-5 max-w-xs text-sm leading-6 text-muted-foreground">Import fictional sample records below to see activity from three providers.</p>)}
      </div>
    </section>
  );
}
