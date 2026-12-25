import { env } from "cloudflare:workers";
import type { ArcadeProgress } from "../lib/arcade/progress";

let ready: Promise<unknown> | undefined;
async function database() {
  if (!env.DB) throw new Error("Chưa cấu hình DB.");
  ready ??= env.DB.prepare(`CREATE TABLE IF NOT EXISTS arcade_progress (
    user_id TEXT NOT NULL, level_id INTEGER NOT NULL, best_steps INTEGER NOT NULL,
    stars INTEGER NOT NULL, completed_at TEXT NOT NULL, PRIMARY KEY(user_id, level_id)
  )`).run().catch(error => { ready = undefined; throw error; });
  await ready; return env.DB;
}
export async function readArcadeProgress(userId: string): Promise<ArcadeProgress> {
  const db = await database();
  const result = await db.prepare("SELECT level_id AS levelId, best_steps AS bestSteps, stars FROM arcade_progress WHERE user_id = ? ORDER BY level_id").bind(userId).all<{ levelId: number; bestSteps: number; stars: number }>();
  return result.results;
}
export async function saveArcadeProgress(userId: string, levelId: number, steps: number, stars: number) {
  const db = await database();
  await db.prepare(`INSERT INTO arcade_progress (user_id,level_id,best_steps,stars,completed_at) VALUES (?,?,?,?,?)
    ON CONFLICT(user_id,level_id) DO UPDATE SET best_steps=MIN(arcade_progress.best_steps,excluded.best_steps), stars=MAX(arcade_progress.stars,excluded.stars)`)
    .bind(userId, levelId, steps, stars, new Date().toISOString()).run();
  return readArcadeProgress(userId);
}
