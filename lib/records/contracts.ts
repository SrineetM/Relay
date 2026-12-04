import { z } from "zod";

export const recordKindSchema = z.enum(["visit", "lab"]);
export const datasetKey = "specialist-prep-v1";
export const datasetKeySchema = z.literal(datasetKey);
export const recordIdSchema = z.uuid();
export const localDateSchema = z.iso.date().refine((date) => !date.startsWith("0000-"));

export const runSampleInput = z.strictObject({ datasetKey: datasetKeySchema });
export const recordDetailInput = z.strictObject({ id: recordIdSchema });
export const recordsListInput = z.strictObject({
  kind: recordKindSchema.optional(),
  sourceKey: z.string().optional(),
  from: localDateSchema.optional(),
  to: localDateSchema.optional(),
  cursor: z.string().min(1).max(512).optional(),
  limit: z.number().int().min(1).max(100).default(25),
}).refine(({ from, to }) => !from || !to || from <= to, {
  message: "The start date must be on or before the end date.",
  path: ["to"],
});

export const sampleImportSchema = z.strictObject({
  id: z.uuid(),
  datasetKey: datasetKeySchema,
  recordCount: z.number().int().positive(),
  importedAt: z.iso.datetime(),
});

const summaryFields = {
  id: recordIdSchema,
  occurredOn: localDateSchema,
  title: z.string(),
  source: z.strictObject({ key: z.string(), name: z.string() }),
};

export const recordSummarySchema = z.strictObject({
  ...summaryFields,
  kind: recordKindSchema,
});

export const healthRecordSchema = z.discriminatedUnion("kind", [
  z.strictObject({ ...summaryFields, kind: z.literal("visit"), summary: z.string() }),
  z.strictObject({
    ...summaryFields,
    kind: z.literal("lab"),
    value: z.string(),
    unit: z.string(),
    referenceRange: z.string().nullable(),
  }),
]);

export const recordsPageSchema = z.strictObject({
  items: z.array(recordSummarySchema),
  nextCursor: z.string().nullable(),
});

export type RecordFilters = Pick<z.input<typeof recordsListInput>, "kind" | "sourceKey" | "from" | "to">;
export type RecordSummary = z.infer<typeof recordSummarySchema>;
export type HealthRecord = z.infer<typeof healthRecordSchema>;
