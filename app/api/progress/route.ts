import { getChatGPTUser } from "../../chatgpt-auth";
import { completeLesson } from "../../../db/progress";
import { lessons } from "../../../lib/curriculum";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      request.headers.get("origin") !== new URL(request.url).origin) {
    return Response.json({ error: "Yêu cầu không hợp lệ." }, { status: 403, headers });
  }
  const user = await getChatGPTUser();
  const userId = user?.userId ?? (process.env.NODE_ENV === "development" ? "local-demo" : null);
  if (!userId) return Response.json({ error: "Vui lòng đăng nhập lại." }, { status: 401, headers });
  const payload = await request.json().catch(() => null) as { lessonId?: unknown; passed?: unknown } | null;
  const lesson = lessons.find(({ id }) => id === payload?.lessonId);
  if (!lesson || lesson.kind !== "program" || lesson.language !== "sql" || payload?.passed !== lesson.tests.length) {
    return Response.json({ error: "Bài tập chưa vượt qua đủ test." }, { status: 400, headers });
  }
  try {
    return Response.json({ completed: await completeLesson(userId, lesson.id) }, { headers });
  } catch {
    return Response.json({ error: "Chưa lưu được tiến độ. Hãy thử nộp lại." }, { status: 503, headers });
  }
}
