import { relations } from "drizzle-orm";
import { briefQuestions, briefRecords, healthRecords, sampleImports, visitBriefs } from "./schema";
import { authUsers } from "./supabase-auth";

export const authUsersRelations = relations(authUsers, ({ many }) => ({
  imports: many(sampleImports),
  briefs: many(visitBriefs),
}));

export const sampleImportsRelations = relations(sampleImports, ({ one, many }) => ({
  owner: one(authUsers, {
    fields: [sampleImports.ownerId],
    references: [authUsers.id],
  }),
  records: many(healthRecords),
}));

export const healthRecordsRelations = relations(healthRecords, ({ one, many }) => ({
  sampleImport: one(sampleImports, {
    fields: [healthRecords.ownerId, healthRecords.importId],
    references: [sampleImports.ownerId, sampleImports.id],
  }),
  briefSelections: many(briefRecords),
}));

export const visitBriefsRelations = relations(visitBriefs, ({ one, many }) => ({
  owner: one(authUsers, {
    fields: [visitBriefs.ownerId],
    references: [authUsers.id],
  }),
  recordSelections: many(briefRecords),
  questions: many(briefQuestions),
}));

export const briefRecordsRelations = relations(briefRecords, ({ one }) => ({
  brief: one(visitBriefs, {
    fields: [briefRecords.ownerId, briefRecords.briefId],
    references: [visitBriefs.ownerId, visitBriefs.id],
  }),
  record: one(healthRecords, {
    fields: [briefRecords.ownerId, briefRecords.recordId],
    references: [healthRecords.ownerId, healthRecords.id],
  }),
}));

export const briefQuestionsRelations = relations(briefQuestions, ({ one }) => ({
  brief: one(visitBriefs, {
    fields: [briefQuestions.briefId],
    references: [visitBriefs.id],
  }),
}));
