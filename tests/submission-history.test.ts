import test from "node:test";
import assert from "node:assert/strict";
import { needsDraftConfirmation } from "../lib/submission-history";
import { spawnSync } from "node:child_process";

test("restoring history protects different drafts including intentionally empty code", () => {
  assert.equal(needsDraftConfirmation(undefined, "old code"), false);
  assert.equal(needsDraftConfirmation("old code", "old code"), false);
  assert.equal(needsDraftConfirmation("new code", "old code"), true);
  assert.equal(needsDraftConfirmation("", "old code"), true);
});

const python = process.env.PYTHON || "python3";
test("source migration preserves legacy history and user-scoped retrieval", {
  skip: spawnSync(python, ["--version"]).status !== 0 && "Python 3 required",
}, () => {
  const result = spawnSync(python, ["-c", `
import sqlite3, pathlib
db = sqlite3.connect(':memory:')
db.executescript(pathlib.Path('drizzle/0001_mewcode_assessment.sql').read_text())
def insert(id, user):
    db.execute('INSERT INTO submission_history VALUES (?,?,?,?,?,?,?,?,?)', (id,user,'lesson','sql','Accepted',100,1,1,'2026-12-26'))
insert('legacy', 'alice')
db.executescript(pathlib.Path('drizzle/0002_submission_sources.sql').read_text())
db.executescript(pathlib.Path('drizzle/0002_submission_sources.sql').read_text())
insert('new', 'alice')
insert('other', 'bob')
db.executemany('INSERT INTO submission_sources VALUES (?,?)', [('new','SELECT 1'),('other','SELECT 2')])
rows = db.execute('SELECT h.id,s.source_code FROM submission_history h LEFT JOIN submission_sources s ON h.id=s.submission_id WHERE h.user_id=? ORDER BY h.id', ('alice',)).fetchall()
assert rows == [('legacy',None),('new','SELECT 1')], rows
`], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});
