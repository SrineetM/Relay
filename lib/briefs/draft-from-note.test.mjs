import assert from "node:assert/strict";
import { test } from "node:test";
import { draftFromNote, exampleBriefNote } from "./draft-from-note.ts";

const specialist = { key: "specialist", name: "Cedar Bridge Specialty Clinic" };
const lab = { key: "lab", name: "Harbor Point Laboratory" };
const older = { id: "old", kind: "visit", occurredOn: "2026-09-30", title: "Initial specialty consultation", source: specialist };
const latest = { id: "new", kind: "visit", occurredOn: "2026-11-18", title: "Specialty follow-up", source: specialist };
const hemoglobin = { id: "lab", kind: "lab", occurredOn: "2026-11-18", title: "Hemoglobin", source: lab };
const timeline = [older, latest, hemoglobin];

test("example selects the latest named provider visit and named lab", () => {
  const draft = draftFromNote(exampleBriefNote, timeline);
  assert.deepEqual(draft.records.map(({ id }) => id), ["new", "lab"]);
  assert.equal(draft.title, "Specialty follow-up");
  assert.deepEqual(draft.questions, ["Which results should we review at my next visit?"]);
});

test("questions stay as written and a provider with multiple visits needs clarification", () => {
  const draft = draftFromNote("Include a Cedar Bridge visit. What should I bring? When should I call?", timeline);
  assert.deepEqual(draft.questions, ["What should I bring?", "When should I call?"]);
  assert.deepEqual(draft.records, []);
  assert.deepEqual(draft.ambiguous, [specialist.name]);
});

test("repeated lab titles require a date to select a specific result", () => {
  const duplicate = { ...hemoglobin, id: "prior-lab", occurredOn: "2026-10-03" };
  assert.deepEqual(draftFromNote("Include Hemoglobin", [...timeline, duplicate]).ambiguous, ["Hemoglobin"]);
  assert.deepEqual(draftFromNote("Include Hemoglobin from 2026-10-03", [...timeline, duplicate]).records, [duplicate]);
});

test("an unsupported record request never invents a result", () => {
  assert.deepEqual(draftFromNote("Include my MRI.", timeline).records, []);
});

test("keep everything returns all available records, newest first", () => {
  const draft = draftFromNote("Keep everything", timeline);
  assert.equal(draft.includeAll, true);
  assert.deepEqual(draft.records.map(({ id }) => id), ["new", "lab", "old"]);
  assert.deepEqual(draftFromNote("Don't keep everything.", timeline).records, []);
});

test("an explicit topic becomes a question without adding clinical interpretation", () => {
  const draft = draftFromNote("I want to ask about hemoglobin.", timeline);
  assert.deepEqual(draft.questions, ["Can we discuss hemoglobin?"]);
  assert.deepEqual(draft.records, []);
});
