import { primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const completions = sqliteTable("completions", {
  userId: text("user_id").notNull(),
  lessonId: text("lesson_id").notNull(),
  completedAt: text("completed_at").notNull(),
}, (table) => [primaryKey({ columns: [table.userId, table.lessonId] })]);
