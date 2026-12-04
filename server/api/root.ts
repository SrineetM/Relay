import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, gte, lt, lte, or } from "drizzle-orm";
import { z } from "zod";
import {
  healthRecordSchema,
  recordsListInput,
  recordDetailInput,
  recordsPageSchema,
  runSampleInput,
  sampleImportSchema,
} from "@/lib/records/contracts";
import { healthRecords, sampleImports } from "@/server/db/schema";
import { readRecordCursor, signRecordCursor } from "./record-cursor";
import { briefsRouter } from "./briefs";
import { detailSelection, summarySelection, toHealthRecord } from "./record-shapes";
import { loadSampleDataset } from "./sample-dataset";
import { authenticatedProcedure, router } from "./trpc";

export const appRouter = router({
  briefs: briefsRouter,
  imports: router({
    runSample: authenticatedProcedure.input(runSampleInput)
      .output(z.strictObject({ import: sampleImportSchema }))
      .mutation(async ({ input, ctx }) => {
        const entries = loadSampleDataset();
        const receipt = await ctx.db.transaction(async (tx) => {
          const [created] = await tx.insert(sampleImports).values({
            id: randomUUID(),
            ownerId: ctx.userId,
            datasetKey: input.datasetKey,
            recordCount: entries.length,
            importedAt: new Date(),
          }).onConflictDoNothing({
            target: [sampleImports.ownerId, sampleImports.datasetKey],
          }).returning();

          if (!created) {
            const [existing] = await tx.select().from(sampleImports).where(and(
              eq(sampleImports.ownerId, ctx.userId),
              eq(sampleImports.datasetKey, input.datasetKey),
            )).limit(1);
            if (!existing) throw new Error("Import receipt is unavailable.");
            return existing;
          }

          await tx.insert(healthRecords).values(entries.map((entry) => ({
            ...entry,
            id: randomUUID(),
            ownerId: ctx.userId,
            importId: created.id,
          })));
          return created;
        });

        return {
          import: {
            id: receipt.id,
            datasetKey: input.datasetKey,
            recordCount: receipt.recordCount,
            importedAt: receipt.importedAt.toISOString(),
          },
        };
      }),
  }),

  records: router({
    list: authenticatedProcedure.input(recordsListInput).output(recordsPageSchema)
      .query(async ({ input, ctx }) => {
        const { kind, sourceKey, from, to, cursor, limit } = input;
        const position = cursor ? readRecordCursor(cursor, ctx.userId, input) : undefined;
        const records = await ctx.db.select(summarySelection).from(healthRecords)
          .where(and(
            eq(healthRecords.ownerId, ctx.userId),
            kind === undefined ? undefined : eq(healthRecords.kind, kind),
            sourceKey === undefined ? undefined : eq(healthRecords.sourceKey, sourceKey),
            from === undefined ? undefined : gte(healthRecords.occurredOn, from),
            to === undefined ? undefined : lte(healthRecords.occurredOn, to),
            position ? or(
              lt(healthRecords.occurredOn, position.occurredOn),
              and(
                eq(healthRecords.occurredOn, position.occurredOn),
                lt(healthRecords.id, position.id),
              ),
            ) : undefined,
          ))
          .orderBy(desc(healthRecords.occurredOn), desc(healthRecords.id))
          .limit(limit + 1);

        const items = records.slice(0, limit);
        const last = items.at(-1);
        return {
          items,
          nextCursor: records.length > limit && last
            ? signRecordCursor({ occurredOn: last.occurredOn, id: last.id }, ctx.userId, input)
            : null,
        };
      }),

    get: authenticatedProcedure.input(recordDetailInput)
      .output(z.strictObject({ record: healthRecordSchema }))
      .query(async ({ input, ctx }) => {
        const [row] = await ctx.db.select(detailSelection).from(healthRecords).where(and(
          eq(healthRecords.ownerId, ctx.userId),
          eq(healthRecords.id, input.id),
        )).limit(1);

        if (!row) {
          throw new TRPCError({ code: "NOT_FOUND", message: "This record is unavailable." });
        }
        return { record: toHealthRecord(row) };
      }),
  }),
});

export type AppRouter = typeof appRouter;
