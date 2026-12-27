import { primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { integer } from "drizzle-orm/sqlite-core";

export const completions = sqliteTable("completions", {
  userId: text("user_id").notNull(),
  lessonId: text("lesson_id").notNull(),
  completedAt: text("completed_at").notNull(),
}, (table) => [primaryKey({ columns: [table.userId, table.lessonId] })]);

export const submissionHistory = sqliteTable("submission_history", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  exerciseId: text("exercise_id").notNull(),
  language: text("language").notNull(),
  status: text("status").notNull(),
  score: integer("score").notNull(),
  passed: integer("passed").notNull(),
  total: integer("total").notNull(),
  submittedAt: text("submitted_at").notNull(),
});

export const aiUsage = sqliteTable("ai_usage", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  usageDate: text("usage_date").notNull(),
  used: integer("used").notNull(),
});

export const submissionSources = sqliteTable("submission_sources", {
  submissionId: text("submission_id").primaryKey(),
  sourceCode: text("source_code").notNull(),
});
