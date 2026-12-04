import { createHmac, timingSafeEqual } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { localDateSchema, recordIdSchema, type RecordFilters } from "@/lib/records/contracts";

const recordPosition = z.strictObject({ occurredOn: localDateSchema, id: recordIdSchema });
const briefPosition = z.strictObject({ updatedAt: z.iso.datetime(), id: z.uuid() });

function signature(payload: string, scope: (string | null)[]) {
  const secret = process.env.CURSOR_SECRET;
  if (!secret) throw new Error("CURSOR_SECRET is required for pagination.");
  return createHmac("sha256", secret).update(JSON.stringify([...scope, payload])).digest("base64url");
}

function signCursor(position: object, scope: (string | null)[]) {
  const payload = Buffer.from(JSON.stringify(position)).toString("base64url");
  return payload + "." + signature(payload, scope);
}

function readCursor<T>(cursor: string, scope: (string | null)[], schema: z.ZodType<T>): T {
  const invalid = new TRPCError({ code: "BAD_REQUEST", message: "This page cursor is invalid for the current list." });
  const parts = /^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{43})$/.exec(cursor);
  if (!parts) throw invalid;
  const [, payload, provided] = parts;
  if (!timingSafeEqual(Buffer.from(provided), Buffer.from(signature(payload, scope)))) throw invalid;
  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    throw invalid;
  }
  const parsed = schema.safeParse(decoded);
  if (!parsed.success) throw invalid;
  return parsed.data;
}

function recordScope(ownerId: string, filters: RecordFilters) {
  return ["records.list", ownerId, filters.kind ?? null, filters.sourceKey ?? null,
    filters.from ?? null, filters.to ?? null];
}

export function signRecordCursor(position: z.infer<typeof recordPosition>, ownerId: string, filters: RecordFilters) {
  return signCursor(position, recordScope(ownerId, filters));
}

export function readRecordCursor(cursor: string, ownerId: string, filters: RecordFilters) {
  return readCursor(cursor, recordScope(ownerId, filters), recordPosition);
}

export function signBriefCursor(position: z.infer<typeof briefPosition>, ownerId: string) {
  return signCursor(position, ["briefs.list", ownerId]);
}

export function readBriefCursor(cursor: string, ownerId: string) {
  return readCursor(cursor, ["briefs.list", ownerId], briefPosition);
}
