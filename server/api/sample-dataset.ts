import { z } from "zod";
import { localDateSchema, type RecordSummary } from "@/lib/records/contracts";
import { sampleSources } from "@/lib/records/sources";

const entryFields = {
  sourceKey: z.enum(["primary", "specialist", "lab"]),
  sourceRecordKey: z.string().min(1),
  occurredOn: localDateSchema,
  title: z.string().min(1),
};
const fixtureSchema = z.array(z.discriminatedUnion("kind", [
  z.strictObject({ ...entryFields, kind: z.literal("visit"), summary: z.string().min(1), previousSummary: z.string().min(1) }),
  z.strictObject({
    ...entryFields,
    kind: z.literal("lab"),
    value: z.string().regex(/^-?\d{1,8}(\.\d{1,4})?$/),
    unit: z.string().min(1),
    referenceRange: z.string().min(1).nullable(),
  }),
])).nonempty().refine((entries) =>
  new Set(entries.map((entry) => `${entry.sourceKey}:${entry.sourceRecordKey}`)).size === entries.length,
);

// Every organization, encounter and result in this fixture is fictional.
const dataset = [
  {
    kind: "visit", sourceKey: "specialist", sourceRecordKey: "visit-02",
    occurredOn: "2026-11-18", title: "Specialty follow-up",
    previousSummary: "Reviewed the earlier consultation and documented questions for the next appointment.",
    summary: "Reviewed the November bloodwork and the symptom log. The patient wanted to ask how to track the effect of fatigue on work and which records to bring to the next appointment.",
  },
  {
    kind: "lab", sourceKey: "lab", sourceRecordKey: "lab-04",
    occurredOn: "2026-11-18", title: "Hemoglobin",
    value: "13.2400", unit: "g/dL", referenceRange: "12.0–16.0 g/dL",
  },
  {
    kind: "lab", sourceKey: "lab", sourceRecordKey: "lab-03",
    occurredOn: "2026-11-03", title: "Ferritin",
    value: "42.8", unit: "ng/mL", referenceRange: "15–150 ng/mL",
  },
  {
    kind: "visit", sourceKey: "primary", sourceRecordKey: "visit-02",
    occurredOn: "2026-10-25", title: "Primary care follow-up",
    previousSummary: "Discussed the referral and reviewed the dates and locations of earlier laboratory visits.",
    summary: "Fatigue was still interrupting the patient's afternoon routine. The visit note lists the September thyroid result and October B12 result as records to share with the specialty clinic.",
  },
  {
    kind: "lab", sourceKey: "lab", sourceRecordKey: "lab-02",
    occurredOn: "2026-10-12", title: "Vitamin B12",
    value: "410", unit: "pg/mL", referenceRange: null,
  },
  {
    kind: "visit", sourceKey: "specialist", sourceRecordKey: "visit-01",
    occurredOn: "2026-09-30", title: "Initial specialty consultation",
    previousSummary: "Documented appointment goals, prior visits and questions to revisit at follow-up.",
    summary: "Reviewed the primary care referral and when fatigue first affected day-to-day activities. The patient planned to bring a short symptom log and copies of lab reports to the follow-up.",
  },
  {
    kind: "lab", sourceKey: "lab", sourceRecordKey: "lab-01",
    occurredOn: "2026-09-18", title: "Thyroid-stimulating hormone",
    value: "2.1800", unit: "mIU/L", referenceRange: "0.40–4.00 mIU/L",
  },
  {
    kind: "visit", sourceKey: "primary", sourceRecordKey: "visit-01",
    occurredOn: "2026-09-08", title: "Primary care appointment",
    previousSummary: "Recorded the visit history and provided a referral for a specialty consultation.",
    summary: "The patient reported feeling unusually tired for several weeks, especially after lunch. The clinician documented when symptoms started and placed a referral for a specialty consultation.",
  },
];

const sampleEntries = fixtureSchema.parse(dataset);

// Refresh the original fictional summaries in API results without changing record IDs.
export function sampleVisitSummary(record: RecordSummary, sourceRecordKey: string, storedSummary: string) {
  const entry = sampleEntries.find((entry) => entry.kind === "visit"
    && entry.sourceKey === record.source.key
    && sampleSources[entry.sourceKey] === record.source.name
    && entry.sourceRecordKey === sourceRecordKey
    && entry.occurredOn === record.occurredOn
    && entry.previousSummary === storedSummary);

  return entry?.kind === "visit" ? entry.summary : storedSummary;
}

export function loadSampleDataset() {
  return sampleEntries.map((entry) => ({
    sourceKey: entry.sourceKey,
    sourceName: sampleSources[entry.sourceKey],
    sourceRecordKey: entry.sourceRecordKey,
    occurredOn: entry.occurredOn,
    title: entry.title,
    kind: entry.kind,
    visitSummary: entry.kind === "visit" ? entry.summary : null,
    labValue: entry.kind === "lab" ? entry.value : null,
    labUnit: entry.kind === "lab" ? entry.unit : null,
    labReferenceRange: entry.kind === "lab" ? entry.referenceRange : null,
  }));
}
