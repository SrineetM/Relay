"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Download, FlaskConical, ListFilter, Stethoscope } from "lucide-react";
import { Feedback } from "@/components/ui/feedback";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { datasetKey, recordKindSchema, type RecordFilters, type RecordSummary } from "@/lib/records/contracts";
import { sampleSources } from "@/lib/records/sources";
import { timelineQueryOptions } from "@/lib/records/timeline-query";
import { requestError, useTRPC, useTRPCClient } from "@/lib/trpc/client";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

const selectClass = "min-h-10 w-full rounded-lg border border-input-border bg-card px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function RecordDetail({ id }: { id: string }) {
  const trpc = useTRPC();
  const detail = useQuery(trpc.records.get.queryOptions({ id }));

  if (detail.isPending) return <Feedback tone="loading">Loading record&hellip;</Feedback>;
  if (detail.isError) {
    return (
      <div className="space-y-2">
        <Feedback tone="error">{requestError(detail.error, "Could not load this record.")}</Feedback>
        <Button variant="outline" onClick={() => void detail.refetch()}>Retry</Button>
      </div>
    );
  }

  const { record } = detail.data;
  if (record.kind === "visit") return <p>{record.summary}</p>;

  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1 rounded-lg bg-card p-3">
        <dt className="font-medium text-foreground">Result</dt>
        <dd className="font-semibold tabular-nums text-primary">{record.value} {record.unit}</dd>
      </div>
      <div className="space-y-1 rounded-lg bg-card p-3">
        <dt className="font-medium text-foreground">Reference range</dt>
        <dd>{record.referenceRange ?? "Not supplied"}</dd>
      </div>
    </dl>
  );
}

function TimelineRecord({ record }: { record: RecordSummary }) {
  const [open, setOpen] = useState(false);
  const isVisit = record.kind === "visit";
  const Icon = isVisit ? Stethoscope : FlaskConical;
  return (
    <li className="px-3 py-4 sm:px-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground" aria-hidden="true">
          <Icon size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-primary">{isVisit ? "Visit" : "Lab result"}</p>
          <h4 className="mt-0.5 wrap-anywhere text-[1.0625rem] font-semibold tracking-tight">{record.title}</h4>
          <p className="mt-0.5 text-sm text-muted-foreground">{record.source.name}</p>
        </div>
        <Button
          variant="ghost"
          className="col-start-2 w-fit sm:col-start-3"
          aria-expanded={open}
          aria-controls={`record-${record.id}`}
          aria-label={`${open ? "Hide" : "View"} details for ${record.title}`}
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide details" : "View details"}
          <ChevronDown size={16} className={open ? "rotate-180" : undefined} aria-hidden="true" />
        </Button>
      </div>
      <div id={`record-${record.id}`} hidden={!open} className="mt-3 rounded-md bg-background p-3 text-sm leading-6 text-muted-foreground sm:ml-12">
        {open && <RecordDetail id={record.id} />}
      </div>
    </li>
  );
}

export function HealthTimeline() {
  const trpc = useTRPC();
  const client = useTRPCClient();
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<RecordFilters>({});
  const hasFilters = Boolean(filters.kind || filters.sourceKey || filters.from || filters.to);
  const invalidRange = Boolean(filters.from && filters.to && filters.from > filters.to);
  const timeline = useInfiniteQuery({
    ...timelineQueryOptions(trpc, client, filters),
    enabled: !invalidRange,
  });
  const importSample = useMutation(trpc.imports.runSample.mutationOptions({
    onSuccess: () => queryClient.resetQueries(trpc.records.list.pathFilter()),
  }));
  const records = timeline.data?.pages.flatMap((page) => page.items) ?? [];
  const recordsByDate = new Map<string, RecordSummary[]>();
  for (const record of records) {
    const group = recordsByDate.get(record.occurredOn);
    if (group) group.push(record);
    else recordsByDate.set(record.occurredOn, [record]);
  }
  const showEmptyImport = timeline.isSuccess && records.length === 0 && !hasFilters && !invalidRange;

  return (
    <section aria-labelledby="timeline-title" className="min-w-0 space-y-5">
      <div>
        <h2 id="timeline-title" className="font-serif text-3xl leading-none tracking-tight sm:text-4xl">Health timeline</h2>
        <p className="mt-2 text-sm text-muted-foreground">Visits and lab results, newest first.</p>
      </div>
      {importSample.isSuccess && (
        <Feedback tone="success">Sample import ready. {importSample.data.import.recordCount} records are available in your timeline.</Feedback>
      )}
      {importSample.isError && (
        <Feedback tone="error">{requestError(importSample.error, "Could not import sample records. Try again.")}</Feedback>
      )}

      {!showEmptyImport && <Card className="p-4 shadow-none sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold"><ListFilter size={16} className="text-primary" aria-hidden="true" /> Filters</p>
          {hasFilters && <Button variant="ghost" onClick={() => setFilters({})}>Clear filters</Button>}
        </div>
        <fieldset className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <legend className="sr-only">Filter the health timeline</legend>
          <label className="grid min-w-0 gap-1 text-sm font-medium">
            Record type
            <select className={selectClass} value={filters.kind ?? ""} onChange={(event) => {
              const kind = recordKindSchema.safeParse(event.target.value);
              setFilters({ ...filters, kind: kind.data });
            }}>
              <option value="">All types</option>
              <option value="visit">Visits</option>
              <option value="lab">Lab results</option>
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-medium">
            Provider
            <select className={selectClass} value={filters.sourceKey ?? ""} onChange={(event) =>
              setFilters({ ...filters, sourceKey: event.target.value || undefined })}>
              <option value="">All providers</option>
              {Object.entries(sampleSources).map(([key, name]) =>
                <option key={key} value={key}>{name}</option>,
              )}
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-medium">
            From
            <Input type="date" value={filters.from ?? ""} onChange={(event) =>
              setFilters({ ...filters, from: event.target.value || undefined })} />
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-medium">
            To
            <Input type="date" value={filters.to ?? ""} onChange={(event) =>
              setFilters({ ...filters, to: event.target.value || undefined })} />
          </label>
        </fieldset>
      </Card>}

      {invalidRange ? (
        <Feedback tone="error">Enter a start date on or before the end date.</Feedback>
      ) : (
        <>
          {timeline.isPending && <Feedback tone="loading">Loading timeline&hellip;</Feedback>}
          {timeline.isError && (
            <div className="space-y-2">
              <Feedback tone="error">{requestError(timeline.error, "Could not load the timeline.")}</Feedback>
              <Button variant="outline" onClick={() => void (
                timeline.isFetchNextPageError ? timeline.fetchNextPage() : timeline.refetch()
              )}>Retry</Button>
            </div>
          )}
          {showEmptyImport && (
            <Card className="border-primary/20 bg-card p-5 shadow-none sm:p-7">
              <span className="grid size-10 place-items-center rounded-full bg-accent text-accent-foreground"><Download size={18} aria-hidden="true" /></span>
              <h3 className="mt-4 font-serif text-2xl leading-tight">Start with sample records</h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">Import fictional visits and lab results from three providers to explore your timeline.</p>
              <Button className="mt-5" disabled={importSample.isPending} onClick={() => importSample.mutate({ datasetKey })}>
                <Download size={17} aria-hidden="true" /> {importSample.isPending ? "Importing…" : "Import sample records"}
              </Button>
            </Card>
          )}
          {timeline.isSuccess && records.length === 0 && hasFilters && (
            <Card className="border-dashed bg-background p-5 shadow-none">
              <h3 className="font-serif text-xl">No matching records</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">Try a broader date range or clear the filters.</p>
            </Card>
          )}
          {records.length > 0 && (
            <div className="space-y-5">
              {Array.from(recordsByDate, ([date, entries]) => (
                <section key={date} aria-labelledby={`timeline-date-${date}`}>
                  <h3 id={`timeline-date-${date}`} className="mb-2 text-sm font-semibold text-muted-foreground">
                    <time dateTime={date}>{dateFormat.format(new Date(`${date}T00:00:00Z`))}</time>
                  </h3>
                  <ul className="divide-y rounded-lg border bg-card">
                    {entries.map((record) => <TimelineRecord key={record.id} record={record} />)}
                  </ul>
                </section>
              ))}
            </div>
          )}
          {timeline.hasNextPage && !timeline.isFetchNextPageError && (
            <Button
              variant="outline"
              disabled={timeline.isFetchingNextPage}
              onClick={() => void timeline.fetchNextPage()}
            >
              {timeline.isFetchingNextPage ? "Loading more…" : "Load more"}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
