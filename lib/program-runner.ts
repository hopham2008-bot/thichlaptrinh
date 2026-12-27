import type { ProgramLesson, ProgramCase } from "./curriculum";
import type { RunResult } from "./runner";

export type ProgramRun = RunResult & { completed?: Record<string, string> };

function runSql(code: string, tests: ProgramCase[]): Promise<ProgramRun> {
  return new Promise((resolve) => {
    const worker = new Worker("/lab/sql-execute.js");
    const finish = (result: ProgramRun) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = setTimeout(() => finish({ rows: [], output: "", error: "SQL chạy quá 5 giây." }), 5000);
    worker.onmessage = (event: MessageEvent<ProgramRun>) => finish(event.data);
    worker.onerror = () => finish({ rows: [], output: "", error: "Không tải được môi trường SQLite." });
    worker.postMessage({ code, tests });
  });
}

export async function runProgram(lesson: ProgramLesson, code: string, mode: "sample" | "submit"): Promise<ProgramRun> {
  if (!code.trim() || code.length > 10000) return { rows: [], output: "", error: "Nhập từ 1 đến 10.000 ký tự code." };
  if (lesson.language === "sql" && mode === "sample") return runSql(code, lesson.tests.slice(0, 1));
  try {
    const response = await fetch(mode === "submit" ? "/api/code/submit" : "/api/code/run", {
      method: "POST", headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(50000),
      body: JSON.stringify({ exerciseId: lesson.id, lessonId: lesson.id, language: lesson.language, sourceCode: code, code, mode }),
    });
    const result = await response.json() as ProgramRun;
    if (!response.ok) return { rows: [], output: "", error: result.error || "Máy chủ chấm bài chưa phản hồi." };
    return result;
  } catch {
    return { rows: [], output: "", error: "Không kết nối được máy chủ chấm bài." };
  }
}
