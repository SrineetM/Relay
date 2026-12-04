import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  numeric,
  pgSchema,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "./supabase-auth";

export const relay = pgSchema("relay");
export const recordKind = relay.enum("record_kind", ["visit", "lab"]);

export const sampleImports = relay.table("sample_imports", {
  id: uuid("id").primaryKey(),
  ownerId: uuid("owner_id").notNull().references(() => authUsers.id),
  datasetKey: text("dataset_key").notNull(),
  recordCount: integer("record_count").notNull(),
  importedAt: timestamp("imported_at", { withTimezone: true }).notNull(),
}, (table) => [
  unique("sample_imports_owner_dataset_unique").on(table.ownerId, table.datasetKey),
  unique("sample_imports_owner_id_unique").on(table.ownerId, table.id),
  check("sample_imports_positive_count", sql`${table.recordCount} > 0`),
]);

export const healthRecords = relay.table("health_records", {
  id: uuid("id").primaryKey(),
  ownerId: uuid("owner_id").notNull(),
  importId: uuid("import_id").notNull(),
  sourceKey: text("source_key").notNull(),
  sourceName: text("source_name").notNull(),
  sourceRecordKey: text("source_record_key").notNull(),
  kind: recordKind("kind").notNull(),
  occurredOn: date("occurred_on").notNull(),
  title: text("title").notNull(),
  visitSummary: text("visit_summary"),
  labValue: numeric("lab_value", { precision: 12, scale: 4 }),
  labUnit: text("lab_unit"),
  labReferenceRange: text("lab_reference_range"),
}, (table) => [
  foreignKey({
    name: "health_records_owner_import_fk",
    columns: [table.ownerId, table.importId],
    foreignColumns: [sampleImports.ownerId, sampleImports.id],
  }).onDelete("cascade"),
  unique("health_records_import_source_record_unique").on(
    table.importId, table.sourceKey, table.sourceRecordKey,
  ),
  unique("health_records_owner_id_unique").on(table.ownerId, table.id),
  check("health_records_kind_fields", sql`
    (${table.kind} = 'visit'
      AND ${table.visitSummary} IS NOT NULL
      AND ${table.labValue} IS NULL
      AND ${table.labUnit} IS NULL
      AND ${table.labReferenceRange} IS NULL)
    OR
    (${table.kind} = 'lab'
      AND ${table.visitSummary} IS NULL
      AND ${table.labValue} IS NOT NULL
      AND ${table.labUnit} IS NOT NULL)
  `),
  index("health_records_owner_timeline_idx").on(
    table.ownerId, table.occurredOn.desc(), table.id.desc(),
  ),
]);

export const visitBriefs = relay.table("visit_briefs", {
  id: uuid("id").primaryKey(),
  ownerId: uuid("owner_id").notNull().references(() => authUsers.id),
  clientDraftId: uuid("client_draft_id").notNull(),
  title: text("title").notNull(),
  appointmentOn: date("appointment_on"),
  clinicianName: text("clinician_name"),
  revision: integer("revision").default(1).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [
  unique("visit_briefs_owner_client_draft_unique").on(table.ownerId, table.clientDraftId),
  unique("visit_briefs_owner_id_unique").on(table.ownerId, table.id),
  check("visit_briefs_positive_revision", sql`${table.revision} >= 1`),
  index("visit_briefs_owner_updated_active_idx")
    .on(table.ownerId, table.updatedAt.desc(), table.id.desc())
    .where(sql`${table.deletedAt} IS NULL`),
]);

export const briefRecords = relay.table("brief_records", {
  briefId: uuid("brief_id").notNull(),
  recordId: uuid("record_id").notNull(),
  ownerId: uuid("owner_id").notNull(),
  position: smallint("position").notNull(),
}, (table) => [
  primaryKey({ columns: [table.briefId, table.recordId] }),
  foreignKey({
    name: "brief_records_owner_brief_fk",
    columns: [table.ownerId, table.briefId],
    foreignColumns: [visitBriefs.ownerId, visitBriefs.id],
  }).onDelete("cascade"),
  foreignKey({
    name: "brief_records_owner_record_fk",
    columns: [table.ownerId, table.recordId],
    foreignColumns: [healthRecords.ownerId, healthRecords.id],
  }),
  unique("brief_records_brief_position_unique").on(table.briefId, table.position),
  check("brief_records_position_range", sql`${table.position} BETWEEN 1 AND 6`),
]);

export const briefQuestions = relay.table("brief_questions", {
  briefId: uuid("brief_id").notNull().references(() => visitBriefs.id, {
    onDelete: "cascade",
  }),
  position: smallint("position").notNull(),
  questionText: text("question_text").notNull(),
}, (table) => [
  primaryKey({ columns: [table.briefId, table.position] }),
  check("brief_questions_position_range", sql`${table.position} BETWEEN 1 AND 5`),
]);
