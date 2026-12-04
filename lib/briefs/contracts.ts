import { z } from "zod";
import { healthRecordSchema, localDateSchema, recordIdSchema } from "@/lib/records/contracts";

export const briefLimits = { title: 80, clinicianName: 80, records: 6, questions: 5, questionText: 140 };
const revision = z.number().int().min(1).max(2147483647);
export const briefContentSchema = z.strictObject({
  title: z.string().trim().min(1, "Enter a brief title.").max(briefLimits.title),
  appointmentOn: localDateSchema.nullable(),
  clinicianName: z.string().trim().min(1).max(briefLimits.clinicianName).nullable(),
  recordIds: z.array(recordIdSchema).max(briefLimits.records)
    .refine((ids) => new Set(ids).size === ids.length, "Select each record only once."),
  questions: z.array(z.string().trim().min(1, "Remove or fill in empty questions.").max(briefLimits.questionText))
    .max(briefLimits.questions),
});
export const briefCreateInput = z.strictObject({ clientDraftId: z.uuid() });
export const briefGetInput = z.strictObject({ id: z.uuid() });
export const briefListInput = z.strictObject({
  cursor: z.string().min(1).max(512).optional(),
  limit: z.number().int().min(1).max(100).default(25),
});
const revisionFields = { id: z.uuid(), expectedRevision: revision };
export const briefUpdateInput = z.strictObject({ ...revisionFields, content: briefContentSchema });
export const briefDeleteInput = z.strictObject(revisionFields);

const briefSummarySchema = z.strictObject({
  id: z.uuid(), title: z.string(), appointmentOn: localDateSchema.nullable(),
  revision, updatedAt: z.iso.datetime(),
});
const briefSchema = briefSummarySchema.extend({
  clinicianName: z.string().nullable(),
  records: z.array(healthRecordSchema),
  questions: z.array(z.string()),
});
export const briefOutput = z.strictObject({ brief: briefSchema });
export const briefsPageSchema = z.strictObject({
  items: z.array(briefSummarySchema), nextCursor: z.string().nullable(),
});

export type Brief = z.infer<typeof briefSchema>;
export type BriefContent = z.infer<typeof briefContentSchema>;
