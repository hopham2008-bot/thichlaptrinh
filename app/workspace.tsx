"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type UIEvent } from "react";
import {
  ArrowDownRight, ArrowLeft, ArrowRight, BookOpen, Braces, ChartNoAxesColumn, Check, ChevronDown, ChevronRight,
  CircleCheck, CircleHelp, FlaskConical, GraduationCap, Lightbulb, LogOut, Menu, Play,
  RotateCcw, Send, Sparkles, Terminal, X, XCircle, Network, FileCode2, Gamepad2, Moon, Sun,
} from "lucide-react";
import {
  formatCall, formatValue, languageName, languageTracks, lessons, lessonsFor, tracks,
  type CourseLanguage, type Language, type Lesson, type PracticeLesson, type ProgramLesson, type Track,
} from "../lib/curriculum";
import { runCode, type RunResult } from "../lib/runner";
import { runProgram } from "../lib/program-runner";
import { lastLessonKey, readDrafts, saveDraft } from "../lib/drafts";
import { knownSyntaxRepair, parseRepair, type SyntaxRepair } from "../lib/syntax-repair";
import { CodingArcade, type ArcadeEditorProps } from "../components/coding-arcade";
import { SubmissionHistory } from "../components/submission-history";
import { needsDraftConfirmation } from "../lib/submission-history";
import { askLocalModel, localModelAvailable, reviewCode, sampleCode, type Feedback } from "../lib/review";

type Page = "home" | "languages" | "algorithms" | "coach" | "progress" | "arcade" | "history";
type Done = Record<string, string>;
type Seed = { lesson: Lesson; code: string };
type ThemeMode = "light" | "dark";
type Props = { userId: string; name: string; signOut: string; openAIEnabled: boolean; localAIEnabled: boolean; initialCompleted: Done; progressError: boolean };
const navigation = [
  { id: "home", label: "Trang chủ", Icon: GraduationCap },
  { id: "languages", label: "Ngôn ngữ lập trình", Icon: BookOpen },
  { id: "algorithms", label: "Thuật toán", Icon: Network },
  { id: "coach", label: "MewCode AI", Icon: Sparkles },
  { id: "arcade", label: "Coding Arcade", Icon: Gamepad2 },
  { id: "progress", label: "Tiến độ của tôi", Icon: ChartNoAxesColumn },
  { id: "history", label: "Lịch sử nộp bài", Icon: FileCode2 },
] as const;

export function Workspace({ userId, name, signOut, openAIEnabled, localAIEnabled, initialCompleted, progressError }: Props) {
  const [page, setPage] = useState<Page>("home");
  const [lesson, setLesson] = useState(lessons[0]);
  const [done, setDone] = useState(initialCompleted);
  const [storageProblem, setStorageProblem] = useState(progressError);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [draftsReady, setDraftsReady] = useState(false);
  const [draftError, setDraftError] = useState(false);
  const [resumeId, setResumeId] = useState<string>();
  const [savedDraftId, setSavedDraftId] = useState<string>();
  const [seed, setSeed] = useState<Seed>();
  const [arcadeLevel, setArcadeLevel] = useState<number>();
  const [mobileNav, setMobileNav] = useState(false);
  const [account, setAccount] = useState(false);
  const [appearance, setAppearance] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>("light");
  const [expanded, setExpanded] = useState<Track>(lesson.track);
  const info = useRef<HTMLDialogElement>(null);
  const count = lessons.filter(({ id }) => done[id]).length;
  const initials = (name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("") || "CB").toUpperCase();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      let savedMode: string | null = null;
      try { savedMode = window.localStorage.getItem("codebuoc-theme"); } catch { /* Theme remains usable without storage. */ }
      const nextMode: ThemeMode = savedMode === "dark" ? "dark" : "light";
      setThemeMode(nextMode);
      document.documentElement.dataset.theme = nextMode;
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const restored = readDrafts(window.localStorage, userId, lessons.map(item => item.id));
        setDrafts(restored.drafts);
        setResumeId(restored.lastLessonId);
      } catch { setDraftError(true); }
      setDraftsReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [userId]);

  function updateDraft(id: string, code: string) {
    setDrafts(current => ({ ...current, [id]: code }));
    setResumeId(id);
    try {
      // Save during the edit event so reload/navigation cannot outrun a debounce.
      saveDraft(window.localStorage, userId, id, code);
      setSavedDraftId(id);
      setDraftError(false);
    } catch { setDraftError(true); }
  }

  function setAppearanceMode(mode: ThemeMode) {
    setThemeMode(mode);
    document.documentElement.dataset.theme = mode;
    try { window.localStorage.setItem("codebuoc-theme", mode); } catch { /* In-memory theme still works. */ }
  }

  function openLesson(next: Lesson) {
    if (draftsReady) {
      setResumeId(next.id);
      try { window.localStorage.setItem(lastLessonKey(userId), next.id); }
      catch { setDraftError(true); }
    }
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
    if (next === "arcade") setArcadeLevel(undefined);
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
        <button type="button" className="brand" onClick={() => navigate("home")} aria-label="CodeBước - Trang chủ">
          <img src="/codebuoc.svg" width="36" height="36" alt="" />
          <span>Code<span>Bước</span></span>
        </button>
        <div className="top-divider" />
        <span className="top-caption">Phòng thực hành</span>
        <div className="top-spacer" />
        <div className="appearance">
          <button type="button" className="icon-button appearance-button" aria-label="Cài đặt giao diện" aria-expanded={appearance} onClick={() => setAppearance(!appearance)}>
            {themeMode === "dark" ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          {appearance && <div className="appearance-menu">
            <p className="appearance-title">Giao diện</p>
            <div className="theme-options" role="group" aria-label="Chế độ sáng tối">
              <button type="button" className={themeMode === "light" ? "selected" : ""} aria-pressed={themeMode === "light"} onClick={() => setAppearanceMode("light")}><Sun size={16} /> Sáng</button>
              <button type="button" className={themeMode === "dark" ? "selected" : ""} aria-pressed={themeMode === "dark"} onClick={() => setAppearanceMode("dark")}><Moon size={16} /> Tối</button>
            </div>
          </div>}
        </div>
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
          <button type="button" className="sidebar-brand" onClick={() => navigate("languages")} aria-label="MewCode - Trang chủ">
            <img src="/mewcode-logo.png?v=3" width="36" height="36" alt="" />
            <span>Mew<span>Code</span></span>
          </button>
          <p className="section-label">HỌC TẬP</p>
          <nav aria-label="Học tập">
            {navigation.map(({ id, label, Icon }) => <button key={id} type="button" onClick={() => navigate(id)}
              aria-current={page === id ? "page" : undefined} className={"nav-item" + (page === id ? " active" : "")}>
              <Icon size={19} strokeWidth={1.85} /><span>{label}</span>{page === id && <span className="nav-dot" />}
            </button>)}
          </nav>
          {lessonPage && <div className="side-curriculum">
            <p className="section-label">NỘI DUNG KHÓA HỌC</p>
            {(page === "languages" ? languageTracks : ["algorithms"] as const).map((track) => (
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
        {draftsReady && <div className="draft-toolbar">
          <p role="status" aria-live="polite">{draftError
            ? "Không lưu được trên trình duyệt. Hãy sao chép code trước khi rời trang."
            : savedDraftId === lesson.id && lessonPage ? "Đã lưu bản nháp trên trình duyệt này."
            : "Bản nháp tự lưu trên trình duyệt này, không đồng bộ sang thiết bị khác."}</p>
          {resumeId && <button type="button" className="button outline" onClick={() => {
            const target = lessons.find(item => item.id === resumeId);
            if (target) openLesson(target);
          }}>Tiếp tục học: {lessons.find(item => item.id === resumeId)?.title}</button>}
        </div>}
        {lessonPage && !draftsReady && <p role="status">Đang khôi phục bản nháp…</p>}
        {lessonPage && draftsReady && <LessonLab key={lesson.id} lesson={lesson}
          code={drafts[lesson.id] ?? lesson.starter}
          setCode={(code) => updateDraft(lesson.id, code)}
          completed={Boolean(done[lesson.id])}
          onOpen={openLesson}
          onSaved={(newDone) => { setDone((current) => ({ ...current, ...newDone })); setStorageProblem(false); }}
          onReview={(practiceLesson, code) => { setSeed({ lesson: practiceLesson, code }); setPage("coach"); window.scrollTo(0, 0); }} />}
        {page === "coach" && <Coach seed={seed} openAIEnabled={openAIEnabled} localAIEnabled={localAIEnabled} onBack={(updatedCode) => {
          if (seed && updatedCode !== undefined) updateDraft(seed.lesson.id, updatedCode);
          openLesson(seed?.lesson ?? lesson);
        }} />}
        {page === "progress" && <ProgressPage done={done} storageProblem={storageProblem} onOpen={openLesson} />}
        {page === "history" && draftsReady && <SubmissionHistory onRestore={item => {
          const target = lessons.find(candidate => candidate.id === item.exerciseId);
          if (!target || item.sourceCode === null) return;
          if (needsDraftConfirmation(drafts[target.id], item.sourceCode)
            && !window.confirm("Bài này đang có bản nháp khác. Thay bản nháp bằng code đã nộp?")) return;
          updateDraft(target.id, item.sourceCode);
          openLesson(target);
        }} />}
        {page === "arcade" && <CodingArcade openAIEnabled={openAIEnabled} localAIEnabled={localAIEnabled} requestedLevel={arcadeLevel}
          onLesson={id => { const target = lessons.find(item => item.id === id); if (target) openLesson(target); }}
          EditorComponent={ArcadeEditor} />}
        {lessonPage && done[lesson.id] && <div className="lesson-arcade-link"><Gamepad2 size={22} /><span>Thực hành kiến thức trong Code Escape</span><button className="button primary" onClick={() => { setArcadeLevel(lesson.id === "python-loop" ? 2 : lesson.track === "algorithms" ? 8 : 1); setPage("arcade"); }}>Chơi thử thách</button></div>}
      </main>

      <dialog ref={info} className="info-dialog" aria-labelledby="about-title">
        <div className="dialog-top"><h2 id="about-title">Về bản thử nghiệm</h2><button className="icon-button" aria-label="Đóng" onClick={() => info.current?.close()}><X size={20} /></button></div>
        <p>MewCode dành cho sinh viên mới học lập trình và người đi làm học lại nền tảng. Hiện có {lessons.length} bài thực hành.</p>
        <h3>Giả định cần kiểm chứng</h3>
        <ul>
          <li>Người học muốn đọc lý thuyết và sửa code trên cùng một màn hình. Quan sát họ làm bài đầu và ghi lại chỗ phải dừng hoặc rời trang.</li>
          <li>Phản hồi theo test và gợi ý từng bước giúp người học tự sửa lỗi. Đo số người sửa được lỗi sau khi dùng trợ giảng và số lần họ phải chạy lại.</li>
          <li>Tiến độ riêng theo lộ trình đủ hữu ích để người học quay lại. Đo tỷ lệ hoàn thành bài thứ hai trong vòng một tuần.</li>
        </ul>
        <h3>Phạm vi kỹ thuật</h3>
        <p>Chạy thử SQL và code Python/JavaScript tự do dùng môi trường trình duyệt. Khi nộp bài, máy chủ dùng Judge0 để chấm lại và xác nhận tiến độ. SQL được chạy trên database SQLite tạm riêng, chỉ cho phép một truy vấn đọc và tối đa 1000 hàng kết quả.</p>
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

function Banner({ label, title, description, status, progress, mode = "lesson" }: {
  label: string; title: string; description: string; status?: string;
  progress?: { value: number; max: number; label: string }; mode?: "lesson" | "coach" | "progress";
}) {
  return <section className={"banner " + mode}>
    <div className="banner-content">
      <p className="banner-kicker"><span />{label}</p>
      <h1>{title}</h1>
      <p className="banner-description">{description}</p>
      {progress && <div className="lesson-hero-progress">
        <div className="lesson-hero-progress-label"><span>Bài {progress.value}/{progress.max}</span><span>{Math.round(progress.value / progress.max * 100)}%</span></div>
        <ProgressBar value={progress.value} max={progress.max} label={progress.label} />
      </div>}
    </div>
    <div className="banner-decoration" aria-hidden="true">
      <span className="decoration-orbit outer" /><span className="decoration-orbit inner" />
      {mode === "lesson" ? <img className="banner-mascot" src="/mewcode-logo.png?v=3" width="120" height="120" alt="" /> :
        <span className="decoration-tile">{mode === "coach" ? <Sparkles size={54} strokeWidth={1.45} /> : <ChartNoAxesColumn size={54} strokeWidth={1.45} />}</span>}
      <span className="decoration-star">+</span>
    </div>
    {status && <span className="banner-status"><Check size={14} />{status}</span>}
  </section>;
}

function LessonLab({ lesson, code, setCode, completed, onOpen, onSaved, onReview }: {
  lesson: Lesson; code: string; setCode: (code: string) => void; completed: boolean;
  onOpen: (lesson: Lesson) => void; onSaved: (done: Done) => void; onReview: (lesson: Lesson, code: string) => void;
}) {
  return <PracticeLessonLab lesson={lesson} code={code} setCode={setCode} completed={completed} onOpen={onOpen} onSaved={onSaved} onReview={onReview} />;
}

function testLabel(lesson: PracticeLesson | ProgramLesson, index: number) {
  if (lesson.kind === "program") return lesson.language === "sql" ? "Bộ dữ liệu " + (index + 1) : "Đầu vào: " + JSON.stringify(lesson.tests[index].input.trim());
  return formatCall(lesson, lesson.tests[index]);
}

function testExpected(lesson: PracticeLesson | ProgramLesson, index: number) {
  return lesson.kind === "program" ? lesson.tests[index].expected : formatValue(lesson.tests[index].expected);
}

function PracticeLessonLab({ lesson, code, setCode, completed, onOpen, onSaved, onReview }: {
  lesson: PracticeLesson | ProgramLesson; code: string; setCode: (code: string) => void; completed: boolean;
  onOpen: (lesson: Lesson) => void; onSaved: (done: Done) => void; onReview: (lesson: Lesson, code: string) => void;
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

  async function execute(mode: "sample" | "submit") {
    if (busy) return;
    setBusy(mode);
    setResult(undefined);
    setRunType(mode);
    setSaveMessage(undefined);
    setTab("tests");
    const next = lesson.kind === "program"
      ? await runProgram(lesson, code, mode)
      : await runCode(lesson.language, code, lesson, mode === "sample" ? lesson.tests.slice(0, 1) : lesson.tests, mode === "sample" ? "run" : "submit");
    setResult(next);
    if (mode === "submit" && !next.error && next.rows.length === lesson.tests.length && next.rows.every(({ pass }) => pass)) {
      try {
        if (next.persistenceError) throw new Error(next.persistenceError);
        const completed = next.completed;
        if (!completed) throw new Error("Máy chủ chưa ghi nhận kết quả.");
        onSaved(completed);
        setSaveMessage({ text: "Bài học đã được ghi nhận hoàn thành." });
      } catch {
        setSaveMessage({ text: "Đã vượt toàn bộ test. Chưa lưu được tiến độ, hãy thử Nộp bài lại.", error: true });
      }
    }
    setBusy(undefined);
  }

  const resultsToShow = runType === "sample" ? lesson.tests.slice(0, 1) : lesson.tests;
  const passed = result?.rows.filter(({ pass }) => pass).length ?? 0;

  return <>
    <Banner label={tracks[lesson.track].topic} title={lesson.title}
      description={"Cùng mèo Mew chinh phục " + lesson.title.toLowerCase()}
      status={completed ? "Đã hoàn thành" : undefined}
      progress={{ value: lessonIndex + 1, max: siblings.length, label: "Tiến độ bài học " + tracks[lesson.track].name }} />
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
            <code>{testLabel(lesson, 0)}</code>
            <output>{testExpected(lesson, 0)}</output>
          </div>
          <button type="button" className="hint-toggle" onClick={() => setHint(!hint)} aria-expanded={hint}>
            <Lightbulb size={17} /> {hint ? "Ẩn gợi ý" : "Xem gợi ý"} <ChevronDown size={15} className={hint ? "flipped" : ""} />
          </button>
          {hint && <p className="hint-text">{lesson.hint}</p>}
        </div>
      </article>
      <section className="editor-column" aria-label="Môi trường thực hành">
        <Editor filename={lesson.filename} language={lesson.language} code={code} setCode={setCode} readOnly={Boolean(busy)}
          environmentLabel={lesson.language === "sql" ? "Chạy thử local · Nộp bài qua máy chủ" : "Chấm bài qua máy chủ"}
          onRun={() => execute("sample")} action={<button className="editor-icon" type="button" aria-label="Khôi phục code ban đầu" title="Khôi phục code ban đầu" disabled={Boolean(busy)} onClick={() => {
            setCode(lesson.starter); setResult(undefined); setRunType(undefined); setSaveMessage(undefined);
          }}><RotateCcw size={17} /></button>} />
        <div className="actionbar">
          <div className="action-group">
            <button type="button" className="button outline" disabled={Boolean(busy)} onClick={() => execute("sample")}><Play size={16} /> {busy === "sample" ? "Đang chạy…" : "Chạy code"}</button>
            <button type="button" className="button primary" disabled={Boolean(busy)} onClick={() => execute("submit")}><Send size={16} /> {busy === "submit" ? "Đang chấm…" : "Nộp bài"}</button>
          </div>
          {<button type="button" className="button tutor-button" onClick={() => onReview(lesson, code)}><Sparkles size={17} /> Hỏi trợ giảng</button>}
        </div>
        <div className="panel result-panel">
          <div className="result-tabs" aria-label="Kết quả">
            <button aria-pressed={tab === "tests"} className={tab === "tests" ? "active" : ""} onClick={() => setTab("tests")}><FlaskConical size={16} /> Bộ test</button>
            <button aria-pressed={tab === "console"} className={tab === "console" ? "active" : ""} onClick={() => setTab("console")}><Terminal size={16} /> Đầu ra</button>
            {result && !result.error && <span className={"test-total" + (passed === result.rows.length ? " all-pass" : "")}>{passed}/{result.rows.length} đạt</span>}
          </div>
          {result?.status && <div className="judge-summary" role="status">
            <strong>{result.status}</strong>
            {typeof result.score === "number" && <span>{result.score}/100 điểm</span>}
            {result.runtimeMs !== undefined && <span>{result.runtimeMs} ms</span>}
            {result.memoryKb !== undefined && <span>{Math.round(result.memoryKb / 1024)} MB</span>}
          </div>}
          <div className="result-body" aria-live="polite">
            {busy && !result ? <p className="subtle result-note">Đang chạy code…</p> : tab === "console" ?
              <pre className="console-output">{result?.output || (result?.error ?? "Đầu ra từ print hoặc console.log sẽ xuất hiện ở đây.")}</pre> :
              result?.error ? <div className="test-error"><XCircle size={16} /><code>{result.error}</code></div> :
              result ? resultsToShow.map((_, index) => <div className="test-line" key={index}>
                {result.rows[index]?.pass ? <CircleCheck size={17} className="done-icon" /> : <XCircle size={17} className="fail-icon" />}
                <code>{testLabel(lesson, index)}</code>
                <span>{result.rows[index]?.pass ? "Đạt" : "Nhận " + result.rows[index]?.actual + " · Cần " + testExpected(lesson, index)}</span>
              </div>) :
              <><div className="test-line mock-test"><span className="test-pending" /><code>{testLabel(lesson, 0)}</code><span>Cần {testExpected(lesson, 0)}</span></div>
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

function ArcadeEditor(props: ArcadeEditorProps) {
  return <Editor {...props} filename="robot.js" language="javascript" environmentLabel="API robot · JavaScript giới hạn" />;
}

function Editor({ filename, language, code, setCode, action, onRun, readOnly, activeLine, environmentLabel }: {
  filename: string; language: CourseLanguage; code: string; setCode: (code: string) => void;
  action?: React.ReactNode; onRun?: () => void; readOnly?: boolean; activeLine?: number; environmentLabel?: string;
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
      <pre className="line-numbers" ref={lines} aria-hidden="true">{code.split("\n").map((_, i) => <span className={activeLine === i + 1 ? "executing-line" : undefined} key={i}>{i + 1}{"\n"}</span>)}</pre>
      <div className="overlay-wrap">
        <pre className="code-layer" ref={overlay} aria-hidden="true">{highlight(code)}{"\n"}</pre>
        <textarea aria-label="Trình soạn thảo code" aria-description="Nhấn Escape rồi Tab để rời trình soạn thảo." value={code} wrap="off" spellCheck={false} autoCapitalize="off" autoCorrect="off"
          maxLength={10000} readOnly={readOnly} onChange={(event) => setCode(event.target.value)} onKeyDown={keys} onScroll={sync} />
      </div>
    </div>
    <div className="editor-bottom"><span><span className="editor-status" />{environmentLabel ?? (["python", "javascript", "sql"].includes(language) ? "Môi trường chạy trong trình duyệt" : "Chạy qua dịch vụ biên dịch")}</span><span>{onRun ? "Ctrl/⌘ + Enter để chạy" : "UTF-8"}</span></div>
  </div>;
}

function Coach({ seed, openAIEnabled, localAIEnabled, onBack }: { seed?: Seed; openAIEnabled: boolean; localAIEnabled: boolean; onBack: (code?: string) => void }) {
  const [context, setContext] = useState(seed?.lesson);
  const [language, setLanguage] = useState<CourseLanguage>(seed?.lesson.language ?? "python");
  const [code, setCode] = useState(seed?.code ?? sampleCode.python);
  const [status, setStatus] = useState<"check" | "ai" | "repair">();
  const [browserAI, setBrowserAI] = useState(false);
  const [ollamaAI, setOllamaAI] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();
  const [output, setOutput] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [diagnostic, setDiagnostic] = useState<RunResult>();
  const [repair, setRepair] = useState<(SyntaxRepair & { verification: string; verified: boolean })>();
  const [originalCode, setOriginalCode] = useState<string>();

  useEffect(() => { void localModelAvailable().then(setBrowserAI); }, []);
  useEffect(() => {
    if (!localAIEnabled) return;
    const probe = () => void fetch("/__local-ai/status").then((response) => response.json() as Promise<{ available?: boolean }>)
      .then((data) => setOllamaAI(Boolean(data.available)))
      .catch(() => setOllamaAI(false));
    probe();
    const timer = setInterval(probe, 10000);
    return () => clearInterval(timer);
  }, [localAIEnabled]);

  async function inspect(source: string) {
    if (!context && language !== "python" && language !== "javascript") throw new Error("Chọn bài học để chạy với đúng đầu vào và bộ test.");
    return context?.kind === "program" ? runProgram(context, source, "sample") : runCode(language as Language, source, context, context?.tests);
  }

  async function verifyRepair(candidate: SyntaxRepair) {
    const result = await inspect(candidate.correctedCode);
    const verified = !result.error;
    const failed = result.rows?.some(row => !row.pass);
    setRepair({ ...candidate, verified, verification: result.error
      ? "Bản sửa vẫn chưa chạy được: " + result.error
      : failed ? "Đã chạy lại: không còn lỗi cú pháp, nhưng kết quả bài tập chưa đúng."
      : context?.kind === "program" ? "Đã chạy lại test mẫu thành công. Chưa kiểm tra toàn bộ bài tập."
      : "Đã chạy lại thành công, không còn lỗi cú pháp trong lần chạy này." });
  }

  async function check() {
    setStatus("check");
    setError("");
    setAnswer("");
    setRepair(undefined);
    setDiagnostic(undefined);
    try {
    const result = await inspect(code);
    setDiagnostic(result);
    const checked = reviewCode(result, context);
    setFeedback(checked);
    setOutput(result.output);
    if (result.error && /SyntaxError|ParseError|expected|syntax error/i.test(result.error)) {
      const candidate = knownSyntaxRepair(language, code, result.line);
      if (candidate) await verifyRepair(candidate);
    }
    return checked;
    } catch (issue) { setError(issue instanceof Error ? issue.message : "Không chạy được code."); } finally { setStatus(undefined); }
  }

  async function fixSyntax() {
    if (!diagnostic?.error) return;
    setStatus("repair"); setError(""); setRepair(undefined);
    try {
      const response = await fetch(ollamaAI ? "/__local-ai/review" : "/api/ai/explain", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(95000),
        body: JSON.stringify({ mode: "repair", action: "repair", hintLevel: 3, language, code, lessonId: context?.id,
          exercise: context?.exercise, diagnostics: diagnostic.error.slice(0, 1600), hint: "Chỉ sửa cú pháp, giữ nguyên thuật toán." }),
      });
      const data = await response.json() as { answer?: string; explanation?: string; correctedCode?: string; error?: string };
      if (!response.ok || !data.answer) throw new Error(data.error || "Chưa nhận được bản sửa.");
      await verifyRepair(parseRepair(data.correctedCode
        ? JSON.stringify({ explanation: data.explanation, correctedCode: data.correctedCode })
        : data.answer, code));
    } catch (issue) { setError(issue instanceof Error ? issue.message : "Chưa sửa được lỗi. Hãy thử lại."); }
    finally { setStatus(undefined); }
  }

  async function askAI() {
    if (!code.trim()) { setError("Hãy nhập code cần hỏi."); return; }
    const checked = feedback ?? await check();
    setStatus("ai");
    setError("");
    setAnswer("");
    try {
      if (ollamaAI || openAIEnabled) {
        const response = await fetch(ollamaAI ? "/__local-ai/review" : "/api/ai/explain", {
          method: "POST",
          signal: AbortSignal.timeout(95000),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language, code, lessonId: context?.id, exercise: context?.exercise, question, hintLevel: question.includes("giải") || question.includes("sửa") ? 3 : 2, action: "tutor", diagnostics: checked ? (checked.title + " " + checked.detail).slice(0, 1600) : "Chưa chạy code; không khẳng định kết quả thực thi.", hint: checked?.step ?? "" }),
        });
        const data = await response.json() as { answer?: string; error?: string };
        if (!response.ok || !data.answer) throw new Error(data.error);
        setAnswer(data.answer);
      } else {
        setAnswer(await askLocalModel(language, code, checked ?? { title: "Chưa chạy", detail: "", step: "" }, context, question));
      }
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Mô hình chưa phản hồi. Hãy thử lại.");
    } finally {
      setStatus(undefined);
    }
  }

  const clear = () => { setFeedback(undefined); setAnswer(""); setError(""); setOutput(""); setRepair(undefined); setDiagnostic(undefined); setOriginalCode(undefined); };
  const aiAvailable = ollamaAI || openAIEnabled || browserAI;

  return <>
    <Banner label="Gỡ lỗi" title="MewCode AI" description="Chạy code, xác định lỗi và nhận gợi ý để tự sửa." mode="coach" />
    <div className="coach-layout">
      <section className="coach-code">
        <div className="coach-toolbar">
          <label>Ngôn ngữ <select disabled={Boolean(status)} value={language} onChange={(event) => {
            const next = event.currentTarget.value as CourseLanguage;
            const lesson = lessons.find(item => item.language === next);
            setLanguage(next); setContext(lesson); setCode(lesson?.starter ?? ""); clear();
          }}>{languageTracks.map(item => <option key={item} value={item}>{languageName(item)}</option>)}</select></label>
          <button type="button" className="button outline" disabled={Boolean(status)} onClick={() => { const lesson = lessons.find(item => item.language === language); setContext(lesson); setCode(lesson?.starter ?? ""); clear(); }}><FileCode2 size={16} /> Nạp code mẫu</button>
        </div>
        {context && <p className="context-label">Bài tập đang xét <strong>{context.title}</strong></p>}
        <Editor filename={context?.filename ?? (language === "python" ? "scratch.py" : "scratch.js")} language={language} code={code}
          setCode={(value) => { setCode(value); clear(); }} readOnly={Boolean(status)} />
        <div className="actionbar">
          <button type="button" className="button primary" disabled={Boolean(status)} onClick={check}><Play size={16} /> {status === "check" ? "Đang phân tích…" : "Phân tích code"}</button>
          {originalCode !== undefined && <button type="button" className="button outline" disabled={Boolean(status)} onClick={() => { setCode(originalCode); clear(); }}>Hoàn tác bản sửa</button>}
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
          {diagnostic?.error && (ollamaAI || openAIEnabled) && <button type="button" className="button outline" disabled={Boolean(status)} onClick={fixSyntax}>
            <Sparkles size={16} /> {status === "repair" ? "Đang sửa và kiểm tra…" : "Giải thích và sửa lỗi cú pháp"}
          </button>}
          {repair && <section className="syntax-repair" aria-label="Bản sửa cú pháp">
            <h3>Lỗi cụ thể và cách sửa</h3>
            <p>{repair.explanation}</p>
            <details><summary>Code trước khi sửa</summary><pre className="console-output">{code}</pre></details>
            <h4>Code sau khi sửa</h4>
            <pre className="console-output">{repair.correctedCode}</pre>
            <p role="status">{repair.verification}</p>
            <button type="button" className="button primary" disabled={Boolean(status) || !repair.verified} onClick={() => {
              const before = code; const after = repair.correctedCode;
              setCode(after); clear(); setOriginalCode(before);
            }}>Áp dụng bản sửa</button>
          </section>}
          {aiAvailable && <div className="model-block">
            <label htmlFor="tutor-question">Bạn muốn hỏi gì?</label>
            <div className="ai-quick-actions" aria-label="Gợi ý hỏi MewCode AI">
              {["Gợi ý cho mình", "Giải thích lỗi", "Kiểm tra logic", "Giải thích từng bước"].map((prompt) =>
                <button type="button" key={prompt} disabled={Boolean(status)} onClick={() => setQuestion(prompt + ": ")}>
                  <Sparkles size={14} />{prompt}
                </button>)}
            </div>
            <textarea id="tutor-question" className="tutor-question" value={question} maxLength={1000} disabled={Boolean(status)} onChange={event => setQuestion(event.target.value)} placeholder="Ví dụ: Vì sao vòng lặp này bỏ sót phần tử cuối?" />
            <button type="button" className="button outline" disabled={!code.trim() || Boolean(status)} onClick={askAI}>
              <Sparkles size={16} /> {status === "ai" ? "MewCode AI đang suy nghĩ…" : "Hỏi MewCode AI"}
            </button>
            <p className="subtle">{ollamaAI ? "MewCode AI trên máy sẽ phân tích code và trả lời bằng tiếng Việt." : openAIEnabled ? "MewCode AI phân tích đoạn code bằng mô hình trên máy chủ." : "MewCode AI của trình duyệt có thể cần tải thêm dữ liệu."}</p>
            {answer && <p className="model-answer">{answer}</p>}

          </div>}
          {error && <p role="alert" className="save-notice failed">{error}</p>}
          {!aiAvailable && <p className="model-unavailable">MewCode AI chưa khả dụng trong phiên này. Phân tích bằng trình chạy và gợi ý theo bộ test vẫn hoạt động.</p>}
        </div>
      </section>
    </div>
  </>;
}

function ProgressPage({ done, storageProblem, onOpen }: { done: Done; storageProblem: boolean; onOpen: (lesson: Lesson) => void }) {
  const total = lessons.filter(({ id }) => done[id]).length;
  const pct = Math.round(total / lessons.length * 100);
  const groups = [
    { label: "Ngôn ngữ lập trình", items: languageTracks, Icon: BookOpen },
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
