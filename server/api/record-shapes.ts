import type { HealthRecord, RecordSummary } from "@/lib/records/contracts";
import { healthRecords } from "@/server/db/schema";
import { sampleVisitSummary } from "./sample-dataset";

export const summarySelection = {
  id: healthRecords.id,
  kind: healthRecords.kind,
  occurredOn: healthRecords.occurredOn,
  title: healthRecords.title,
  source: { key: healthRecords.sourceKey, name: healthRecords.sourceName },
};

export const detailSelection = {
  ...summarySelection,
  sourceRecordKey: healthRecords.sourceRecordKey,
  visitSummary: healthRecords.visitSummary,
  labValue: healthRecords.labValue,
  labUnit: healthRecords.labUnit,
  labReferenceRange: healthRecords.labReferenceRange,
};

export function toHealthRecord(row: RecordSummary & Pick<typeof healthRecords.$inferSelect,
  "sourceRecordKey" | "visitSummary" | "labValue" | "labUnit" | "labReferenceRange">): HealthRecord {
  const { sourceRecordKey, visitSummary, labValue, labUnit, labReferenceRange, ...summary } = row;
  if (summary.kind === "visit" && visitSummary !== null) {
    return { ...summary, kind: "visit", summary: sampleVisitSummary(summary, sourceRecordKey, visitSummary) };
  }
  if (summary.kind === "lab" && labValue !== null && labUnit !== null) {
    return { ...summary, kind: "lab", value: labValue, unit: labUnit, referenceRange: labReferenceRange };
  }
  throw new Error("Record does not match its kind.");
}
