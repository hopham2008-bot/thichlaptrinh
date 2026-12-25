import { getChatGPTUser } from "../../chatgpt-auth";
import { getSubmissionHistory } from "../../../lib/assessment-db";

export const dynamic = "force-dynamic";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const user = await getChatGPTUser();
  const userId = user?.userId ?? (process.env.NODE_ENV === "development" ? "local-demo" : null);
  if (!userId) return Response.json({ error: "Vui lòng đăng nhập lại." }, { status: 401, headers });
  try {
    const items = await getSubmissionHistory(userId);
    return Response.json({ items }, { headers });
  } catch {
    return Response.json({ error: "Không tải được lịch sử nộp bài." }, { status: 503, headers });
  }
}
