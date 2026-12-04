-- Run separately after the approved migration. Set the password through the
-- psql password prompt before enabling LOGIN.
BEGIN;

CREATE ROLE relay_runtime NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT USAGE ON SCHEMA relay TO relay_runtime;
GRANT USAGE ON TYPE relay.record_kind TO relay_runtime;

GRANT SELECT, INSERT ON relay.sample_imports, relay.health_records TO relay_runtime;
GRANT SELECT, INSERT ON relay.visit_briefs TO relay_runtime;
GRANT UPDATE (title, appointment_on, clinician_name, revision, updated_at, deleted_at)
  ON relay.visit_briefs TO relay_runtime;
GRANT SELECT, INSERT, DELETE ON relay.brief_records, relay.brief_questions TO relay_runtime;

COMMIT;
