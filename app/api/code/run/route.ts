import { getChatGPTUser } from "../../../chatgpt-auth";
import { executeAssessment, findTrustedLesson, parseAssessmentInput } from "../../../../lib/execute-assessment";

export const dynamic = "force-dynamic";

const runRate = new Map<string, { count: number; reset: number }>();

export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const error = (message: string, status = 400) => Response.json({ error: message }, { status, headers });
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("origin") !== new URL(request.url).origin) return error("Yêu cầu không hợp lệ.", 403);
  const user = await getChatGPTUser();
  const userId = user?.userId ?? (process.env.NODE_ENV === "development" ? "local-demo" : null);
  if (!userId) return error("Vui lòng đăng nhập lại.", 401);

  const now = Date.now();
  const bucket = runRate.get(userId);
  if (!bucket || bucket.reset <= now) runRate.set(userId, { count: 1, reset: now + 60000 });
  else if (bucket.count >= 30) return error("Bạn đã gửi quá nhiều lần. Hãy thử lại sau.", 429);
  else bucket.count++;

  const payload = parseAssessmentInput(await request.json().catch(() => null));
  if (!payload) return error("Nội dung bài nộp không hợp lệ.");
  const lesson = findTrustedLesson(payload.exerciseId);
  if (!lesson) return error("Không tìm thấy bài tập.", 404);
  if (payload.language && payload.language !== lesson.language) return error("Ngôn ngữ không khớp bài tập.", 400);
  if (lesson.kind === "program" && lesson.language === "sql") return error("SQL chạy trong môi trường SQLite của trình duyệt.", 501);

  try {
    const result = await executeAssessment(lesson, payload.sourceCode, "run");
    return Response.json(result, { headers });
  } catch (issue) {
    if (issue instanceof Error && /Judge timeout|Judge0|thời gian/.test(issue.message)) {
      return error(issue.message, 504);
    }
    return error("Không thể chạy code lúc này.", 502);
  }
}
