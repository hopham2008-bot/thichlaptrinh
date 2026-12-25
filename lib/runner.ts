import type { Case, Language, PracticeLesson } from "./curriculum";

export type ResultRow = { pass: boolean; actual: string };
export type RunResult = {
  rows: ResultRow[];
  output: string;
  error?: string;
  completed?: Record<string, string>;
  persistenceError?: string;
  line?: number;
  status?: "Accepted" | "Wrong Answer" | "Compilation Error" | "Runtime Error" | "Time Limit Exceeded" | "Memory Limit Exceeded" | "Internal Judge Error";
  score?: number;
  passed?: number;
  total?: number;
  runtimeMs?: number;
  memoryKb?: number;
};

const sources = new Map<string, Promise<string>>();
function script(url: string) {
  const cached = sources.get(url);
  if (cached) return cached;
  const downloaded = fetch(url).then((response) => {
    if (!response.ok) throw new Error("Chưa tải được môi trường chạy. Hãy thử lại.");
    return response.text();
  }).catch((error) => {
    sources.delete(url);
    throw error;
  });
  sources.set(url, downloaded);
  return downloaded;
}

// This document runs under an opaque origin. Its blob worker inherits the same
// CSP, so lesson code has no browser storage, DOM access, or network access.
const frameHtml = '<!doctype html><meta charset="utf-8">' +
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'unsafe-eval\' blob:; worker-src blob:; connect-src \'none\';">' +
  '<script>' +
  'addEventListener("message", (event) => {' +
  '  if (event.source !== parent || !event.ports[0]) return;' +
  '  const parentPort = event.ports[0];' +
  '  let worker; let timer; let source;' +
  '  function finish(result) {' +
  '    clearTimeout(timer); if (worker) worker.terminate();' +
  '    if (source) URL.revokeObjectURL(source); parentPort.postMessage(result); parentPort.close();' +
  '  }' +
  '  try {' +
  '    source = URL.createObjectURL(new Blob([event.data.source], { type: "text/javascript" }));' +
  '    worker = new Worker(source);' +
  '    const channel = new MessageChannel();' +
  '    channel.port1.onmessage = (message) => finish(message.data);' +
  '    worker.onerror = () => finish({output:"", rows:[], error:"Môi trường chạy gặp lỗi. Hãy thử lại."});' +
  '    timer = setTimeout(() => finish({output:"", rows:[], error:"Hết thời gian chạy. Hãy kiểm tra điều kiện dừng của vòng lặp."}), 4000);' +
  '    worker.postMessage(event.data.input, [channel.port2]);' +
  '  } catch (error) { finish({output:"", rows:[], error:String(error)}); }' +
  '}, {once:true});' +
  '</script>';

export async function runCode(language: Language, code: string, lesson?: PracticeLesson, tests: Case[] = [], mode: "run" | "submit" = "run"): Promise<RunResult> {
  if (!code.trim() || code.length > 10000) {
    return { rows: [], output: "", error: "Nhập từ 1 đến 10.000 ký tự code." };
  }
  if (lesson) {
    try {
      const response = await fetch(mode === "submit" ? "/api/code/submit" : "/api/code/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exerciseId: lesson.id, lessonId: lesson.id, language, sourceCode: code }),
        signal: AbortSignal.timeout(50000),
      });
      const result = await response.json() as RunResult & { error?: string };
      if (!response.ok) return { rows: [], output: "", error: result.error || "Máy chủ chấm bài chưa phản hồi." };
      return result;
    } catch {
      return { rows: [], output: "", error: "Không kết nối được máy chủ chấm bài an toàn." };
    }
  }
  try {
    const files = language === "python"
      ? ["/lab/skulpt.min.js", "/lab/skulpt-stdlib.js", "/lab/execute.js"]
      : ["/lab/execute.js"];
    const source = (await Promise.all(files.map(script))).join("\n");
    return await new Promise((resolve) => {
      const iframe = document.createElement("iframe");
      iframe.title = "Môi trường chạy code";
      iframe.hidden = true;
      iframe.sandbox.add("allow-scripts");
      iframe.srcdoc = frameHtml;
      const channel = new MessageChannel();
      const finish = (result: RunResult) => {
        window.clearTimeout(timeout);
        channel.port1.close();
        iframe.remove();
        resolve(result);
      };
      const timeout = window.setTimeout(() => finish({
        output: "", rows: [], error: "Môi trường chạy chưa phản hồi. Hãy thử lại.",
      }), 6500);
      channel.port1.onmessage = (event: MessageEvent<RunResult>) => finish(event.data);
      iframe.onload = () => iframe.contentWindow?.postMessage({
        source, input: { language, code, tests },
      }, "*", [channel.port2]);
      document.body.appendChild(iframe);
    });
  } catch (error) {
    return { rows: [], output: "", error: error instanceof Error ? error.message : String(error) };
  }
}
