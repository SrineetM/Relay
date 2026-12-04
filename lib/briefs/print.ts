import type { Brief } from "./contracts";

export function canPrintBrief(brief: Pick<Brief, "records" | "questions">) {
  return brief.records.length > 0 || brief.questions.length > 0;
}
