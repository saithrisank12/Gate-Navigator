import { pgTable, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const mindsetResultsTable = pgTable("mindset_results", {
  userId: text("user_id").primaryKey(),
  mindsetType: text("mindset_type").notNull(),
  disciplineScore: real("discipline_score").notNull(),
  focusScore: real("focus_score").notNull(),
  fearScore: real("fear_score").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  strengths: text("strengths").array().notNull(),
  improvements: text("improvements").array().notNull(),
  analyzedAt: timestamp("analyzed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMindsetResultSchema = createInsertSchema(mindsetResultsTable).omit({ analyzedAt: true });
export type InsertMindsetResult = z.infer<typeof insertMindsetResultSchema>;
export type MindsetResult = typeof mindsetResultsTable.$inferSelect;
