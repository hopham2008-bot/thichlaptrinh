import { getChatGPTUser } from "../../../chatgpt-auth";
import { completeLesson } from "../../../../db/progress";
import { saveSubmission } from "../../../../lib/assessment-db";
import { executeAssessment, findTrustedLesson, parseAssessmentInput } from "../../../../lib/execute-assessment";

export const dynamic = "force-dynamic";

const submitRate = new Map<string, { count: number; reset: number }>();

export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const error = (message: string, status = 400) => Response.json({ error: message }, { status, headers });
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("origin") !== new URL(request.url).origin) return error("Yêu cầu không hợp lệ.", 403);
  const user = await getChatGPTUser();
  const userId = user?.userId ?? (process.env.NODE_ENV === "development" ? "local-demo" : null);
  if (!userId) return error("Vui lòng đăng nhập lại.", 401);

  const now = Date.now();
  const bucket = submitRate.get(userId);
  if (!bucket || bucket.reset <= now) submitRate.set(userId, { count: 1, reset: now + 60000 });
  else if (bucket.count >= 10) return error("Bạn đã nộp quá nhiều lần. Hãy thử lại sau.", 429);
  else bucket.count++;

  const payload = parseAssessmentInput(await request.json().catch(() => null));
  if (!payload) return error("Nội dung bài nộp không hợp lệ.");
  const lesson = findTrustedLesson(payload.exerciseId);
  if (!lesson) return error("Không tìm thấy bài tập.", 404);
  if (payload.language && payload.language !== lesson.language) return error("Ngôn ngữ không khớp bài tập.", 400);
  if (lesson.kind === "program" && lesson.language === "sql") return error("SQL chạy trong môi trường SQLite của trình duyệt.", 501);

  try {
    const result = await executeAssessment(lesson, payload.sourceCode, "submit");
    let completed: Record<string, string> | undefined;
    let persistenceError: string | undefined;
    if (result.status === "Accepted") {
      try { completed = await completeLesson(userId, lesson.id); }
      catch { persistenceError = "Đã chấm bài nhưng chưa lưu được tiến độ. Hãy thử nộp lại."; }
    }
    await saveSubmission({
      userId,
      exerciseId: lesson.id,
      language: lesson.language,
      status: result.status,
      score: result.score,
      passed: result.passed,
      total: result.total,
    }).catch(() => { persistenceError = "Chưa lưu được đầy đủ kết quả. Hãy thử nộp lại."; });
    return Response.json({ ...result, completed, persistenceError }, { headers });
  } catch (issue) {
    if (issue instanceof Error && /Judge timeout|Judge0/.test(issue.message)) {
      return error(issue.message, 504);
    }
    return error("Không thể chấm bài lúc này.", 502);
  }
}
