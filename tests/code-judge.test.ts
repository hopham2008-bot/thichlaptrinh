import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHarness,
  gradeJudgeResults,
  mapJudgeVerdict,
  normalizeJudgeOutput,
  validateSubmissionPayload,
} from "../lib/code-judge";
import type { PracticeLesson } from "../lib/curriculum";

const pythonLesson: PracticeLesson = {
  kind: "practice",
  id: "python-loop",
  track: "python",
  language: "python",
  title: "Vòng lặp",
  concept: "Vòng lặp",
  exercise: "Tính tổng",
  rules: [],
  filename: "main.py",
  starter: "",
  hint: "",
  fn: "sum_to",
  tests: [
    { args: [5], expected: 15 },
    { args: [0], expected: 0 },
  ],
};

test("maps Judge0 statuses into product verdicts", () => {
  assert.equal(mapJudgeVerdict(3), "Accepted");
  assert.equal(mapJudgeVerdict(6), "Compilation Error");
  assert.equal(mapJudgeVerdict(5), "Time Limit Exceeded");
  assert.equal(mapJudgeVerdict(7), "Runtime Error");
  assert.equal(mapJudgeVerdict(999), "Internal Judge Error");
});

test("builds Python function harness without accepting test data from the client", () => {
  const harness = buildHarness(pythonLesson, "def sum_to(n):\n    return n", pythonLesson.tests[0]);
  assert.match(harness, /def sum_to/);
  assert.match(harness, /sum_to\(\*json.loads\("\[5\]"\)\)/);
  assert.match(harness, /json\.dumps/);
});

test("Python harness decodes JSON arguments and emits compact Unicode JSON", () => {
  const harness = buildHarness(pythonLesson, "def sum_to(n):\n    return n", { args: [true, null, "Việt"], expected: null });
  assert.ok(harness.includes('json.loads("[true,null,\\"Việt\\"]")'));
  assert.ok(harness.includes("ensure_ascii=False, separators=(',', ':')"));
});

test("grades deterministic accepted and wrong answers", () => {
  const accepted = gradeJudgeResults(pythonLesson, pythonLesson.tests, [
    { status: { id: 3, description: "Accepted" }, stdout: "15\n", time: "0.010", memory: 1024 },
    { status: { id: 3, description: "Accepted" }, stdout: "0\n", time: "0.009", memory: 1000 },
  ]);
  assert.equal(accepted.status, "Accepted");
  assert.equal(accepted.passed, 2);
  assert.equal(accepted.score, 100);

  const wrong = gradeJudgeResults(pythonLesson, pythonLesson.tests, [
    { status: { id: 3, description: "Accepted" }, stdout: "14\n" },
    { status: { id: 3, description: "Accepted" }, stdout: "0\n" },
  ]);
  assert.equal(wrong.status, "Wrong Answer");
  assert.equal(wrong.passed, 1);
  assert.equal(wrong.score, 50);
});

test("rejects malformed, empty, oversized and test-bearing submissions", () => {
  assert.equal(validateSubmissionPayload(null), null);
  assert.equal(validateSubmissionPayload({ exerciseId: "python-loop", sourceCode: "  " }), null);
  assert.equal(validateSubmissionPayload({ exerciseId: "python-loop", sourceCode: "x".repeat(10001) }), null);
  assert.equal(validateSubmissionPayload({
    exerciseId: "python-loop",
    sourceCode: "print(1)",
    tests: [{ args: [1], expected: 1 }],
  }), null);
  assert.equal(normalizeJudgeOutput(" \r\n"), "");
});
