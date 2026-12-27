import type { Case, CourseLanguage, Lesson, PracticeLesson, ProgramCase } from "./curriculum";

export type JudgeVerdict =
  | "Accepted"
  | "Wrong Answer"
  | "Compilation Error"
  | "Runtime Error"
  | "Time Limit Exceeded"
  | "Memory Limit Exceeded"
  | "Internal Judge Error";

export type JudgeTestResult = {
  pass: boolean;
  actual: string;
  expected: string;
  verdict: JudgeVerdict;
  runtimeMs?: number;
  memoryKb?: number;
};

export type JudgeSubmission = {
  status: JudgeVerdict;
  score: number;
  passed: number;
  total: number;
  rows: JudgeTestResult[];
  output: string;
  error?: string;
  runtimeMs?: number;
  memoryKb?: number;
};

export const judgeLanguageIds: Partial<Record<CourseLanguage, number>> = {
  c: 50,
  cpp: 54,
  csharp: 51,
  objectivec: 79,
  pascal: 67,
  python: 71,
  javascript: 63,
};

export function normalizeJudgeOutput(value: string | null | undefined) {
  return (value ?? "").replace(/\r\n/g, "\n").trimEnd();
}

export function mapJudgeVerdict(statusId: number): JudgeVerdict {
  if (statusId === 3) return "Accepted";
  if (statusId === 6) return "Compilation Error";
  if (statusId === 5) return "Time Limit Exceeded";
  if ([7, 8, 9, 10, 11, 12, 13].includes(statusId)) {
    return statusId === 13 ? "Memory Limit Exceeded" : "Runtime Error";
  }
  return "Internal Judge Error";
}

function jsonLiteral(value: unknown) {
  return JSON.stringify(value);
}

export function buildHarness(lesson: PracticeLesson, sourceCode: string, test: Case) {
  if (lesson.language === "python") {
    return `${sourceCode.trimEnd()}\n\nimport json\nprint(json.dumps(${lesson.fn}(*json.loads(${JSON.stringify(jsonLiteral(test.args))})), ensure_ascii=False, separators=(',', ':')))`;
  }
  return `${sourceCode.trimEnd()}\nconsole.log(JSON.stringify(${lesson.fn}(${test.args.map(jsonLiteral).join(", ")})));`;
}

export function getOfficialCases(lesson: Lesson, mode: "run" | "submit") {
  return mode === "run" ? lesson.tests.slice(0, 1) : lesson.tests;
}

export function validateSubmissionPayload(payload: unknown) {
  if (!payload || typeof payload !== "object") return null;
  const value = payload as Record<string, unknown>;
  if ("tests" in value || "expected" in value || "officialTests" in value ||
      "judgeConfig" in value || "score" in value || "passed" in value || "completed" in value) return null;
  const exerciseId = value.exerciseId ?? value.lessonId;
  if (typeof exerciseId !== "string" || typeof value.sourceCode !== "string") return null;
  if (!value.sourceCode.trim() || value.sourceCode.length > 10000) return null;
  return {
    exerciseId,
    sourceCode: value.sourceCode,
    language: typeof value.language === "string" ? value.language : null,
  };
}

type JudgeApiResult = {
  token?: string;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  status?: { id: number; description: string };
  time?: string | null;
  memory?: number | null;
};

export async function submitToJudge0(
  baseUrl: string,
  apiKey: string | undefined,
  apiHost: string | undefined,
  submissions: Array<{ languageId: number; sourceCode: string; stdin?: string }>,
): Promise<JudgeApiResult[]> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) headers["X-RapidAPI-Key"] = apiKey;
  if (apiHost) headers["X-RapidAPI-Host"] = apiHost;

  const created = await fetch(`${baseUrl.replace(/\/$/, "")}/submissions/batch?base64_encoded=false`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      submissions: submissions.map((item) => ({
        language_id: item.languageId,
        source_code: item.sourceCode,
        stdin: item.stdin ?? "",
        cpu_time_limit: 2,
        wall_time_limit: 5,
        memory_limit: 128000,
        max_processes_and_threads: 32,
        enable_network: false,
        enable_per_process_and_thread_time_limit: true,
      })),
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!created.ok) throw new Error(`Judge0 rejected submission (HTTP ${created.status}).`);
  const tokens = await created.json() as Array<{ token?: string }>;
  if (tokens.length !== submissions.length || tokens.some((item) => !item.token)) {
    throw new Error("Judge0 did not create every test submission.");
  }

  const tokenList = tokens.map((item) => item.token).join(",");
  for (let attempt = 0; attempt < 24; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, attempt < 8 ? 500 : 850));
    const response = await fetch(
      `${baseUrl.replace(/\/$/, "")}/submissions/batch?tokens=${encodeURIComponent(tokenList)}&base64_encoded=false`,
      { headers, signal: AbortSignal.timeout(10000) },
    );
    if (!response.ok) throw new Error(`Judge0 result request failed (HTTP ${response.status}).`);
    const payload = await response.json() as { submissions?: JudgeApiResult[] };
    const results = payload.submissions;
    if (!results || results.length !== submissions.length) throw new Error("Judge0 returned incomplete results.");
    if (results.every((item) => item.status && item.status.id > 2)) return results;
  }
  throw new Error("Judge timeout");
}

export function gradeJudgeResults(
  lesson: Lesson,
  cases: Array<Case | ProgramCase>,
  results: JudgeApiResult[],
): JudgeSubmission {
  if (cases.length === 0 || results.length !== cases.length) {
    return { status: "Internal Judge Error", score: 0, passed: 0, total: cases.length,
      rows: [], output: "", error: "Máy chủ chấm bài trả về thiếu kết quả. Hãy thử lại." };
  }
  let passed = 0;
  const rows: JudgeTestResult[] = results.map((result, index) => {
    const statusId = result.status?.id ?? 0;
    let verdict = mapJudgeVerdict(statusId);
    const actual = normalizeJudgeOutput(result.stdout);
    const expected = lesson.kind === "program"
      ? normalizeJudgeOutput((cases[index] as ProgramCase).expected)
      : normalizeJudgeOutput(JSON.stringify((cases[index] as Case).expected));

    if (verdict === "Accepted" && actual !== expected) verdict = "Wrong Answer";
    if (verdict === "Accepted") passed++;

    let runtimeMs: number | undefined;
    if (result.time) {
      const seconds = Number(result.time);
      if (Number.isFinite(seconds)) runtimeMs = Math.round(seconds * 1000);
    }
    return {
      pass: verdict === "Accepted",
      actual,
      expected,
      verdict,
      runtimeMs,
      memoryKb: typeof result.memory === "number" ? result.memory : undefined,
    };
  });

  const total = rows.length;
  const score = total === 0 ? 0 : Math.round((passed / total) * 100);
  const firstFailed = rows.find((row) => !row.pass);
  const status: JudgeVerdict = passed === total
    ? "Accepted"
    : firstFailed?.verdict === "Accepted" || !firstFailed
      ? "Wrong Answer"
      : firstFailed.verdict;
  const judgeError = status === "Compilation Error" || status === "Runtime Error"
    ? results.find((_, index) => rows[index].verdict === status)?.compile_output
      ?? results.find((_, index) => rows[index].verdict === status)?.stderr
      ?? results.find((_, index) => rows[index].verdict === status)?.message
      ?? undefined
    : undefined;

  const maxRuntime = rows.reduce((max, row) => Math.max(max, row.runtimeMs ?? 0), 0);
  const maxMemory = rows.reduce((max, row) => Math.max(max, row.memoryKb ?? 0), 0);
  return {
    status,
    score,
    passed,
    total,
    rows,
    output: rows[0]?.actual ?? "",
    error: judgeError,
    runtimeMs: maxRuntime || undefined,
    memoryKb: maxMemory || undefined,
  };
}
