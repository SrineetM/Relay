"use client";

import { useInfiniteQuery, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { BriefDate, PrintableBrief } from "@/components/printable-brief";
import { BriefNote } from "@/components/brief-note";
import { ArrowDown, ArrowLeft, ArrowUp, ClipboardList, Plus, Printer, Save, Trash2 } from "lucide-react";
import { Feedback } from "@/components/ui/feedback";
import { TRPCClientError } from "@trpc/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { briefContentSchema, briefLimits, type Brief } from "@/lib/briefs/contracts";
import { canPrintBrief } from "@/lib/briefs/print";
import type { RecordSummary } from "@/lib/records/contracts";
import { timelineQueryOptions } from "@/lib/records/timeline-query";
import { requestError, useTRPC, useTRPCClient } from "@/lib/trpc/client";

function draftFrom(brief: Brief): {
  title: string; appointmentOn: string; clinicianName: string; records: RecordSummary[]; questions: string[];
} {
  return {
    title: brief.title, appointmentOn: brief.appointmentOn ?? "",
    clinicianName: brief.clinicianName ?? "", records: brief.records,
    questions: brief.questions,
  };
}

function comparableDraft(draft: ReturnType<typeof draftFrom>) {
  return JSON.stringify({ ...draft, records: draft.records.map(({ id }) => id) });
}

function move<T>(items: T[], index: number, offset: -1 | 1) {
  const next = items.slice();
  [next[index], next[index + offset]] = [next[index + offset], next[index]];
  return next;
}

function OrderControls({ index, length, label, onMove, onRemove }: {
  index: number; length: number; label: string;
  onMove: (offset: -1 | 1) => void; onRemove: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" disabled={index === 0} aria-label={"Move " + label + " up"} onClick={() => onMove(-1)} className="px-2.5"><ArrowUp size={14} aria-hidden="true" /> Up</Button>
      <Button type="button" variant="outline" disabled={index === length - 1} aria-label={"Move " + label + " down"} onClick={() => onMove(1)} className="px-2.5"><ArrowDown size={14} aria-hidden="true" /> Down</Button>
      <Button type="button" variant="outline" aria-label={"Remove " + label} onClick={onRemove}>Remove</Button>
    </div>
  );
}

function RecordPicker({ selected, onChange, canAddQuestion, onAddQuestion }: {
  selected: RecordSummary[];
  onChange: (records: RecordSummary[]) => void;
  canAddQuestion: boolean;
  onAddQuestion: (title: string) => void;
}) {
  const trpc = useTRPC();
  const client = useTRPCClient();
  const timeline = useInfiniteQuery(timelineQueryOptions(trpc, client, {}));
  const available = timeline.data?.pages.flatMap(({ items }) => items) ?? [];
  return (
    <Card className="min-w-0 space-y-4 p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-xl font-semibold"><ClipboardList size={20} className="text-primary" aria-hidden="true" /> Selected records</h2>
      <p className="text-sm text-muted-foreground" aria-live="polite">{selected.length} of {briefLimits.records} records selected</p>
      {!!selected.length && (
        <ol className="space-y-2">
          {selected.map((record, index) => (
            <li key={record.id} className="space-y-2 rounded-lg border bg-background p-3">
              <p className="wrap-anywhere font-medium">{record.title}</p>
              <OrderControls index={index} length={selected.length} label={record.title}
                onMove={(offset) => onChange(move(selected, index, offset))}
                onRemove={() => onChange(selected.filter(({ id }) => record.id !== id))} />
              <Button type="button" variant="ghost" disabled={!canAddQuestion} onClick={() => onAddQuestion(record.title)}>
                <Plus size={14} aria-hidden="true" /> Ask about this record
              </Button>
            </li>
          ))}
        </ol>
      )}
      <h3 className="border-t pt-4 font-semibold">Add from your health timeline</h3>
      {timeline.isPending && <Feedback tone="loading">Loading records&hellip;</Feedback>}
      {timeline.isError && (
        <div className="space-y-2">
          <Feedback tone="error">{requestError(timeline.error, "Could not load records.")}</Feedback>
          <Button type="button" variant="outline" onClick={() => void (timeline.isFetchNextPageError ? timeline.fetchNextPage() : timeline.refetch())}>Retry</Button>
        </div>
      )}
      {timeline.isSuccess && !available.length && (
        <p className="text-sm text-muted-foreground">Your timeline is empty. Import sample records from the workspace to select them here.</p>
      )}
      {!!available.length && (
        <ul className="space-y-1">
          {available.map((record) => {
            const checked = selected.some(({ id }) => id === record.id);
            return (
              <li key={record.id}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-background has-checked:border-primary/45 has-checked:bg-muted/45">
                  <input type="checkbox" className="mt-1 size-4 shrink-0 accent-primary"
                    checked={checked} disabled={!checked && selected.length >= briefLimits.records}
                    onChange={(event) => onChange(event.target.checked
                      ? [...selected, record] : selected.filter(({ id }) => record.id !== id))} />
                  <span>
                    <span className="block wrap-anywhere font-medium">{record.title}</span>
                    <span className="block text-sm text-muted-foreground">{record.kind === "lab" ? "Lab result" : "Visit"} &middot; <BriefDate date={record.occurredOn} /></span>
                    <span className="block text-sm text-muted-foreground">{record.source.name}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {timeline.hasNextPage && !timeline.isFetchNextPageError && (
        <Button type="button" variant="outline" disabled={timeline.isFetchingNextPage} onClick={() => void timeline.fetchNextPage()}>
          {timeline.isFetchingNextPage ? "Loading…" : "Load more records"}
        </Button>
      )}
    </Card>
  );
}

function EditorForm({ initial }: { initial: Brief }) {
  const trpc = useTRPC();
  const client = useTRPCClient();
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(() => draftFrom(initial));
  const [step, setStep] = useState<"draft" | "edit">(initial.revision === 1 ? "draft" : "edit");
  const heading = useRef<HTMLHeadingElement>(null);
  const [validation, setValidation] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState(false);
  const router = useRouter();

  const dirty = comparableDraft(draft) !== comparableDraft(draftFrom(saved));
  const details = useQueries({ queries: draft.records.map(({ id }) =>
    trpc.records.get.queryOptions({ id }, {
      initialData: () => {
        const record = saved.records.find((item) => item.id === id);
        return record ? { record } : undefined;
      },
    })
  ) });
  const previewRecords = draft.records.map((record, index) => details[index].data?.record ?? record);

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = useMutation(trpc.briefs.update.mutationOptions({
    onSuccess: ({ brief }) => {
      setSaved(brief);
      setDraft(draftFrom(brief));
      setNotice("Brief saved.");
      queryClient.setQueryData(trpc.briefs.get.queryKey({ id: brief.id }), { brief });
      void queryClient.resetQueries(trpc.briefs.list.pathFilter());
    },
    onError: (error) => {
      if (error instanceof TRPCClientError && error.data?.code === "CONFLICT") setConflict(true);
    },
  }));
  const remove = useMutation(trpc.briefs.delete.mutationOptions({
    onSuccess: () => router.replace("/workspace"),
    onError: (error) => {
      if (error instanceof TRPCClientError && error.data?.code === "CONFLICT") setConflict(true);
    },
  }));
  const reload = useMutation({
    mutationFn: () => client.briefs.get.query({ id: initial.id }),
    onSuccess: ({ brief }) => {
      setSaved(brief);
      setDraft(draftFrom(brief));
      setValidation([]);
      setConflict(false);
      save.reset();
      remove.reset();
      setNotice("Latest saved brief loaded.");
    },
  });
  const busy = save.isPending || remove.isPending || reload.isPending;

  function backToWorkspace() {
    if (dirty && !window.confirm("Leave this brief and discard your unsaved changes?")) return;
    router.push("/workspace");
  }

  function submit() {
    setNotice("");
    const parsed = briefContentSchema.safeParse({
      title: draft.title,
      appointmentOn: draft.appointmentOn || null,
      clinicianName: draft.clinicianName.trim() || null,
      recordIds: draft.records.map(({ id }) => id),
      questions: draft.questions,
    });
    if (!parsed.success) {
      setValidation(parsed.error.issues.map(({ message }) => message));
      return;
    }
    setValidation([]);
    remove.reset();
    save.mutate({ id: saved.id, expectedRevision: saved.revision, content: parsed.data });
  }

  function openStep(next: "draft" | "edit") {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  return (
    <>
      <Button type="button" variant="ghost" onClick={backToWorkspace} disabled={busy}><ArrowLeft size={17} aria-hidden="true" /> Back to workspace</Button>
      <div className="mb-7 mt-4 border-b pb-6">
        <h1 ref={heading} tabIndex={-1} className="font-serif text-4xl tracking-tight sm:text-5xl">{step === "draft" ? "Start your visit brief" : "Review your visit brief"}</h1>
        {step === "edit" && <div className="mt-2 flex flex-wrap items-center gap-3">
          <Button type="button" variant="ghost" disabled={busy || conflict} onClick={() => openStep("draft")}>Draft with AI</Button>
          <a className="text-sm font-semibold text-primary underline underline-offset-4 lg:hidden" href="#live-preview">Jump to live preview</a>
        </div>}
      </div>
      {conflict && (
        <Card className="mb-4 space-y-3 border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <p role="alert">This brief changed in another session. Your edits are still here. Load the latest saved brief before trying again.</p>
          <Button type="button" variant="outline" disabled={busy} onClick={() => {
            if (!dirty || window.confirm("Replace your unsaved edits with the latest saved brief?")) reload.mutate();
          }}>{reload.isPending ? "Loading…" : "Load latest saved brief"}</Button>
          {reload.isError && <Feedback tone="error">{requestError(reload.error, "Could not load the latest brief.")}</Feedback>}
        </Card>
      )}
      {step === "draft" ? <fieldset disabled={busy || conflict} className="mx-auto max-w-3xl min-w-0">
        <BriefNote selected={draft.records} onManual={() => openStep("edit")} onApply={(suggestion) => {
          const records = new Map(draft.records.map((record) => [record.id, record]));
          for (const record of suggestion.records) records.set(record.id, record);
          const questions = [...new Set([...draft.questions, ...suggestion.questions])];
          if (records.size > briefLimits.records || questions.length > briefLimits.questions) {
            return false;
          }
          setValidation([]);
          setDraft({
            ...draft,
            title: draft.title === "Specialist visit" && saved.revision === 1
              ? suggestion.title : draft.title,
            records: [...records.values()],
            questions,
          });
          openStep("edit");
          return true;
        }} />
      </fieldset> : <form className="space-y-5" onSubmit={(event) => {
        event.preventDefault();
        if (!busy && !conflict) submit();
      }}>
        <div className="grid min-w-0 items-start gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <fieldset disabled={busy} className="min-w-0 space-y-5">
            <Card className="space-y-4 p-4 sm:p-5">
              <h2 className="text-xl font-semibold">Appointment details</h2>
              <label className="grid gap-2 text-sm font-medium">Brief title
                <Input value={draft.title} maxLength={briefLimits.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
              </label>
              <label className="grid gap-2 text-sm font-medium">Appointment date (optional)
                <Input type="date" value={draft.appointmentOn} onChange={(event) => setDraft({ ...draft, appointmentOn: event.target.value })} />
              </label>
              <label className="grid gap-2 text-sm font-medium">Clinician name (optional)
                <Input value={draft.clinicianName} maxLength={briefLimits.clinicianName} onChange={(event) => setDraft({ ...draft, clinicianName: event.target.value })} />
              </label>
            </Card>
            <Card className="space-y-4 p-4 sm:p-5">
              <h2 className="text-xl font-semibold">Questions for your specialist</h2>
              <p className="text-sm text-muted-foreground" aria-live="polite">{draft.questions.length} of {briefLimits.questions} questions &middot; Up to {briefLimits.questionText} characters each</p>
              {draft.questions.map((question, index) => (
                <div key={index} className="space-y-2 rounded-lg border bg-background p-3">
                  <label className="grid gap-2 text-sm font-medium">Question {index + 1}
                    <textarea className="min-h-19 rounded-lg border border-input-border bg-card p-3 text-base font-normal focus-visible:outline-primary" placeholder="What should I ask at my follow-up?" value={question} maxLength={briefLimits.questionText} onChange={(event) =>
                      setDraft({ ...draft, questions: draft.questions.map((value, position) => position === index ? event.target.value : value) })} />
                  </label>
                  <OrderControls index={index} length={draft.questions.length} label={"question " + (index + 1)}
                    onMove={(offset) => setDraft({ ...draft, questions: move(draft.questions, index, offset) })}
                    onRemove={() => setDraft({ ...draft, questions: draft.questions.filter((_, position) => position !== index) })} />
                </div>
              ))}
              <Button type="button" variant="outline" disabled={draft.questions.length >= briefLimits.questions} onClick={() =>
                setDraft({ ...draft, questions: [...draft.questions, ""] })}><Plus size={17} aria-hidden="true" /> Add question</Button>
            </Card>
          <RecordPicker selected={draft.records} onChange={(records) => setDraft({ ...draft, records })}
            canAddQuestion={draft.questions.length < briefLimits.questions} onAddQuestion={(title) => {
              const question = `What should we review about ${title}?`;
              const text = question.length <= briefLimits.questionText ? question : "What should we review about this record?";
              if (!draft.questions.includes(text)) setDraft({ ...draft, questions: [...draft.questions, text] });
            }} />
          </fieldset>
          <aside id="live-preview" tabIndex={-1} className="min-w-0 lg:sticky lg:top-3">
            <div className="mb-3 flex items-center justify-between border-b pb-2">
              <h2 className="text-sm font-semibold">Live preview</h2>
              <span className="text-xs text-muted-foreground">{dirty ? "Unsaved draft" : "Saved version"}</span>
            </div>
            <PrintableBrief draft brief={{ ...draft, records: previewRecords }} />
            {details.some((detail) => detail.isError) && <p role="status" className="mt-2 text-sm">Some record details could not load. The print view uses the complete saved records.</p>}
          </aside>
        </div>
        <div className="relay-editor-actions sticky bottom-2 z-10 space-y-2 rounded-xl border bg-card p-3 shadow-sm sm:bottom-4 sm:p-4">
          {!!validation.length && <Feedback tone="error"><ul className="max-h-20 list-disc overflow-auto pl-4">
            {[...new Set(validation)].map((issue) => <li key={issue}>{issue}</li>)}
          </ul></Feedback>}
          {!conflict && (save.isError || remove.isError) && <Feedback tone="error">
            {save.isError ? requestError(save.error, "Could not save the brief.") : requestError(remove.error, "Could not delete the brief.")}
          </Feedback>}
          {dirty ? <p role="status" className="text-sm font-medium text-amber-900">Unsaved changes</p>
            : notice && <Feedback tone="success">{notice}</Feedback>}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={busy || conflict || !dirty}><Save size={16} aria-hidden="true" /> {save.isPending ? "Saving…" : "Save brief"}</Button>
            {canPrintBrief(saved) && !dirty && (
              <Link className={buttonVariants("outline")} href={"/briefs/" + saved.id + "/print"}
                target="_blank" rel="noopener" prefetch={false}><Printer size={16} aria-hidden="true" /> Open print view</Link>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {dirty ? "Save your changes to print this version." : canPrintBrief(saved) ? "The print view opens in a new tab."
              : "Save at least one selected record or question to enable printing."}
          </p>
        </div>
        <details className="w-fit text-sm">
          <summary className="min-h-11 cursor-pointer py-3 text-muted-foreground">More actions</summary>
          <Button type="button" variant="danger" disabled={busy || conflict} onClick={() => {
              if (window.confirm(dirty ? "Delete this saved brief and discard your unsaved edits?" : "Delete this brief?")) {
                save.reset();
                remove.mutate({ id: saved.id, expectedRevision: saved.revision });
              }
            }}><Trash2 size={16} aria-hidden="true" /> {remove.isPending ? "Deleting…" : "Delete brief"}</Button>
        </details>
      </form>}
    </>
  );
}

export function BriefEditor({ id }: { id: string }) {
  const router = useRouter();
  const trpc = useTRPC();
  const query = useQuery(trpc.briefs.get.queryOptions({ id }, { refetchOnWindowFocus: false }));
  if (query.data) return <EditorForm key={id} initial={query.data.brief} />;
  if (query.isPending) return <Feedback tone="loading">Loading visit brief&hellip;</Feedback>;
  return (
    <Card className="space-y-4">
      <Feedback tone="error">{requestError(query.error, "Could not load this brief.")}</Feedback>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => router.push("/workspace")}>Back to workspace</Button>
        <Button variant="outline" onClick={() => void query.refetch()}>Retry</Button>
      </div>
    </Card>
  );
}
