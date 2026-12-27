"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type UIEvent } from "react";
import {
  ArrowDownRight, ArrowLeft, ArrowRight, BookOpen, Braces, ChartNoAxesColumn, Check, ChevronDown, ChevronRight,
  CircleCheck, CircleHelp, CodeXml, FlaskConical, GraduationCap, Lightbulb, LogOut, Menu, Play,
  RotateCcw, Send, Sparkles, Terminal, X, XCircle, Network, FileCode2,
} from "lucide-react";
import {
  formatCall, formatValue, languageName, lessons, lessonsFor, tracks,
  type Language, type Lesson, type Track,
} from "../lib/curriculum";
import { runCode, type RunResult } from "../lib/runner";
import { askLocalModel, localModelAvailable, reviewCode, sampleCode, type Feedback } from "../lib/review";

type Page = "home" | "languages" | "algorithms" | "coach" | "progress";
type Done = Record<string, string>;
type Seed = { lesson: Lesson; code: string };
type Props = { name: string; signOut: string; openAIEnabled: boolean; initialCompleted: Done; progressError: boolean };
const navigation = [
  { id: "home", label: "Trang chủ", Icon: GraduationCap },
  { id: "languages", label: "Ngôn ngữ lập trình", Icon: BookOpen },
  { id: "algorithms", label: "Thuật toán", Icon: Network },
  { id: "coach", label: "Trợ giảng AI", Icon: Sparkles },
  { id: "progress", label: "Tiến độ của tôi", Icon: ChartNoAxesColumn },
] as const;

export function Workspace({ name, signOut, openAIEnabled, initialCompleted, progressError }: Props) {
  const [page, setPage] = useState<Page>("home");
  const [lesson, setLesson] = useState(lessons[0]);
  const [done, setDone] = useState(initialCompleted);
  const [storageProblem, setStorageProblem] = useState(progressError);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [seed, setSeed] = useState<Seed>();
  const [mobileNav, setMobileNav] = useState(false);
  const [account, setAccount] = useState(false);
  const [expanded, setExpanded] = useState<Track>(lesson.track);
  const info = useRef<HTMLDialogElement>(null);
  const count = lessons.filter(({ id }) => done[id]).length;
  const initials = (name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("") || "CB").toUpperCase();

  function openLesson(next: Lesson) {
    setLesson(next);
    setExpanded(next.track);
    setPage(next.track === "algorithms" ? "algorithms" : "languages");
    setMobileNav(false);
    window.scrollTo(0, 0);
  }

  function navigate(next: Page) {
    if (next === "languages" || next === "algorithms") {
      const track = next === "languages" ? "python" : "algorithms";
      openLesson((next === "algorithms") === (lesson.track === "algorithms") ? lesson : lessonsFor(track)[0]);
      return;
    }
    if (next === "coach" && page !== "coach") setSeed(undefined);
    setPage(next);
    setMobileNav(false);
    window.scrollTo(0, 0);
  }

  const pageLabel = navigation.find((item) => item.id === page)?.label;
  const lessonPage = page === "languages" || page === "algorithms";

  return (
    <div className="shell">
      <header className="topbar">
        <button type="button" className="icon-button menu-button" onClick={() => setMobileNav(!mobileNav)} aria-label="Menu" aria-expanded={mobileNav}><Menu size={22} /></button>
        <button type="button" className="brand" onClick={() => navigate("home")}>
          <img src="/codebuoc.svg" width="36" height="36" alt="" />
          <span>Code<span>Bước</span></span>
        </button>
        <div className="top-divider" />
        <span className="top-caption">Phòng thực hành</span>
        <div className="top-spacer" />
        <div className="profile">
          <button type="button" className="profile-button" aria-expanded={account} onClick={() => setAccount(!account)}>
            <span className="avatar">{initials}</span>
            <span className="profile-name">{name}</span>
            <ChevronDown size={15} />
          </button>
          {account && <div className="profile-menu">
            <button onClick={() => { navigate("progress"); setAccount(false); }}><ChartNoAxesColumn size={17} /> Tiến độ của tôi</button>
            <a href={signOut} target="_top"><LogOut size={17} /> Đăng xuất</a>
          </div>}
        </div>
      </header>

      {mobileNav && <button type="button" className="mobile-backdrop" aria-label="Đóng menu" onClick={() => setMobileNav(false)} />}
      <aside className={"sidebar" + (mobileNav ? " open" : "")}>
        <div className="side-top">
          <p className="section-label">HỌC TẬP</p>
          <nav aria-label="Học tập">
            {navigation.map(({ id, label, Icon }) => <button key={id} type="button" onClick={() => navigate(id)}
              aria-current={page === id ? "page" : undefined} className={"nav-item" + (page === id ? " active" : "")}>
              <Icon size={19} strokeWidth={1.85} /><span>{label}</span>{page === id && <span className="nav-dot" />}
            </button>)}
          </nav>
          {lessonPage && <div className="side-curriculum">
            <p className="section-label">NỘI DUNG KHÓA HỌC</p>
            {(page === "languages" ? ["python", "javascript"] as const : ["algorithms"] as const).map((track) => (
              <div key={track} className="side-track">
                <button type="button" className="track-trigger" aria-expanded={expanded === track} onClick={() => {
                  if (expanded === track) return;
                  openLesson(lessonsFor(track)[0]);
                }}>
                  <span className={"track-mark " + track}>{tracks[track].tag}</span>
                  <span>{tracks[track].name}</span>
                  {expanded === track ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </button>
                {expanded === track && <ul className="side-lessons">
                  {lessonsFor(track).map((item) => <li key={item.id}>
                    <button type="button" className={lesson.id === item.id ? "current" : ""} aria-current={lesson.id === item.id ? "step" : undefined} onClick={() => openLesson(item)}>
                      {done[item.id] ? <CircleCheck size={15} className="done-icon" /> : <span className="lesson-dot" />}
                      <span>{item.title}</span>
                    </button>
                  </li>)}
                </ul>}
              </div>
            ))}
          </div>}
        </div>
        <div className="side-bottom">
          <button type="button" className="side-progress" onClick={() => navigate("progress")}>
            <span className="side-progress-header"><GraduationCap size={18} /><span>Tiến độ học tập</span><ChevronRight size={15} /></span>
            <ProgressBar value={count} max={lessons.length} label="Tổng số bài hoàn thành" />
            <span className="side-progress-count"><strong>{count}/{lessons.length} bài</strong> hoàn thành</span>
          </button>
          <button type="button" className="info-link" onClick={() => info.current?.showModal()}><CircleHelp size={16} /> Về bản thử nghiệm</button>
        </div>
      </aside>

      <main className="main" id="main">
        {page === "home" && <div className="garden">
          <section className="welcome">
            <div>
              <strong>✦ &nbsp; Dành cho người mới bắt đầu</strong>
              <h1>Học lập trình<br />từ <span>con số 0</span></h1>
              <p>Viết code ngay trên trình duyệt, kiểm tra kết quả và nhận gợi ý khi gặp khó.</p>
              <button onClick={() => openLesson(lessons.find(item => !done[item.id]) ?? lessons[0])}>
                {count === lessons.length ? "Ôn tập" : count ? "Tiếp tục học" : "Bắt đầu học"} <ArrowRight size={18} />
              </button>
              <button onClick={() => navigate("coach")}><Sparkles size={17} /> Trợ giảng AI</button>
            </div>
            <img src="/mam.svg" alt="" />
          </section>
          <h2>Lộ trình học</h2>
          <div className="paths">
            {(["python", "javascript", "algorithms"] as const).map(track => {
              const items = lessonsFor(track);
              const finished = items.filter(item => done[item.id]).length;
              return <button key={track} className={track} onClick={() => openLesson(items.find(item => !done[item.id]) ?? items[0])}>
                <span aria-hidden="true"><b>{tracks[track].tag}</b></span>
                <strong>{tracks[track].name}<ArrowRight size={19} /></strong>
                <small>Đã hoàn thành {finished}/{items.length} bài</small>
              </button>;
            })}
          </div>
        </div>}
        {page !== "home" && <div className="breadcrumbs"><span>Phòng thực hành</span><ChevronRight size={14} /><strong>{pageLabel}</strong>
          {lessonPage && <><ChevronRight size={14} /><span>{tracks[lesson.track].name}</span></>}
        </div>}
        {lessonPage && <LessonLab key={lesson.id} lesson={lesson}
          code={drafts[lesson.id] ?? lesson.starter}
          setCode={(code) => setDrafts((current) => ({ ...current, [lesson.id]: code }))}
          completed={Boolean(done[lesson.id])}
          onOpen={openLesson}
          onSaved={(newDone) => { setDone((current) => ({ ...current, ...newDone })); setStorageProblem(false); }}
          onReview={(code) => { setSeed({ lesson, code }); setPage("coach"); window.scrollTo(0, 0); }} />}
        {page === "coach" && <Coach seed={seed} openAIEnabled={openAIEnabled} onBack={(updatedCode) => {
          if (seed && updatedCode !== undefined) setDrafts((current) => ({ ...current, [seed.lesson.id]: updatedCode }));
          openLesson(seed?.lesson ?? lesson);
        }} />}
        {page === "progress" && <ProgressPage done={done} storageProblem={storageProblem} onOpen={openLesson} />}
      </main>

      <dialog ref={info} className="info-dialog" aria-labelledby="about-title">
        <div className="dialog-top"><h2 id="about-title">Về bản thử nghiệm</h2><button className="icon-button" aria-label="Đóng" onClick={() => info.current?.close()}><X size={20} /></button></div>
        <p>CodeBước dành cho sinh viên mới học lập trình và người đi làm học lại nền tảng. Phiên bản này có sáu bài thực hành ngắn.</p>
        <h3>Giả định cần kiểm chứng</h3>
        <ul>
          <li>Người học muốn đọc lý thuyết và sửa code trên cùng một màn hình. Quan sát họ làm bài đầu và ghi lại chỗ phải dừng hoặc rời trang.</li>
          <li>Phản hồi theo test và gợi ý từng bước giúp người học tự sửa lỗi. Đo số người sửa được lỗi sau khi dùng trợ giảng và số lần họ phải chạy lại.</li>
          <li>Tiến độ riêng theo lộ trình đủ hữu ích để người học quay lại. Đo tỷ lệ hoàn thành bài thứ hai trong vòng một tuần.</li>
        </ul>
        <h3>Phạm vi kỹ thuật</h3>
        <p>Kết quả được chấm trong trình duyệt và lưu theo tài khoản ChatGPT. Python chạy phần cú pháp và thư viện mà môi trường Skulpt hỗ trợ. Bản thử nghiệm phù hợp tự luyện, với bộ test hiển thị cho người học.</p>
        <button type="button" className="button primary" onClick={() => info.current?.close()}>Đóng</button>
      </dialog>
    </div>
  );
}

function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  return <div className="meter" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
    <span style={{ width: (value / max * 100) + "%" }} />
  </div>;
}

function Banner({ label, title, description, status, mode = "lesson" }: {
  label: string; title: string; description: string; status?: string; mode?: "lesson" | "coach" | "progress";
}) {
  return <section className={"banner " + mode}>
    <div className="banner-content">
      <p className="banner-kicker"><span />{label}</p>
      <h1>{title}</h1>
      <p className="banner-description">{description}</p>
    </div>
    <div className="banner-decoration" aria-hidden="true">
      <span className="decoration-orbit outer" /><span className="decoration-orbit inner" />
      <span className="decoration-tile">{mode === "lesson" ? <CodeXml size={58} strokeWidth={1.45} /> : mode === "coach" ? <Sparkles size={54} strokeWidth={1.45} /> : <ChartNoAxesColumn size={54} strokeWidth={1.45} />}</span>
      <span className="decoration-star">+</span>
    </div>
    {status && <span className="banner-status"><Check size={14} />{status}</span>}
  </section>;
}

function LessonLab({ lesson, code, setCode, completed, onOpen, onSaved, onReview }: {
  lesson: Lesson; code: string; setCode: (code: string) => void; completed: boolean;
  onOpen: (lesson: Lesson) => void; onSaved: (done: Done) => void; onReview: (code: string) => void;
}) {
  const [result, setResult] = useState<RunResult>();
  const [busy, setBusy] = useState<"sample" | "submit">();
  const [tab, setTab] = useState<"tests" | "console">("tests");
  const [hint, setHint] = useState(false);
  const [runType, setRunType] = useState<"sample" | "submit">();
  const [saveMessage, setSaveMessage] = useState<{ text: string; error?: boolean }>();
  const siblings = lessonsFor(lesson.track);
  const lessonIndex = siblings.findIndex(({ id }) => id === lesson.id);
  const after = siblings[lessonIndex + 1];
  const before = siblings[lessonIndex - 1];
  const sample = lesson.tests[0];

  async function execute(mode: "sample" | "submit") {
    if (busy) return;
    setBusy(mode);
    setResult(undefined);
    setRunType(mode);
    setSaveMessage(undefined);
    setTab("tests");
    const tests = mode === "sample" ? [sample] : lesson.tests;
    const next = await runCode(lesson.language, code, lesson, tests);
    setResult(next);
    if (mode === "submit" && !next.error && next.rows.length === lesson.tests.length && next.rows.every(({ pass }) => pass)) {
      try {
        const response = await fetch("/api/progress", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lessonId: lesson.id, passed: next.rows.length }),
        });
        const data = await response.json() as { completed?: Done; error?: string };
        if (!response.ok || !data.completed) throw new Error(data.error);
        onSaved(data.completed);
        setSaveMessage({ text: "Bài học đã được ghi nhận hoàn thành." });
      } catch {
        setSaveMessage({ text: "Đã vượt toàn bộ test. Chưa lưu được tiến độ, hãy thử Nộp bài lại.", error: true });
      }
    }
    setBusy(undefined);
  }

  const resultsToShow = runType === "sample" ? [sample] : lesson.tests;
  const passed = result?.rows.filter(({ pass }) => pass).length ?? 0;

  return <>
    <Banner label={tracks[lesson.track].topic} title={lesson.title}
      description={"Bài " + (lessonIndex + 1) + " / " + siblings.length + " · " + languageName(lesson.language)}
      status={completed ? "Đã hoàn thành" : undefined} />
    <div className="lab-layout">
      <article className="lesson-panel panel">
        <div className="panel-title"><BookOpen size={18} /><h2>Bài giảng</h2></div>
        <div className="lesson-body">
          <h3>Kiến thức</h3>
          <p>{lesson.concept}</p>
          <div className="lesson-divider" />
          <h3>Bài tập</h3>
          <p>{lesson.exercise}</p>
          <ul className="exercise-rules">{lesson.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
          <div className="example">
            <span><Terminal size={14} /> Ví dụ</span>
            <code>{formatCall(lesson, sample)}</code>
            <output>{formatValue(sample.expected)}</output>
          </div>
          <button type="button" className="hint-toggle" onClick={() => setHint(!hint)} aria-expanded={hint}>
            <Lightbulb size={17} /> {hint ? "Ẩn gợi ý" : "Xem gợi ý"} <ChevronDown size={15} className={hint ? "flipped" : ""} />
          </button>
          {hint && <p className="hint-text">{lesson.hint}</p>}
        </div>
      </article>
      <section className="editor-column" aria-label="Môi trường thực hành">
        <Editor filename={lesson.filename} language={lesson.language} code={code} setCode={setCode} readOnly={Boolean(busy)}
          onRun={() => execute("sample")} action={<button className="editor-icon" type="button" aria-label="Khôi phục code ban đầu" title="Khôi phục code ban đầu" disabled={Boolean(busy)} onClick={() => {
            setCode(lesson.starter); setResult(undefined); setRunType(undefined); setSaveMessage(undefined);
          }}><RotateCcw size={17} /></button>} />
        <div className="actionbar">
          <div className="action-group">
            <button type="button" className="button outline" disabled={Boolean(busy)} onClick={() => execute("sample")}><Play size={16} /> {busy === "sample" ? "Đang chạy…" : "Chạy code"}</button>
            <button type="button" className="button primary" disabled={Boolean(busy)} onClick={() => execute("submit")}><Send size={16} /> {busy === "submit" ? "Đang chấm…" : "Nộp bài"}</button>
          </div>
          <button type="button" className="button tutor-button" onClick={() => onReview(code)}><Sparkles size={17} /> Hỏi trợ giảng</button>
        </div>
        <div className="panel result-panel">
          <div className="result-tabs" aria-label="Kết quả">
            <button aria-pressed={tab === "tests"} className={tab === "tests" ? "active" : ""} onClick={() => setTab("tests")}><FlaskConical size={16} /> Bộ test</button>
            <button aria-pressed={tab === "console"} className={tab === "console" ? "active" : ""} onClick={() => setTab("console")}><Terminal size={16} /> Đầu ra</button>
            {result && !result.error && <span className={"test-total" + (passed === result.rows.length ? " all-pass" : "")}>{passed}/{result.rows.length} đạt</span>}
          </div>
          <div className="result-body" aria-live="polite">
            {busy && !result ? <p className="subtle result-note">Đang chạy code…</p> : tab === "console" ?
              <pre className="console-output">{result?.output || (result?.error ?? "Đầu ra từ print hoặc console.log sẽ xuất hiện ở đây.")}</pre> :
              result?.error ? <div className="test-error"><XCircle size={16} /><code>{result.error}</code></div> :
              result ? resultsToShow.map((item, index) => <div className="test-line" key={index}>
                {result.rows[index]?.pass ? <CircleCheck size={17} className="done-icon" /> : <XCircle size={17} className="fail-icon" />}
                <code>{formatCall(lesson, item)}</code>
                <span>{result.rows[index]?.pass ? "Đạt" : "Nhận " + result.rows[index]?.actual + " · Cần " + formatValue(item.expected)}</span>
              </div>) :
              <><div className="test-line mock-test"><span className="test-pending" /><code>{formatCall(lesson, sample)}</code><span>Cần {formatValue(sample.expected)}</span></div>
                <p className="subtle result-note">Chạy ví dụ hoặc nộp bài để kiểm tra đủ {lesson.tests.length} test.</p></>}
            {saveMessage && <p className={saveMessage.error ? "save-notice failed" : "save-notice"}>{saveMessage.text}</p>}
          </div>
        </div>
      </section>
    </div>
    <div className="lesson-footer">
      {before ? <button type="button" className="button outline" onClick={() => onOpen(before)}><ArrowLeft size={16} /> Bài trước</button> : <span />}
      {after && <button type="button" className="button outline" onClick={() => onOpen(after)}>Bài tiếp theo <ArrowRight size={16} /></button>}
    </div>
  </>;
}

const tokenPattern = /(#.*|\/\/.*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:def|return|for|in|while|if|else|elif|function|let|const|of|import|from|break|continue|pass|True|False|None|true|false|null)\b|\b(?:range|len|print|enumerate|console|log)\b|\b\d+(?:\.\d+)?\b)/g;
function highlight(code: string) {
  return code.split(tokenPattern).map((piece, index) => {
    if (!(index % 2)) return piece;
    const token = piece.startsWith("#") || piece.startsWith("//") ? "comment" :
      piece.startsWith('"') || piece.startsWith("'") ? "string" :
        /^\d/.test(piece) ? "number" : /^(range|len|print|enumerate|console|log)$/.test(piece) ? "built-in" : "keyword";
    return <span key={index} className={"token-" + token}>{piece}</span>;
  });
}

function Editor({ filename, language, code, setCode, action, onRun, readOnly }: {
  filename: string; language: Language; code: string; setCode: (code: string) => void;
  action?: React.ReactNode; onRun?: () => void; readOnly?: boolean;
}) {
  const overlay = useRef<HTMLPreElement>(null);
  const lines = useRef<HTMLPreElement>(null);
  function sync(event: UIEvent<HTMLTextAreaElement>) {
    if (overlay.current) {
      overlay.current.scrollLeft = event.currentTarget.scrollLeft;
      overlay.current.scrollTop = event.currentTarget.scrollTop;
    }
    if (lines.current) lines.current.scrollTop = event.currentTarget.scrollTop;
  }
  const releaseTab = useRef(false);
  function keys(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") { releaseTab.current = true; return; }
    if (readOnly) return;
    if (event.key === "Tab" && releaseTab.current) { releaseTab.current = false; return; }
    releaseTab.current = false;
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && onRun) {
      event.preventDefault();
      onRun();
      return;
    }
    if ((event.key !== "Tab" || event.shiftKey || event.altKey) && (event.key !== "Enter" || event.ctrlKey || event.metaKey)) return;
    const editor = event.currentTarget;
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const indent = language === "python" ? "    " : "  ";
    const current = code.slice(code.lastIndexOf("\n", start - 1) + 1, start);
    const insert = event.key === "Tab" ? indent : "\n" + (current.match(/^\s*/)?.[0] ?? "") +
      (/[:{]$/.test(current.trim()) ? indent : "");
    if (code.length - (end - start) + insert.length > 10000) return;
    event.preventDefault();
    setCode(code.slice(0, start) + insert + code.slice(end));
    requestAnimationFrame(() => editor.setSelectionRange(start + insert.length, start + insert.length));
  }

  return <div className="editor">
    <div className="editor-top"><span className="editor-tab"><FileCode2 size={16} />{filename}</span>
      <div className="editor-right"><span className="editor-language">{languageName(language)}</span>{action}</div>
    </div>
    <div className="code-area">
      <pre className="line-numbers" ref={lines} aria-hidden="true">{code.split("\n").map((_, i) => i + 1).join("\n")}</pre>
      <div className="overlay-wrap">
        <pre className="code-layer" ref={overlay} aria-hidden="true">{highlight(code)}{"\n"}</pre>
        <textarea aria-label="Trình soạn thảo code" aria-description="Nhấn Escape rồi Tab để rời trình soạn thảo." value={code} wrap="off" spellCheck={false} autoCapitalize="off" autoCorrect="off"
          maxLength={10000} readOnly={readOnly} onChange={(event) => setCode(event.target.value)} onKeyDown={keys} onScroll={sync} />
      </div>
    </div>
    <div className="editor-bottom"><span><span className="editor-status" />Môi trường chạy trong trình duyệt</span><span>{onRun ? "Ctrl/⌘ + Enter để chạy" : "UTF-8"}</span></div>
  </div>;
}

function Coach({ seed, openAIEnabled, onBack }: { seed?: Seed; openAIEnabled: boolean; onBack: (code?: string) => void }) {
  const [context, setContext] = useState(seed?.lesson);
  const [language, setLanguage] = useState<Language>(seed?.lesson.language ?? "python");
  const [code, setCode] = useState(seed?.code ?? sampleCode.python);
  const [status, setStatus] = useState<"check" | "ai">();
  const [browserAI, setBrowserAI] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();
  const [output, setOutput] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { void localModelAvailable().then(setBrowserAI); }, []);

  async function check() {
    setStatus("check");
    setError("");
    setAnswer("");
    const result = await runCode(language, code, context, context?.tests);
    setFeedback(reviewCode(result, context));
    setOutput(result.output);
    setStatus(undefined);
  }

  async function askAI() {
    if (!feedback) return;
    setStatus("ai");
    setError("");
    setAnswer("");
    try {
      if (openAIEnabled) {
        const response = await fetch("/api/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language, code, lessonId: context?.id, diagnostics: feedback.title + " " + feedback.detail }),
        });
        const data = await response.json() as { answer?: string; error?: string };
        if (!response.ok || !data.answer) throw new Error(data.error);
        setAnswer(data.answer);
      } else {
        setAnswer(await askLocalModel(language, code, feedback, context));
      }
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Mô hình chưa phản hồi. Hãy thử lại.");
    } finally {
      setStatus(undefined);
    }
  }

  const clear = () => { setFeedback(undefined); setAnswer(""); setError(""); setOutput(""); };
  const aiAvailable = openAIEnabled || browserAI;

  return <>
    <Banner label="Gỡ lỗi" title="Trợ giảng AI" description="Chạy code, xác định lỗi và nhận gợi ý để tự sửa." mode="coach" />
    <div className="coach-layout">
      <section className="coach-code">
        <div className="coach-toolbar">
          <label>Ngôn ngữ <select disabled={Boolean(status)} value={language} onChange={(event) => {
            const next = event.currentTarget.value as Language;
            setLanguage(next); setContext(undefined); clear();
          }}><option value="python">Python</option><option value="javascript">JavaScript</option></select></label>
          <button type="button" className="button outline" disabled={Boolean(status)} onClick={() => { setContext(undefined); setCode(sampleCode[language]); clear(); }}><FileCode2 size={16} /> Nạp code mẫu</button>
        </div>
        {context && <p className="context-label">Bài tập đang xét <strong>{context.title}</strong></p>}
        <Editor filename={context?.filename ?? (language === "python" ? "scratch.py" : "scratch.js")} language={language} code={code}
          setCode={(value) => { setCode(value); clear(); }} readOnly={Boolean(status)} />
        <div className="actionbar">
          <button type="button" className="button primary" disabled={Boolean(status)} onClick={check}><Play size={16} /> {status === "check" ? "Đang phân tích…" : "Phân tích code"}</button>
          {seed && <button type="button" className="button outline" onClick={() => onBack(context ? code : undefined)}>
            <ArrowLeft size={16} /> {context ? "Đưa code về bài học" : "Về bài học"}
          </button>}
        </div>
      </section>
      <section className="panel feedback-panel">
        <div className="panel-title"><Sparkles size={18} /><h2>Phản hồi</h2></div>
        <div className="feedback-body" aria-live="polite">
          {!feedback ? <div className="review-empty"><span><Braces size={25} /></span><h3>Chưa có kết quả</h3>
            <p>Nhập code rồi bấm <strong>Phân tích code</strong> để tìm lỗi cú pháp, lỗi khi chạy và kết quả sai trong bài tập.</p></div> :
            <><p className="feedback-source"><Terminal size={15} /> Phân tích bằng trình chạy và bộ test</p><h3>{feedback.title}</h3>
              <p className="feedback-detail">{feedback.detail}</p>
              <div className="feedback-step"><Lightbulb size={18} /><p>{feedback.step}</p></div>
              {output && <pre className="console-output">{output}</pre>}</>}
          {aiAvailable && <div className="model-block">
            <button type="button" className="button outline" disabled={!feedback || Boolean(status)} onClick={askAI}>
              <Sparkles size={16} /> {status === "ai" ? "Đang hỏi mô hình…" : openAIEnabled ? "Hỏi OpenAI" : "Hỏi AI trên thiết bị"}
            </button>
            <p className="subtle">{openAIEnabled ? "Thao tác này gửi đoạn code đến OpenAI để phân tích." : "Mô hình của trình duyệt có thể tải thêm dữ liệu và trả lời bằng tiếng Anh."}</p>
            {answer && <p className="model-answer">{answer}</p>}
            {error && <p className="save-notice failed">{error}</p>}
          </div>}
          {!aiAvailable && <p className="model-unavailable">Mô hình AI chưa khả dụng trong phiên này. Phân tích bằng trình chạy và gợi ý theo bộ test vẫn hoạt động.</p>}
        </div>
      </section>
    </div>
  </>;
}

function ProgressPage({ done, storageProblem, onOpen }: { done: Done; storageProblem: boolean; onOpen: (lesson: Lesson) => void }) {
  const total = lessons.filter(({ id }) => done[id]).length;
  const pct = Math.round(total / lessons.length * 100);
  const groups = [
    { label: "Ngôn ngữ lập trình", items: ["python", "javascript"] as const, Icon: BookOpen },
    { label: "Thuật toán", items: ["algorithms"] as const, Icon: Network },
  ];

  return <>
    <Banner label="Hồ sơ học tập" title="Tiến độ của tôi" description="Theo dõi các bài đã hoàn thành theo từng lộ trình." mode="progress" />
    {storageProblem && <p className="save-notice failed" role="alert">Chưa tải được tiến độ. Hãy tải lại trang hoặc thử nộp một bài.</p>}
    <div className="panel overall">
      <div className="overall-icon"><GraduationCap size={25} /></div>
      <div><h2>Tiến độ tổng thể</h2><p>{total} / {lessons.length} bài đã hoàn thành</p></div>
      <div className="overall-meter"><strong>{pct}%</strong><ProgressBar value={total} max={lessons.length} label="Tiến độ tổng thể" /></div>
    </div>
    <div className="progress-groups">
      {groups.map(({ label, items, Icon }) => <section key={label} className="panel">
        <div className="panel-title"><Icon size={19} /><h2>{label}</h2></div>
        <div className="group-body">{items.map((track) => {
          const list = lessonsFor(track);
          const count = list.filter(({ id }) => done[id]).length;
          return <article className="progress-track" key={track}>
            <div className="progress-track-header"><span className={"track-mark " + track}>{tracks[track].tag}</span>
              <div><h3>{tracks[track].topic}</h3><p>{tracks[track].description}</p></div><strong>{count}/{list.length}</strong></div>
            <ProgressBar value={count} max={list.length} label={tracks[track].topic} />
            {list.map((item) => <button type="button" className="progress-lesson" key={item.id} onClick={() => onOpen(item)}>
              {done[item.id] ? <CircleCheck className="done-icon" size={17} /> : <span className="test-pending" />}
              <span>{item.title}</span><span className="progress-item-status">{done[item.id] ? "Đã hoàn thành" : "Chưa hoàn thành"}</span><ArrowDownRight size={15} />
            </button>)}
          </article>;
        })}</div>
      </section>)}
    </div>
  </>;
}
