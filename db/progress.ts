import { eq } from "drizzle-orm";
import { getDb } from "./index";
import { completions } from "./schema";

export async function readProgress(userId: string) {
  const rows = await getDb().select({ id: completions.lessonId, date: completions.completedAt })
    .from(completions).where(eq(completions.userId, userId));
  return Object.fromEntries(rows.map(({ id, date }) => [id, date]));
}

export async function completeLesson(userId: string, lessonId: string) {
  await getDb().insert(completions)
    .values({ userId, lessonId, completedAt: new Date().toISOString() })
    .onConflictDoNothing();
  return readProgress(userId);
}
