import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, inArray, isNull, lt, or } from "drizzle-orm";
import { z } from "zod";
import {
  briefCreateInput, briefDeleteInput, briefGetInput, briefListInput, briefOutput,
  briefsPageSchema, briefUpdateInput,
} from "@/lib/briefs/contracts";
import type { RelayDatabase } from "@/server/db/client";
import { briefQuestions, briefRecords, healthRecords, visitBriefs } from "@/server/db/schema";
import { readBriefCursor, signBriefCursor } from "./record-cursor";
import { detailSelection, toHealthRecord } from "./record-shapes";
import { authenticatedProcedure, router } from "./trpc";

type Transaction = Parameters<Parameters<RelayDatabase["transaction"]>[0]>[0];
type BriefRow = typeof visitBriefs.$inferSelect;

function briefScope(ownerId: string, id: string) {
  return and(eq(visitBriefs.ownerId, ownerId), eq(visitBriefs.id, id));
}

function notFound(message = "This brief is unavailable.") {
  return new TRPCError({ code: "NOT_FOUND", message });
}

function checkRevision(row: BriefRow, expectedRevision: number) {
  if (row.revision !== expectedRevision) {
    throw new TRPCError({ code: "CONFLICT", message: "This brief changed since you opened it." });
  }
}

function summary(row: Pick<BriefRow, "id" | "title" | "appointmentOn" | "revision" | "updatedAt">) {
  return { id: row.id, title: row.title, appointmentOn: row.appointmentOn,
    revision: row.revision, updatedAt: row.updatedAt.toISOString() };
}

async function fullBrief(tx: Transaction, row: BriefRow) {
  const records = await tx.select(detailSelection).from(briefRecords).innerJoin(healthRecords, and(
    eq(healthRecords.id, briefRecords.recordId), eq(healthRecords.ownerId, briefRecords.ownerId),
  )).where(and(eq(briefRecords.ownerId, row.ownerId), eq(briefRecords.briefId, row.id)))
    .orderBy(asc(briefRecords.position));
  const questions = await tx.select({ text: briefQuestions.questionText }).from(briefQuestions)
    .where(eq(briefQuestions.briefId, row.id)).orderBy(asc(briefQuestions.position));
  return { ...summary(row), clinicianName: row.clinicianName,
    records: records.map(toHealthRecord), questions: questions.map((question) => question.text) };
}

async function lockBrief(tx: Transaction, ownerId: string, id: string) {
  const [row] = await tx.select().from(visitBriefs).where(briefScope(ownerId, id)).for("update");
  if (!row) throw notFound();
  return row;
}

// Question ownership is inherited from the parent row, which the caller has locked.
async function removeChildren(tx: Transaction, row: BriefRow) {
  await tx.delete(briefRecords).where(and(eq(briefRecords.briefId, row.id), eq(briefRecords.ownerId, row.ownerId)));
  await tx.delete(briefQuestions).where(eq(briefQuestions.briefId, row.id));
}

export const briefsRouter = router({
  create: authenticatedProcedure.input(briefCreateInput).output(briefOutput)
    .mutation(({ ctx, input }) => ctx.db.transaction(async (tx) => {
      const now = new Date();
      const [created] = await tx.insert(visitBriefs).values({
        id: randomUUID(), ownerId: ctx.userId, clientDraftId: input.clientDraftId,
        title: "Specialist visit", createdAt: now, updatedAt: now,
      }).onConflictDoNothing({
        target: [visitBriefs.ownerId, visitBriefs.clientDraftId],
      }).returning();
      if (created) return { brief: { ...summary(created), clinicianName: null, records: [], questions: [] } };

      const [existing] = await tx.select().from(visitBriefs).where(and(
        eq(visitBriefs.ownerId, ctx.userId), eq(visitBriefs.clientDraftId, input.clientDraftId),
      )).for("update");
      if (!existing || existing.deletedAt) throw notFound();
      return { brief: await fullBrief(tx, existing) };
    })),

  list: authenticatedProcedure.input(briefListInput).output(briefsPageSchema)
    .query(async ({ ctx, input }) => {
      const position = input.cursor ? readBriefCursor(input.cursor, ctx.userId) : undefined;
      const date = position ? new Date(position.updatedAt) : undefined;
      const rows = await ctx.db.select({
        id: visitBriefs.id, title: visitBriefs.title, appointmentOn: visitBriefs.appointmentOn,
        revision: visitBriefs.revision, updatedAt: visitBriefs.updatedAt,
      }).from(visitBriefs).where(and(
        eq(visitBriefs.ownerId, ctx.userId), isNull(visitBriefs.deletedAt),
        position && date ? or(lt(visitBriefs.updatedAt, date), and(
          eq(visitBriefs.updatedAt, date), lt(visitBriefs.id, position.id),
        )) : undefined,
      )).orderBy(desc(visitBriefs.updatedAt), desc(visitBriefs.id)).limit(input.limit + 1);
      const items = rows.slice(0, input.limit).map(summary);
      const last = items.at(-1);
      return { items, nextCursor: last && rows.length > input.limit
        ? signBriefCursor({ updatedAt: last.updatedAt, id: last.id }, ctx.userId) : null };
    }),

  get: authenticatedProcedure.input(briefGetInput).output(briefOutput)
    .query(({ ctx, input }) => ctx.db.transaction(async (tx) => {
      const [row] = await tx.select().from(visitBriefs)
        .where(and(briefScope(ctx.userId, input.id), isNull(visitBriefs.deletedAt)));
      if (!row) throw notFound();
      return { brief: await fullBrief(tx, row) };
    }, { isolationLevel: "repeatable read", accessMode: "read only" })),

  update: authenticatedProcedure.input(briefUpdateInput).output(briefOutput)
    .mutation(({ ctx, input }) => ctx.db.transaction(async (tx) => {
      const row = await lockBrief(tx, ctx.userId, input.id);
      if (row.deletedAt) throw notFound();
      checkRevision(row, input.expectedRevision);
      const { recordIds, questions, ...fields } = input.content;
      if (recordIds.length) {
        const owned = await tx.select({ id: healthRecords.id }).from(healthRecords).where(and(
          eq(healthRecords.ownerId, ctx.userId), inArray(healthRecords.id, recordIds),
        ));
        if (owned.length !== recordIds.length) throw notFound("A selected record is unavailable.");
      }

      const [saved] = await tx.update(visitBriefs)
        .set({ ...fields, revision: row.revision + 1, updatedAt: new Date() })
        .where(briefScope(ctx.userId, row.id)).returning();
      await removeChildren(tx, row);
      if (recordIds.length) await tx.insert(briefRecords).values(recordIds.map((recordId, index) => ({
        briefId: row.id, recordId, ownerId: ctx.userId, position: index + 1,
      })));
      if (questions.length) await tx.insert(briefQuestions).values(questions.map((questionText, index) => ({
        briefId: row.id, questionText, position: index + 1,
      })));
      return { brief: await fullBrief(tx, saved) };
    })),

  delete: authenticatedProcedure.input(briefDeleteInput).output(z.strictObject({ ok: z.literal(true) }))
    .mutation(({ ctx, input }) => ctx.db.transaction(async (tx) => {
      const row = await lockBrief(tx, ctx.userId, input.id);
      if (!row.deletedAt) {
        checkRevision(row, input.expectedRevision);
        await removeChildren(tx, row);
        await tx.update(visitBriefs).set({
          title: "", appointmentOn: null, clinicianName: null, deletedAt: new Date(),
        }).where(briefScope(ctx.userId, row.id));
      }
      return { ok: true as const };
    })),
});
