"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BriefDate } from "@/components/printable-brief";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { draftFromNote, exampleBriefNote } from "@/lib/briefs/draft-from-note";
import type { loadBriefModel } from "@/lib/briefs/local-model";
import { useTRPC } from "@/lib/trpc/client";

type Suggestion = ReturnType<typeof draftFromNote>;
type Engine = Awaited<ReturnType<typeof loadBriefModel>>;

export function BriefNote({ onApply }: { onApply: (suggestion: Suggestion) => boolean }) {
  const trpc = useTRPC();
  const timeline = useQuery(trpc.records.list.queryOptions({ limit: 100 }));
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState("");
  const [ready, setReady] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion>();
  const engine = useRef<Engine>(null);
  const disposed = useRef(false);

  useEffect(() => {
    disposed.current = false;
    return () => {
      disposed.current = true;
      engine.current?.release();
      engine.current = null;
    };
  }, []);

  const localModel = useMutation({
    mutationFn: async () => {
      if (!("gpu" in navigator)) throw new Error("WebGPU unavailable");
      const { loadBriefModel } = await import("@/lib/briefs/local-model");
      const loaded = await loadBriefModel(setProgress);
      if (disposed.current) {
        loaded.release();
        return;
      }
      engine.current = loaded;
      setReady(true);
    },
    onError: () => setStatus("Local AI is unavailable on this device. Draft from note still works."),
  });

  const polish = useMutation({
    mutationFn: async (original: Suggestion) => {
      if (!engine.current) return original;
      const { polishBriefNote } = await import("@/lib/briefs/local-model");
      const { title, question } = await polishBriefNote(engine.current.engine, original.questions[0] ?? note.trim());
      return { ...original, title, questions: question ? [question, ...original.questions.slice(1)] : original.questions };
    },
    onSuccess: (result) => {
      setSuggestion(result);
      setStatus("Local AI wording is ready to review.");
    },
    onError: () => setStatus("Local AI could not revise this note. Your original suggestion is ready to use."),
  });

  return (
    <Card className="mb-6 border-primary/30 bg-accent p-4 sm:p-6">
      <div className="flex items-center gap-2 text-primary"><Sparkles size={19} aria-hidden="true" /><h2 className="font-serif text-3xl leading-tight">Draft from a note</h2></div>
      <label htmlFor="brief-note" className="mt-2 block text-sm">Tell Relay which records and questions you want to bring.</label>
      {timeline.data?.nextCursor && <p className="mt-1 text-sm text-muted-foreground">Drafting searches your 100 most recent records. You can select older records below.</p>}
      <textarea id="brief-note" rows={3} maxLength={700} value={note} disabled={polish.isPending}
        placeholder="Include my last Cedar Bridge visit and the hemoglobin result…"
        className="mt-3 w-full resize-y rounded-lg border border-input-border bg-card p-3 text-base"
        onChange={(event) => { setNote(event.target.value); setSuggestion(undefined); setStatus(""); }} />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="button" disabled={!note.trim() || timeline.isPending || polish.isPending} onClick={() => {
          const draft = draftFromNote(note.trim(), timeline.data?.items ?? []);
          setSuggestion(draft);
          setStatus(timeline.isError ? "The timeline could not load. You can still draft questions." : "");
        }}>Suggest a draft</Button>
        <Button type="button" variant="ghost" disabled={polish.isPending} onClick={() => {
          setNote(exampleBriefNote); setSuggestion(undefined); setStatus("");
        }}>Use example note</Button>
      </div>
      {suggestion && (
        <div className="mt-4 space-y-2 rounded-lg border bg-card p-4">
          <p className="font-semibold wrap-anywhere">{suggestion.title}</p>
          {suggestion.records.length > 0 ? <ul className="list-disc pl-5 text-sm">{suggestion.records.map((record) => <li key={record.id}>{record.title} · <BriefDate date={record.occurredOn} /></li>)}</ul> :
            <p className="text-sm text-muted-foreground">No records matched. You can select them below.</p>}
          {suggestion.ambiguous.length > 0 && <p className="text-sm">Choose the matching record below for {suggestion.ambiguous.join(", ")}.</p>}
          {suggestion.questions.map((question, index) => <p key={index} className="text-sm wrap-anywhere">{question}</p>)}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => {
              if (onApply(suggestion)) setStatus("Draft updated. Review it and save when ready.");
            }}>Use this draft <ArrowRight size={16} aria-hidden="true" /></Button>
            {ready && <Button type="button" variant="ghost" disabled={polish.isPending} onClick={() => polish.mutate(suggestion)}>{polish.isPending ? "Revising…" : "Revise wording with local AI"}</Button>}
          </div>
        </div>
      )}
      {!ready && <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold">Optional local AI</summary>
        <p className="my-2">Download a model to revise wording on this device (about 290 MB). Your note stays in this browser during generation.</p>
        <Button type="button" variant="outline" disabled={localModel.isPending} onClick={() => localModel.mutate()}>Load local model</Button>
        {localModel.isPending && <p role="status" className="mt-2 wrap-anywhere">{progress || "Starting the model download…"}</p>}
      </details>}
      <p role="status" className="text-sm">{status}</p>
    </Card>
  );
}
