import { pgTable, text, timestamp, index } from "drizzle-orm/pg-core";

export const knowledgeChunksTable = pgTable(
  "knowledge_chunks",
  {
    id: text("id").primaryKey(),
    subjectId: text("subject_id").notNull(),
    topicId: text("topic_id").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    tags: text("tags").notNull().default(""),
  },
  (t) => [
    index("knowledge_chunks_topic_idx").on(t.topicId),
    index("knowledge_chunks_subject_idx").on(t.subjectId),
  ]
);

export type KnowledgeChunk = typeof knowledgeChunksTable.$inferSelect;
export type InsertKnowledgeChunk = typeof knowledgeChunksTable.$inferInsert;
