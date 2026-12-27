import { env } from "cloudflare:workers";
import { getDb } from "../db";
import { submissionHistory, submissionSources } from "../db/schema";
import { desc, eq } from "drizzle-orm";

let schemaReady: Promise<unknown> | undefined;

async function ensureAssessmentSchema() {
  if (!env.DB) return;
  schemaReady ??= env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS submission_history (
      id text PRIMARY KEY NOT NULL,
      user_id text NOT NULL,
      exercise_id text NOT NULL,
      language text NOT NULL,
      status text NOT NULL,
      score integer NOT NULL,
      passed integer NOT NULL,
      total integer NOT NULL,
      submitted_at text NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ai_usage (
      id text PRIMARY KEY NOT NULL,
      user_id text NOT NULL,
      usage_date text NOT NULL,
      used integer NOT NULL
    )`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS submission_history_user_idx ON submission_history (user_id, submitted_at)`),
    env.DB.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS ai_usage_user_date_idx ON ai_usage (user_id, usage_date)`),
  ]).catch((error) => {
    schemaReady = undefined;
    throw error;
  });
  await schemaReady;
}

export async function saveSubmission(input: {
  userId: string;
  exerciseId: string;
  language: string;
  status: string;
  score: number;
  passed: number;
  total: number;
  sourceCode: string;
}) {
  if (!env.DB) throw new Error("Chưa cấu hình cơ sở dữ liệu.");
  await ensureAssessmentSchema();
  const db = getDb();
  const id = crypto.randomUUID();
  await db.batch([db.insert(submissionHistory).values({
    id,
    userId: input.userId,
    exerciseId: input.exerciseId,
    language: input.language,
    status: input.status,
    score: input.score,
    passed: input.passed,
    total: input.total,
    submittedAt: new Date().toISOString(),
  }), db.insert(submissionSources).values({ submissionId: id, sourceCode: input.sourceCode })]);
}

export async function getSubmissionHistory(userId: string) {
  if (!env.DB) throw new Error("Chưa cấu hình cơ sở dữ liệu.");
  await ensureAssessmentSchema();
  return getDb().select({
    id: submissionHistory.id,
    exerciseId: submissionHistory.exerciseId,
    language: submissionHistory.language,
    status: submissionHistory.status,
    score: submissionHistory.score,
    passed: submissionHistory.passed,
    total: submissionHistory.total,
    submittedAt: submissionHistory.submittedAt,
    sourceCode: submissionSources.sourceCode,
  }).from(submissionHistory)
    .leftJoin(submissionSources, eq(submissionHistory.id, submissionSources.submissionId))
    .where(eq(submissionHistory.userId, userId))
    .orderBy(desc(submissionHistory.submittedAt))
    .limit(50);
}

export async function consumeAiQuota(userId: string, limit: number) {
  if (!env.DB) throw new Error("Chưa cấu hình cơ sở dữ liệu.");
  await ensureAssessmentSchema();
  const usageDate = new Date().toISOString().slice(0, 10);
  const id = `${userId}:${usageDate}`;
  const row = await env.DB.prepare(`INSERT INTO ai_usage (id, user_id, usage_date, used)
    VALUES (?, ?, ?, 1)
    ON CONFLICT(user_id, usage_date) DO UPDATE SET used = ai_usage.used + 1
    WHERE ai_usage.used < ? RETURNING used`)
    .bind(id, userId, usageDate, limit).first<{ used: number }>();
  return { allowed: Boolean(row), used: row?.used ?? limit };
}
