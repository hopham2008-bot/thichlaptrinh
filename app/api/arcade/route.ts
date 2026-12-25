import { getChatGPTUser } from "../../chatgpt-auth";
import { readArcadeProgress, saveArcadeProgress } from "../../../db/arcade";
import { levels } from "../../../lib/arcade/levels";
import { runGame } from "../../../lib/arcade/interpreter";
import { rating } from "../../../lib/arcade/engine";
import { isUnlocked } from "../../../lib/arcade/progress";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const fail = (error: string, status: number) => Response.json({ error }, { status, headers });
async function identity() {
  return (await getChatGPTUser())?.userId ?? (process.env.NODE_ENV === "development" ? "local-demo" : null);
}
export async function GET() {
  const userId = await identity(); if (!userId) return fail("Vui lòng đăng nhập lại.", 401);
  try { return Response.json({ progress: await readArcadeProgress(userId) }, { headers }); }
  catch { return fail("Chưa tải được tiến độ game. Hãy thử lại.", 503); }
}
export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site" || request.headers.get("origin") !== new URL(request.url).origin) return fail("Yêu cầu không hợp lệ.", 403);
  const userId = await identity(); if (!userId) return fail("Vui lòng đăng nhập lại.", 401);
  const payload = await request.json().catch(() => null) as { levelId?: unknown; code?: unknown } | null;
  const level = levels.find(item => item.id === payload?.levelId);
  if (!level || typeof payload?.code !== "string" || payload.code.length > 10000) return fail("Màn chơi hoặc code không hợp lệ.", 400);
  try {
    const progress = await readArcadeProgress(userId);
    if (!isUnlocked(progress, level.id)) return fail("Hãy hoàn thành màn trước để mở khóa.", 403);
    // Replay the actual restricted program. Never trust client stars, XP or positions.
    const result = runGame(level, payload.code);
    if (result.error || !result.state.won) return fail(result.error || "Robot chưa hoàn thành nhiệm vụ.", 400);
    return Response.json({ progress: await saveArcadeProgress(userId, level.id, result.state.steps, rating(level, result.state)) }, { headers });
  } catch { return fail("Chưa lưu được thành tích. Bạn có thể bấm lưu lại.", 503); }
}
