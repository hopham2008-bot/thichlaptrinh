import test from "node:test";
import assert from "node:assert/strict";
import { draftKey, lastLessonKey, readDrafts, saveDraft } from "../lib/drafts";

function storage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
}

test("restores independent lesson drafts, empty edits and last lesson", () => {
  const db = storage();
  saveDraft(db, "alice", "python", "print('Xin chào')");
  saveDraft(db, "alice", "sql", "");
  assert.deepEqual(readDrafts(db, "alice", ["python", "sql"]), {
    drafts: { python: "print('Xin chào')", sql: "" }, lastLessonId: "sql",
  });
});

test("accounts and lesson keys cannot collide", () => {
  const db = storage();
  saveDraft(db, "alice", "python", "private draft");
  assert.deepEqual(readDrafts(db, "bob", ["python"]), { drafts: {}, lastLessonId: undefined });
  assert.notEqual(draftKey("a:b", "c"), draftKey("a", "b:c"));
});

test("unknown lessons and oversized stored content are ignored", () => {
  const db = storage();
  db.setItem(draftKey("alice", "python"), "x".repeat(10001));
  db.setItem(lastLessonKey("alice"), "removed-lesson");
  assert.deepEqual(readDrafts(db, "alice", ["python"]), { drafts: {}, lastLessonId: undefined });
  assert.throws(() => saveDraft(db, "alice", "python", "x".repeat(10001)));
});

test("storage failures reach the UI instead of reporting a successful save", () => {
  assert.throws(() => saveDraft({ setItem() { throw new Error("quota exceeded"); } }, "a", "b", "code"), /quota exceeded/);
  assert.throws(() => readDrafts({ getItem() { throw new Error("denied"); } }, "a", ["b"]), /denied/);
});
