CREATE SCHEMA "relay";
--> statement-breakpoint
CREATE TYPE "relay"."record_kind" AS ENUM('visit', 'lab');--> statement-breakpoint
CREATE TABLE "relay"."brief_questions" (
	"brief_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"question_text" text NOT NULL,
	CONSTRAINT "brief_questions_brief_id_position_pk" PRIMARY KEY("brief_id","position"),
	CONSTRAINT "brief_questions_position_range" CHECK ("relay"."brief_questions"."position" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE TABLE "relay"."brief_records" (
	"brief_id" uuid NOT NULL,
	"record_id" uuid NOT NULL,
	"owner_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "brief_records_brief_id_record_id_pk" PRIMARY KEY("brief_id","record_id"),
	CONSTRAINT "brief_records_brief_position_unique" UNIQUE("brief_id","position"),
	CONSTRAINT "brief_records_position_range" CHECK ("relay"."brief_records"."position" BETWEEN 1 AND 6)
);
--> statement-breakpoint
CREATE TABLE "relay"."health_records" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid NOT NULL,
	"import_id" uuid NOT NULL,
	"source_key" text NOT NULL,
	"source_name" text NOT NULL,
	"source_record_key" text NOT NULL,
	"kind" "relay"."record_kind" NOT NULL,
	"occurred_on" date NOT NULL,
	"title" text NOT NULL,
	"visit_summary" text,
	"lab_value" numeric(12, 4),
	"lab_unit" text,
	"lab_reference_range" text,
	CONSTRAINT "health_records_import_source_record_unique" UNIQUE("import_id","source_key","source_record_key"),
	CONSTRAINT "health_records_owner_id_unique" UNIQUE("owner_id","id"),
	CONSTRAINT "health_records_kind_fields" CHECK (
    ("relay"."health_records"."kind" = 'visit'
      AND "relay"."health_records"."visit_summary" IS NOT NULL
      AND "relay"."health_records"."lab_value" IS NULL
      AND "relay"."health_records"."lab_unit" IS NULL
      AND "relay"."health_records"."lab_reference_range" IS NULL)
    OR
    ("relay"."health_records"."kind" = 'lab'
      AND "relay"."health_records"."visit_summary" IS NULL
      AND "relay"."health_records"."lab_value" IS NOT NULL
      AND "relay"."health_records"."lab_unit" IS NOT NULL)
  )
);
--> statement-breakpoint
CREATE TABLE "relay"."sample_imports" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid NOT NULL,
	"dataset_key" text NOT NULL,
	"record_count" integer NOT NULL,
	"imported_at" timestamp with time zone NOT NULL,
	CONSTRAINT "sample_imports_owner_dataset_unique" UNIQUE("owner_id","dataset_key"),
	CONSTRAINT "sample_imports_owner_id_unique" UNIQUE("owner_id","id"),
	CONSTRAINT "sample_imports_positive_count" CHECK ("relay"."sample_imports"."record_count" > 0)
);
--> statement-breakpoint
CREATE TABLE "relay"."visit_briefs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid NOT NULL,
	"client_draft_id" uuid NOT NULL,
	"title" text NOT NULL,
	"appointment_on" date,
	"clinician_name" text,
	"revision" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "visit_briefs_owner_client_draft_unique" UNIQUE("owner_id","client_draft_id"),
	CONSTRAINT "visit_briefs_owner_id_unique" UNIQUE("owner_id","id"),
	CONSTRAINT "visit_briefs_positive_revision" CHECK ("relay"."visit_briefs"."revision" >= 1)
);
--> statement-breakpoint
ALTER TABLE "relay"."brief_questions" ADD CONSTRAINT "brief_questions_brief_id_visit_briefs_id_fk" FOREIGN KEY ("brief_id") REFERENCES "relay"."visit_briefs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relay"."brief_records" ADD CONSTRAINT "brief_records_owner_brief_fk" FOREIGN KEY ("owner_id","brief_id") REFERENCES "relay"."visit_briefs"("owner_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relay"."brief_records" ADD CONSTRAINT "brief_records_owner_record_fk" FOREIGN KEY ("owner_id","record_id") REFERENCES "relay"."health_records"("owner_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relay"."health_records" ADD CONSTRAINT "health_records_owner_import_fk" FOREIGN KEY ("owner_id","import_id") REFERENCES "relay"."sample_imports"("owner_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relay"."sample_imports" ADD CONSTRAINT "sample_imports_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "relay"."visit_briefs" ADD CONSTRAINT "visit_briefs_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "health_records_owner_timeline_idx" ON "relay"."health_records" USING btree ("owner_id","occurred_on" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "visit_briefs_owner_updated_active_idx" ON "relay"."visit_briefs" USING btree ("owner_id","updated_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "relay"."visit_briefs"."deleted_at" IS NULL;
--> statement-breakpoint
REVOKE ALL ON SCHEMA "relay" FROM PUBLIC, anon, authenticated, service_role;
--> statement-breakpoint
REVOKE ALL ON ALL TABLES IN SCHEMA "relay" FROM PUBLIC, anon, authenticated, service_role;
--> statement-breakpoint
REVOKE ALL ON TYPE "relay"."record_kind" FROM PUBLIC, anon, authenticated, service_role;
