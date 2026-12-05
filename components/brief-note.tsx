"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, Sparkles } from "lucide-react";
import { useState } from "react";
import { BriefDate } from "@/components/printable-brief";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { briefLimits } from "@/lib/briefs/contracts";
import { draftFromNote, exampleBriefNote } from "@/lib/briefs/draft-from-note";
import type { RecordSummary } from "@/lib/records/contracts";
import { useTRPC } from "@/lib/trpc/client";

type Suggestion = ReturnType<typeof draftFromNote>;

export function BriefNote({ selected, onApply, onManual }: {
  selected: RecordSummary[];
  onApply: (suggestion: Suggestion) => boolean;
  onManual: () => void;
}) {
  const trpc = useTRPC();
  const timeline = useQuery(trpc.records.list.queryOptions({ limit: 100 }));
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [suggestion, setSuggestion] = useState<Suggestion>();
  const generate = useMutation({
    mutationFn: async (source: string) => {
      const records = timeline.data?.items ?? [];
      const fallback = draftFromNote(source, records);
      if (fallback.includeAll) return { draft: fallback, status: "" };
      try {
        const response = await fetch("/api/brief-draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note: source }),
        });
        if (!response.ok) throw new Error("Groq unavailable");
        const drafted: { title: string; questions: string[]; recordRequests: string[] } = await response.json();
        const matches = draftFromNote([source, ...drafted.recordRequests].join(". "), records);
        return {
          draft: { ...matches, title: drafted.title, questions: [...new Set([...fallback.questions, ...drafted.questions])].slice(0, briefLimits.questions) },
          status: "Groq draft ready to review.",
        };
      } catch {
        return { draft: fallback, status: "Groq is unavailable. Relay matched what it could from your note." };
      }
    },
    onSuccess: ({ draft, status }) => {
      setSuggestion(draft);
      setStatus(status);
    },
  });
  const allMatches = suggestion?.includeAll
    ? [...new Map([...selected, ...suggestion.records].map((record) => [record.id, record])).values()] : undefined;
  const shownRecords = allMatches?.slice(0, briefLimits.records) ?? suggestion?.records ?? [];

  return (
    <Card className="mb-6 border-primary/30 bg-accent p-4 sm:p-6">
      <div className="flex items-center gap-2 text-primary"><Sparkles size={19} aria-hidden="true" /><h2 className="font-serif text-3xl leading-tight">Draft with AI</h2></div>
      <label htmlFor="brief-note" className="mt-2 block text-sm">Describe the visit, which records to bring, and what you want to ask.</label>
      <p id="brief-note-privacy" className="mt-1 text-sm text-muted-foreground">Use fictional details. Generating a draft sends your note to Groq.</p>
      <textarea id="brief-note" aria-describedby="brief-note-privacy" rows={3} maxLength={700} value={note} disabled={generate.isPending}
        placeholder="I’m going back to Cedar Bridge and want to bring my last visit and hemoglobin result…"
        className="mt-3 w-full resize-y rounded-lg border border-input-border bg-card p-3 text-base"
        onChange={(event) => { setNote(event.target.value); setSuggestion(undefined); setStatus(""); }} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button type="button" disabled={!note.trim() || timeline.isPending || generate.isPending} onClick={() => {
          setSuggestion(undefined); setStatus(""); generate.mutate(note.trim());
        }}>{generate.isPending ? "Drafting…" : "Generate brief"}</Button>
        <Button type="button" variant="ghost" disabled={generate.isPending} onClick={() => {
          setNote(exampleBriefNote); setSuggestion(undefined); setStatus("");
        }}>Use example note</Button>
        <Button type="button" variant="outline" onClick={onManual}>Build manually</Button>
      </div>
      {suggestion && (
        <div className="mt-4 space-y-2 rounded-lg border bg-card p-4">
          <p className="font-semibold wrap-anywhere">{suggestion.title}</p>
          {shownRecords.length > 0 ? <ul className="list-disc pl-5 text-sm">{shownRecords.map((record) => <li key={record.id}>{record.title} · <BriefDate date={record.occurredOn} /></li>)}</ul> :
            <p className="text-sm text-muted-foreground">No records matched. You can select them below.</p>}
          {suggestion.ambiguous.length > 0 && <p className="text-sm">Choose the matching record below for {suggestion.ambiguous.join(", ")}.</p>}
          {allMatches && allMatches.length > briefLimits.records && <p className="text-sm">A brief holds up to {briefLimits.records} records. This keeps your selections and fills any open spots with the newest records. You can swap records below.</p>}
          {suggestion.questions.map((question) => <p key={question} className="text-sm wrap-anywhere">{question}</p>)}
          <Button type="button" variant="outline" onClick={() => {
            if (!onApply({ ...suggestion, records: shownRecords })) setStatus("Open the manual editor to make room for more records or questions.");
          }}>Use this draft <ArrowRight size={16} aria-hidden="true" /></Button>
        </div>
      )}
      <p role="status" className="text-sm">{generate.isPending ? "Drafting your brief…" : status}</p>
    </Card>
  );
}
