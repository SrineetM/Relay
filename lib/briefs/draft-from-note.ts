import type { RecordSummary } from "../records/contracts.ts";

export const exampleBriefNote = "Include my last Cedar Bridge visit and the hemoglobin result. Which results should we review at my next visit?";

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const includes = (text: string, phrase: string) => !!phrase && (" " + text + " ").includes(" " + phrase + " ");

const allRecordsRequest = /(?:^|[.!?]\s+)(?:please\s+)?(?:keep|include|add|use)\s+(?:everything|all(?:\s+(?:my|the))?(?:\s+(?:timeline\s+)?records)?)(?=[.!?,]|\s+(?:in|from|and)\b|$)/i;

export function draftFromNote(note: string, timeline: RecordSummary[]) {
  const questions = Array.from(note.matchAll(/(?:^|(?<=[.!?]))\s*([^.!?]+\?)/g), ([full]) => full.trim());
  const instructions = questions.reduce((remaining, question) => remaining.replace(question, ""), note);
  const indirect = instructions.match(/(?:^|(?<=[.!?]))\s*(?:i (?:want|would like) to ask about|ask about)\s+([^.!?]+)/i);
  if (indirect) questions.push(`Can we discuss ${indirect[1].trim()}?`);
  const text = normalize(indirect ? instructions.replace(indirect[0], "") : instructions);
  const includeAll = allRecordsRequest.test(instructions.trim());
  const named = timeline.filter((record) => includes(text, normalize(record.title)));
  const matched = new Set<string>();
  const ambiguous = new Set<string>();

  for (const record of named) {
    const sameTitle = named.filter((item) => normalize(item.title) === normalize(record.title));
    const dated = sameTitle.filter((item) => includes(text, normalize(item.occurredOn)));
    if (sameTitle.length === 1 || (dated.length === 1 && dated[0].id === record.id)) matched.add(record.id);
    else if (dated.length !== 1) ambiguous.add(record.title);
  }

  for (const record of timeline) {
    if (record.kind !== "visit" || named.some((item) => item.source.key === record.source.key)) continue;
    const provider = normalize(record.source.name);
    if (!includes(text, provider) && !includes(text, provider.split(" ").slice(0, 2).join(" "))) continue;
    if (/\b(?:last|latest|most recent)\b/.test(text)) {
      const candidates = timeline.filter((item) => item.kind === "visit" && item.source.key === record.source.key);
      const latest = candidates.reduce((a, b) => a.occurredOn >= b.occurredOn ? a : b);
      if (candidates.filter((item) => item.occurredOn === latest.occurredOn).length === 1) matched.add(latest.id);
      else ambiguous.add(record.source.name);
    } else {
      ambiguous.add(record.source.name);
    }
  }

  const records = includeAll ? [...timeline].sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))
    : timeline.filter((record) => matched.has(record.id));
  return {
    records,
    title: records.find((record) => record.kind === "visit" && record.title.length <= 80)?.title ?? "Specialist visit prep",
    questions: [...new Set(questions.filter((question) => question.length <= 140))].slice(0, 5),
    ambiguous: includeAll ? [] : [...ambiguous],
    includeAll,
  };
}
