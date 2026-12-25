"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { ArrowLeft, Check, Gamepad2, KeyRound, LockKeyhole, Play, RotateCcw, Sparkles, Star, Trophy } from "lucide-react";
import { levels, type Level } from "../lib/arcade/levels";
import { initialState, position, rating, referenceSteps, totalStars, type State } from "../lib/arcade/engine";
import { execute, type Frame } from "../lib/arcade/interpreter";
import { badges, isUnlocked, progressStore, totalXP, type ArcadeProgress } from "../lib/arcade/progress";

export type ArcadeEditorProps = { code: string; setCode: (value: string) => void; readOnly: boolean; onRun: () => void; activeLine?: number };
type Props = { EditorComponent: ComponentType<ArcadeEditorProps>; onLesson: (id: string) => void; openAIEnabled: boolean; localAIEnabled: boolean; requestedLevel?: number };
function Robot({ direction = "Right" }: { direction?: string }) {
  return <svg className={"pixel-robot facing-" + direction.toLowerCase()} viewBox="0 0 32 36" role="img" aria-label={"Robot nhìn " + direction} shapeRendering="crispEdges">
    <path fill="#6886f0" d="M14 0h4v5h-4zM6 6h20v16H6zM9 24h14v7H9zM3 25h4v7H3zM25 25h4v7h-4zM9 32h6v4H9zM18 32h6v4h-6z" />
    <path fill="#bcecff" d="M9 9h14v9H9zM12 24h8v3h-8z" /><path fill="#0e1424" d="M11 11h3v4h-3zM18 11h3v4h-3z" /><path fill="#f5cf6d" d="M14 0h4v2h-4zM13 19h6v2h-6z" />
  </svg>;
}
export function CodingArcade(props: Props) {
  const [screen, setScreen] = useState<"intro" | "levels" | "game">(props.requestedLevel ? "levels" : "intro");
  const [levelId, setLevelId] = useState(props.requestedLevel ?? 1);
  const [progress, setProgress] = useState<ArcadeProgress>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    progressStore.read(controller.signal).then(data => { setProgress(data); setLoadError(""); })
      .catch(error => { if (!controller.signal.aborted) setLoadError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);
  const save = useCallback(async (id: number, code: string) => {
    const data = await progressStore.save(id, code); setProgress(data); return data;
  }, []);
  const level = levels.find(item => item.id === levelId)!;
  const open = (id: number) => { if (!loading && isUnlocked(progress, id)) { setLevelId(id); setScreen("game"); } };
  return <section className="arcade" aria-label="Coding Arcade">
    <header className="arcade-top"><span><Gamepad2 size={20} /> CODING ARCADE</span><span className="arcade-xp"><Trophy size={17} /> {totalXP(progress)} XP</span></header>
    {loadError && <p role="alert" className="arcade-alert">{loadError} <button onClick={() => { setLoading(true); setRetry(n => n + 1); }}>Tải lại tiến độ</button></p>}
    {screen === "intro" && <>
      <div className="arcade-hero"><div><p className="arcade-eyebrow">LEARN. CODE. ESCAPE.</p><h1>CODE<br /><span>ESCAPE</span></h1><p className="arcade-tagline">Escape the Maze with Code</p><p>Viết lệnh. Đánh thức robot. Mỗi mê cung là một bài toán chờ bạn giải.</p><button className="arcade-primary" onClick={() => setScreen("levels")}><Play size={18} /> Play Now</button></div><div className="arcade-hero-art"><span className="orbit-star">✦</span><Robot /><span className="pixel-floor" /></div></div>
      <div className="arcade-stats"><div><strong>{progress.length}/10</strong><span>Màn đã hoàn thành</span></div><div><strong>{totalXP(progress)}</strong><span>XP tích lũy</span></div><div><strong>{progress.reduce((n, item) => n + item.stars, 0)}/30</strong><span>Sao đạt được</span></div></div>
      <label className="arcade-progress">Hành trình thoát mê cung <progress max={10} value={progress.length} /></label>
      <h2>Bộ sưu tập huy hiệu</h2><div className="arcade-badges">{badges(progress).map(badge => <div key={badge.name} className={badge.earned ? "earned" : ""}><Trophy size={22} /><strong>{badge.name}</strong><small>{badge.description}</small><span>{badge.earned ? "Đã đạt" : "Chưa đạt"}</span></div>)}</div>
      <div className="arcade-coming"><Gamepad2 /><div><h3>Thêm thế giới, thêm thử thách</h3><p>Khu vực dành cho mini game tiếp theo. Chưa có trò chơi khác.</p></div></div>
    </>}
    {screen === "levels" && <>
      <button className="arcade-text-button" onClick={() => setScreen("intro")}><ArrowLeft size={16} /> Về Arcade</button>
      <h1>Chọn hành trình</h1><p>10 mê cung, từ lệnh đầu tiên đến đường đi tối ưu. Hoàn thành màn trước để mở màn tiếp theo.</p>
      {props.requestedLevel && <p className="arcade-notice">Bài học gợi ý Level {props.requestedLevel}. {isUnlocked(progress, props.requestedLevel) ? "Bạn đã có thể bắt đầu." : "Hãy hoàn thành các màn trước để mở khóa."}</p>}
      {loading && <p role="status">Đang tải tiến độ tài khoản…</p>}
      <div className="arcade-levels">{levels.map(item => {
        const record = progress.find(entry => entry.levelId === item.id), unlocked = !loading && isUnlocked(progress, item.id);
        return <button key={item.id} className={"arcade-level " + (record ? "complete" : "")} disabled={!unlocked} onClick={() => open(item.id)}>
          <div><span className="level-number">{String(item.id).padStart(2, "0")}</span>{record ? <Check size={20} /> : !unlocked ? <LockKeyhole size={18} /> : <Play size={18} />}</div>
          <h3>{item.name}</h3><p>{item.concept}</p><span className="arcade-difficulty">{item.difficulty}</span><span className="arcade-stars" aria-label={`${record?.stars ?? 0} sao`}>{[1, 2, 3].map(n => <Star key={n} size={16} fill={n <= (record?.stars ?? 0) ? "currentColor" : "none"} />)}</span>
          {record && <small>Kỷ lục: {record.bestSteps} bước</small>}
        </button>;
      })}</div>
    </>}
    {screen === "game" && <EscapeGame key={level.id} {...props} level={level} onBack={() => setScreen("levels")} save={save}
      nextUnlocked={isUnlocked(progress, level.id + 1)} onNext={() => open(level.id + 1)} />}
  </section>;
}

function EscapeGame({ level, EditorComponent, onLesson, onBack, save, onNext, nextUnlocked, openAIEnabled, localAIEnabled }: Props & {
  level: Level; onBack: () => void; save: (id: number, code: string) => Promise<ArcadeProgress>; onNext: () => void; nextUnlocked: boolean;
}) {
  const [code, setCode] = useState(level.starter);
  const [state, setState] = useState(() => initialState(level));
  const [phase, setPhase] = useState<"idle" | "paused" | "running" | "won" | "error" | "ended">("idle");
  const [line, setLine] = useState<number>();
  const [error, setError] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [hint, setHint] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [speed, setSpeed] = useState(400);
  const [saved, setSaved] = useState("");
  const [saveBusy, setSaveBusy] = useState(false);
  const [answer, setAnswer] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const iterator = useRef<Generator<Frame, State> | null>(null);
  const active = useRef(true);
  const aiController = useRef<AbortController | null>(null);
  useEffect(() => {
    active.current = true;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches); update(); media.addEventListener("change", update);
    return () => { active.current = false; iterator.current = null; aiController.current?.abort(); media.removeEventListener("change", update); };
  }, []);
  const saveWin = useCallback(async () => {
    setSaveBusy(true); setSaved("Đang xác minh và lưu thành tích…");
    try { await save(level.id, code); if (active.current) setSaved("Đã lưu vào tài khoản. XP chỉ tính theo thành tích tốt nhất."); }
    catch (issue) { if (active.current) setSaved(issue instanceof Error ? issue.message : "Chưa lưu được. Hãy thử lại."); }
    finally { if (active.current) setSaveBusy(false); }
  }, [code, level.id, save]);
  const advance = useCallback(() => {
    if (!iterator.current) iterator.current = execute(level, code);
    try {
      const result = iterator.current.next();
      if (result.done) { setPhase("ended"); iterator.current = null; setLogs(items => [...items, "Chương trình đã kết thúc nhưng robot chưa hoàn thành nhiệm vụ. Hãy sửa code rồi Reset."]); return; }
      const frame = result.value; setState(frame.state); setLine(frame.line);
      setLogs(items => [...items, `Bước ${frame.state.steps} · dòng ${frame.line}: ${frame.state.event}`].slice(-100));
      if (frame.state.won) { setPhase("won"); iterator.current = null; void saveWin(); }
    } catch (issue) {
      const message = issue instanceof Error ? issue.message : "Không thực thi được code.";
      setError(message); setPhase("error"); iterator.current = null; setLogs(items => [...items, message]);
    }
  }, [code, level, saveWin]);
  useEffect(() => {
    if (phase !== "running") return;
    const timer = setTimeout(advance, reduced ? 100 : speed);
    return () => clearTimeout(timer);
  }, [phase, state, advance, speed, reduced]);
  function reset() { iterator.current = null; setState(initialState(level)); setPhase("idle"); setLine(undefined); setError(""); setLogs([]); setSaved(""); setAnswer(""); }
  function run() { if (phase === "running") { setPhase("paused"); return; } if (["won", "error", "ended"].includes(phase)) reset(); setPhase("running"); }
  function step() { if (["won", "error", "ended"].includes(phase)) reset(); setPhase("paused"); advance(); }
  async function askAI() {
    setAiBusy(true); setAnswer(""); const controller = new AbortController(); aiController.current = controller;
    const timeout = setTimeout(() => controller.abort(), 95000);
    try {
      let local = false;
      if (localAIEnabled) { const status = await fetch("/__local-ai/status", { signal: controller.signal }); local = Boolean((await status.json() as { available?: boolean }).available); }
      if (!local && !openAIEnabled) { setAnswer("MewCode AI chưa sẵn sàng. Bạn vẫn có đủ ba mức Hint bên dưới để tự giải màn này."); return; }
      const response = await fetch(local ? "/__local-ai/review" : "/api/ai/explain", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ language: "javascript", code, arcadeLevelId: level.id, exercise: level.mission,
          question: `Gợi ý mức ${Math.max(1, hint)} cho Code Escape: ${level.name}. Không đưa chương trình lời giải hoàn chỉnh.`,
          diagnostics: (`Robot tại (${state.x},${state.y}); ${state.steps} bước; ${state.stars.length}/${totalStars(level)} sao; chìa khóa=${state.key}. ${error || state.event}`).slice(0, 1600), hint: level.hints[Math.max(0, hint - 1)] }),
      });
      const data = await response.json() as { answer?: string; error?: string }; if (!response.ok || !data.answer) throw new Error(data.error || "MewCode AI chưa phản hồi.");
      if (active.current) setAnswer(data.answer);
    } catch (issue) { if (active.current) setAnswer((issue instanceof Error ? issue.message : "Không kết nối được AI.") + " Bạn vẫn có thể dùng Hint."); }
    finally { clearTimeout(timeout); if (active.current) setAiBusy(false); }
  }
  const locked = phase === "running" || phase === "paused";
  const boardStyle = { "--cols": level.map[0].length, "--rows": level.map.length } as React.CSSProperties;
  return <>
    <button className="arcade-text-button" onClick={onBack}><ArrowLeft size={16} /> Chọn level</button>
    <div className="escape-heading"><div><p className="arcade-eyebrow">LEVEL {String(level.id).padStart(2, "0")} / 10 · {level.difficulty}</p><h1>{level.name}</h1><p>{level.mission}</p></div><span className="arcade-concept">{level.concept}</span></div>
    <div className="escape-layout">
      <section className="escape-board-panel" aria-label="Mê cung">
        <div className="escape-hud"><span>{state.steps}/{level.maxSteps} bước</span><span><Star size={16} /> {state.stars.length}/{totalStars(level)}</span><span><KeyRound size={16} /> {state.key ? "Đã có" : "Chưa có"}</span></div>
        <div className={"maze " + (reduced ? "no-motion " : "") + (phase === "error" ? "maze-collision" : "") + (state.won ? "maze-won" : "")} style={boardStyle} role="img" aria-label={`Mê cung ${level.name}, robot ở cột ${state.x}, hàng ${state.y}`}>
          {level.map.flatMap((row, y) => [...row].map((tile, x) => <div key={`${x},${y}`} className={"maze-cell tile-" + (tile === "#" ? "wall" : tile === "G" ? "goal" : "floor")}>
            {tile === "G" && <span className="maze-exit">EXIT</span>}
            {tile === "*" && !state.stars.includes(position(x, y)) && <Star className="maze-item" fill="currentColor" />}
            {tile === "K" && !state.key && <KeyRound className="maze-item" />}
            {tile === "D" && <span className={"maze-door " + (state.key ? "unlocked" : "")}><LockKeyhole /></span>}
            {tile === "S" && <span className="maze-start">S</span>}
          </div>))}
          <div className="maze-robot" style={{ left: `${state.x * 100 / level.map[0].length}%`, top: `${state.y * 100 / level.map.length}%` }}><Robot direction={state.facing} /></div>
        </div>
        <p className="escape-event" role="status" key={`${state.steps}-${phase}`}>{phase === "error" ? "Va chạm hoặc lỗi chương trình" : state.event}</p>
        <p className="arcade-muted">3 sao: ≤ {referenceSteps(level)} bước · 2 sao: ≤ {Math.ceil(referenceSteps(level) * 1.5)} bước · 1 sao: hoàn thành trong giới hạn.</p>
        <label className="arcade-motion"><input type="checkbox" checked={reduced} onChange={e => setReduced(e.target.checked)} /> Giảm chuyển động</label>
        <label className="arcade-motion">Tốc độ <select value={speed} onChange={e => setSpeed(Number(e.target.value))}><option value={700}>Chậm</option><option value={400}>Vừa</option><option value={180}>Nhanh</option></select></label>
        {state.won && <div className="escape-victory" role="status"><Trophy size={32} /><h2>ESCAPED!</h2><p>{rating(level, state)} sao · {state.steps} bước</p><p>{saved}</p><button disabled={saveBusy} onClick={() => void saveWin()}>Lưu lại thành tích</button>{level.id < 10 && <button className="arcade-primary" disabled={!nextUnlocked || saveBusy} onClick={onNext}>Màn tiếp theo</button>}{level.id === 10 && <p>Bạn đã hoàn thành cả hành trình!</p>}</div>}
      </section>
      <section className="escape-code-panel" aria-label="Lập trình robot">
        <div className="escape-editor-label"><span>robot.js</span><span>JavaScript giới hạn</span></div>
        <EditorComponent code={code} setCode={value => { setCode(value); reset(); }} readOnly={locked || saveBusy} onRun={run} activeLine={line} />
        <div className="escape-controls"><button className="arcade-primary" disabled={saveBusy} onClick={run}><Play size={16} /> {phase === "running" ? "Pause" : "Run Code"}</button><button disabled={phase === "running" || saveBusy} onClick={step}>Step-by-Step</button><button disabled={saveBusy} onClick={reset}><RotateCcw size={16} /> Reset</button><button onClick={() => setHint(n => Math.min(3, n + 1))}>Hint {hint}/3</button></div>
        <p className="arcade-muted">{line ? `Dòng đang thực thi: ${line}. ` : ""}Reset giữ code; sửa code để bắt đầu lượt mới. Ctrl/⌘ + Enter để chạy.</p>
        <div className="escape-console" aria-live="polite"><h3>Console Output</h3><pre>{logs.join("\n") || "Sẵn sàng nhận lệnh. Robot bắt đầu nhìn sang phải."}</pre>{error && <p role="alert">{error}</p>}</div>
        <details className="escape-api"><summary>API & cú pháp hỗ trợ</summary><p>{level.instructions}</p><ul><li>moveUp/Down/Left/Right(): đi một ô theo hướng tuyệt đối và nhìn theo hướng đó. Va tường/cửa khóa sẽ dừng chương trình.</li><li>isWallAhead(): true nếu ô phía robot đang nhìn bị chặn. isWallUp/Down/Left/Right(): kiểm tra hướng tuyệt đối.</li><li>hasKey(): đã nhặt K. isAtGoal(): đã ở cổng và đủ vật phẩm.</li><li>let, const, số, boolean, phép tính, so sánh, !, &&, ||, if/else, for, while, break, hàm không tham số. Khối lệnh phải có dấu ngoặc nhọn; lệnh đơn kết thúc bằng ;.</li><li>Không có DOM, network, chuỗi, mảng, đối tượng, thư viện hay JavaScript đầy đủ. Không chạy C/Python. Giới hạn 6.000 thao tác, 24 tầng gọi hàm và số bước của màn.</li></ul></details>
      </section>
    </div>
    <section className="escape-help"><div><h2>Gợi ý, không đi hộ bạn</h2><p>{hint ? level.hints[hint - 1] : "Chọn Hint để mở lần lượt gợi ý khái niệm, nguyên nhân và hướng đi chi tiết."}</p><div className="escape-controls">{[1, 2, 3].map(n => <button key={n} aria-pressed={hint === n} onClick={() => setHint(n)}>Hint {n}</button>)}<button disabled={aiBusy} onClick={() => void askAI()}><Sparkles size={16} /> {aiBusy ? "MewCode AI đang suy nghĩ…" : "Hỏi MewCode AI"}</button><button onClick={() => onLesson(level.lessonId)}>Ôn bài học liên quan</button></div>{answer && <p className="escape-ai-answer" role="status">{answer}</p>}</div></section>
  </>;
}
