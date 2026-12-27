"use client";

import { useEffect, useState } from "react";
import { lessons } from "../lib/curriculum";
import type { SubmissionRecord } from "../lib/submission-history";

export function SubmissionHistory({ onRestore }: { onRestore: (item: SubmissionRecord) => void }) {
  const [items, setItems] = useState<SubmissionRecord[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/submissions", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Không tải được lịch sử.");
        const data = await response.json() as { items?: SubmissionRecord[] } | null;
        if (!data || !Array.isArray(data.items)) throw new Error("Dữ liệu không hợp lệ.");
        if (!controller.signal.aborted) { setItems(data.items); setState("ready"); }
      }).catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [attempt]);

  const visible = items.filter(item => !filter || item.exerciseId === filter);
  return <section className="submission-history" aria-labelledby="history-title">
    <h1 id="history-title">Lịch sử nộp bài</h1>
    <p>50 lần nộp gần nhất của tài khoản này. Mở lại code không thay đổi kết quả đã chấm.</p>
    <button type="button" className="button outline" disabled={state === "loading"} onClick={() => { setState("loading"); setAttempt(n => n + 1); }}>Tải lại</button>
    {state === "loading" && <p role="status">Đang tải lịch sử…</p>}
    {state === "error" && <p role="alert">Chưa tải được lịch sử. Hãy kiểm tra kết nối rồi bấm Tải lại.</p>}
    {state === "ready" && <>
      <label className="history-filter">Lọc theo bài học <select value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="">Tất cả bài học</option>
        {Array.from(new Set(items.map(item => item.exerciseId))).map(id => <option key={id} value={id}>{lessons.find(lesson => lesson.id === id)?.title ?? id}</option>)}
      </select></label>
      {!visible.length && <p>{items.length ? "Không có kết quả phù hợp." : "Bạn chưa có bài nộp nào. Hãy hoàn thành một bài và bấm Nộp bài."}</p>}
      {visible.map(item => {
        const lesson = lessons.find(lesson => lesson.id === item.exerciseId);
        return <article className="history-entry" key={item.id}>
          <h2>{lesson?.title ?? item.exerciseId}</h2>
          <p><time dateTime={item.submittedAt}>{new Date(item.submittedAt).toLocaleString("vi-VN")}</time> · {item.language}</p>
          <p><strong>{item.status === "Accepted" ? "Đạt" : item.status}</strong> · {item.score}/100 điểm · {item.passed}/{item.total} test đạt</p>
          {item.sourceCode === null ? <p>Lần nộp cũ này chưa lưu mã nguồn.</p> : <details>
            <summary>Xem code đã nộp</summary>
            <pre className="history-code"><code>{item.sourceCode}</code></pre>
            <button type="button" className="button primary" disabled={!lesson} onClick={() => onRestore(item)}>Mở lại để sửa</button>
            {!lesson && <p>Bài học này không còn trong chương trình hiện tại.</p>}
          </details>}
        </article>;
      })}
    </>}
  </section>;
}
