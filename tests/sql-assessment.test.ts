import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { sqlSubmission } from "../lib/sql-assessment";
import { programLessons } from "../lib/program-lessons";
import { gradeJudgeResults, validateSubmissionPayload } from "../lib/code-judge";
import { POST } from "../app/api/progress/route";

const python = process.env.PYTHON || "python3";
const available = spawnSync(python, ["--version"]).status === 0;
function execute(query: string, setup: string) {
  const job = sqlSubmission(query, setup);
  return spawnSync(python, ["-c", job.sourceCode], { input: job.stdin, encoding: "utf8", timeout: 5000 });
}
test("SQL official cases run in independent SQLite databases", { skip: !available && "Python 3 required for SQLite integration test" }, () => {
  const solutions: Record<string, string> = {
    "sql-select-practice": "SELECT name FROM students WHERE score >= 8 ORDER BY name",
    "sql-group-practice": "SELECT category, COUNT(*) FROM orders GROUP BY category HAVING COUNT(*) >= 2 ORDER BY category",
  };
  for (const lesson of programLessons.filter(item => item.language === "sql")) {
    for (const sample of lesson.tests) {
      const run = execute(solutions[lesson.id], sample.input);
      assert.equal(run.status, 0, run.stderr);
      assert.equal(run.stdout.trim(), sample.expected);
    }
  }
});
test("SQL rejects writes, attachment, pragmas, multiple statements and excess rows", { skip: !available && "Python 3 required" }, () => {
  for (const query of ["DROP TABLE students", "UPDATE students SET score=10", "ATTACH DATABASE ':memory:' AS other", "PRAGMA query_only=OFF", "SELECT 1; SELECT 2", "WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n WHERE x<1001) SELECT x FROM n"]) {
    const run = execute(query, "CREATE TABLE students(score INTEGER);");
    assert.notEqual(run.status, 0, query);
  }
});
test("empty/missing judge results and forged progress cannot be accepted", async () => {
  const lesson = programLessons.find(item => item.language === "sql")!;
  assert.equal(gradeJudgeResults(lesson, lesson.tests, []).status, "Internal Judge Error");
  assert.equal(gradeJudgeResults(lesson, [], []).status, "Internal Judge Error");
  assert.equal(validateSubmissionPayload({ exerciseId: lesson.id, sourceCode: "SELECT 1", passed: 3 }), null);
  assert.equal((await POST()).status, 410);
});
