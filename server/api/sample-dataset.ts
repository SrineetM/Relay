import { z } from "zod";
import { localDateSchema } from "@/lib/records/contracts";
import { sampleSources } from "@/lib/records/sources";

const entryFields = {
  sourceKey: z.enum(["primary", "specialist", "lab"]),
  sourceRecordKey: z.string().min(1),
  occurredOn: localDateSchema,
  title: z.string().min(1),
};
const fixtureSchema = z.array(z.discriminatedUnion("kind", [
  z.strictObject({ ...entryFields, kind: z.literal("visit"), summary: z.string().min(1) }),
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
    summary: "Reviewed the earlier consultation and documented questions for the next appointment.",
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
    summary: "Discussed the referral and reviewed the dates and locations of earlier laboratory visits.",
  },
  {
    kind: "lab", sourceKey: "lab", sourceRecordKey: "lab-02",
    occurredOn: "2026-10-12", title: "Vitamin B12",
    value: "410", unit: "pg/mL", referenceRange: null,
  },
  {
    kind: "visit", sourceKey: "specialist", sourceRecordKey: "visit-01",
    occurredOn: "2026-09-30", title: "Initial specialty consultation",
    summary: "Documented appointment goals, prior visits and questions to revisit at follow-up.",
  },
  {
    kind: "lab", sourceKey: "lab", sourceRecordKey: "lab-01",
    occurredOn: "2026-09-18", title: "Thyroid-stimulating hormone",
    value: "2.1800", unit: "mIU/L", referenceRange: "0.40–4.00 mIU/L",
  },
  {
    kind: "visit", sourceKey: "primary", sourceRecordKey: "visit-01",
    occurredOn: "2026-09-08", title: "Primary care appointment",
    summary: "Recorded the visit history and provided a referral for a specialty consultation.",
  },
];

export function loadSampleDataset() {
  return fixtureSchema.parse(dataset).map((entry) => ({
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
