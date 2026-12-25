import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getDb } from "./index";
import { completions } from "./schema";

let localSchema: Promise<unknown> | undefined;
async function ensureLocalSchema() {
  if (process.env.NODE_ENV !== "development") return;
  const db = env.DB;
  if (!db) throw new Error("Chưa có cơ sở dữ liệu cục bộ.");
  localSchema ??= db.prepare("CREATE TABLE IF NOT EXISTS completions (user_id text NOT NULL, lesson_id text NOT NULL, completed_at text NOT NULL, PRIMARY KEY (user_id, lesson_id))")
    .run().catch((error) => { localSchema = undefined; throw error; });
  await localSchema;
}

export async function readProgress(userId: string) {
  await ensureLocalSchema();
  const rows = await getDb().select({ id: completions.lessonId, date: completions.completedAt })
    .from(completions).where(eq(completions.userId, userId));
  return Object.fromEntries(rows.map(({ id, date }) => [id, date]));
}

export async function completeLesson(userId: string, lessonId: string) {
  await ensureLocalSchema();
  await getDb().insert(completions)
    .values({ userId, lessonId, completedAt: new Date().toISOString() })
    .onConflictDoNothing();
  return readProgress(userId);
}
