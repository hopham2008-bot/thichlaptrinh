import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { completeLesson } from "../../../db/progress";
import { lessons, type ProgramLesson } from "../../../lib/curriculum";

export const dynamic = "force-dynamic";

type ProviderResult = {
  status?: string; stdout?: string | null; stderr?: string | null;
  exception?: string | null; error?: string | null;
};
type JudgeResult = { token?: string; stdout?: string | null; stderr?: string | null; compile_output?: string | null; message?: string | null; status?: { id: number; description: string } };
const judgeLanguages = { c: 103, cpp: 105, csharp: 51, objectivec: 79, pascal: 67 } as const;

async function runJudge0(lesson: ProgramLesson, code: string, tests: ProgramLesson["tests"]) {
  if (lesson.language === "sql") throw new Error("SQL chạy trong trình duyệt.");
  const languageId = judgeLanguages[lesson.language];
  const createdResponse = await fetch("https://ce.judge0.com/submissions/batch?base64_encoded=false", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ submissions: tests.map(({ input }) => ({ language_id: languageId, source_code: code, stdin: input, cpu_time_limit: 2, wall_time_limit: 5 })) }),
    signal: AbortSignal.timeout(10000),
  });
  if (!createdResponse.ok) throw new Error("Judge0 chưa nhận được bài (HTTP " + createdResponse.status + ").");
  const created = await createdResponse.json() as Array<{ token?: string }>;
  if (created.length !== tests.length || created.some((item) => !item.token)) throw new Error("Judge0 chưa tạo đủ bộ test.");
  const tokens = created.map((item) => item.token).join(",");
  for (let attempt = 0; attempt < 24; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 850));
    const response = await fetch("https://ce.judge0.com/submissions/batch?tokens=" + tokens + "&base64_encoded=false", { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Không lấy được kết quả từ Judge0.");
    const payload = await response.json() as { submissions?: JudgeResult[] };
    const results = payload.submissions;
    if (!results || results.length !== tests.length) throw new Error("Judge0 trả về thiếu kết quả test.");
    if (results.some((item) => !item.status || item.status.id <= 2)) continue;
    const failure = results.find((item) => item.status?.id !== 3);
    if (failure) return { results, error: failure.compile_output || failure.stderr || failure.message || failure.status?.description || "Chạy code thất bại." };
    return { results };
  }
  throw new Error("Judge0 chạy quá lâu. Hãy thử lại.");
}

function normalize(value: string) {
  return value.replace(/\r\n/g, "\n").trimEnd();
}

export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  if (request.headers.get("sec-fetch-site") === "cross-site" || request.headers.get("origin") !== new URL(request.url).origin) {
    return Response.json({ error: "Yêu cầu không hợp lệ." }, { status: 403, headers });
  }
  const user = await getChatGPTUser();
  const userId = user?.userId ?? (process.env.NODE_ENV === "development" ? "local-demo" : null);
  if (!userId) return Response.json({ error: "Vui lòng đăng nhập lại." }, { status: 401, headers });
  const body = await request.json().catch(() => null) as { lessonId?: unknown; code?: unknown; mode?: unknown } | null;
  const lesson = lessons.find((item): item is ProgramLesson => item.id === body?.lessonId && item.kind === "program");
  if (!lesson || lesson.language === "sql" || typeof body?.code !== "string" || !body.code.trim() || body.code.length > 10000 || !["sample", "submit"].includes(String(body.mode))) {
    return Response.json({ error: "Bài tập hoặc mã nguồn không hợp lệ." }, { status: 400, headers });
  }
  const apiKey = env.ONECOMPILER_API_KEY;
  const tests = body.mode === "sample" ? lesson.tests.slice(0, 1) : lesson.tests;
  try {
    let output: string[];
    if (apiKey) {
      const response = await fetch("https://api.onecompiler.org/v1/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
        body: JSON.stringify({ language: lesson.language, stdin: tests.map(({ input }) => input), files: [{ name: lesson.filename, content: body.code }] }),
        signal: AbortSignal.timeout(25000),
      });
      if (!response.ok) throw new Error("Dịch vụ biên dịch chưa phản hồi (HTTP " + response.status + ").");
      const payload = await response.json() as ProviderResult | ProviderResult[];
      const results = Array.isArray(payload) ? payload : [payload];
      if (results.length !== tests.length) throw new Error("Dịch vụ biên dịch trả về thiếu kết quả test.");
      const failure = results.find((item) => item.status !== "success" || item.error || item.exception || item.stderr);
      if (failure) return Response.json({ rows: [], output: failure.stdout ?? "", error: failure.exception || failure.error || failure.stderr || "Chạy code thất bại." }, { headers });
      output = results.map((item) => item.stdout ?? "");
    } else {
      const judged = await runJudge0(lesson, body.code, tests);
      if (judged.error) return Response.json({ rows: [], output: judged.results[0]?.stdout ?? "", error: judged.error }, { headers });
      output = judged.results.map((item) => item.stdout ?? "");
    }
    const rows = output.map((item, index) => ({ pass: normalize(item) === normalize(tests[index].expected), actual: normalize(item) }));
    const result: { rows: typeof rows; output: string; completed?: Record<string, string> } = { rows, output: output[0] ?? "" };
    if (body.mode === "submit" && rows.every(({ pass }) => pass)) result.completed = await completeLesson(userId, lesson.id);
    return Response.json(result, { headers });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Không chạy được code lúc này." }, { status: 502, headers });
  }
}
