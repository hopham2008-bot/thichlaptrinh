// Device-local drafts, scoped to the signed-in account and individual lesson.
export function draftKey(userId: string, lessonId: string) {
  return `mewcode:draft:v1:${encodeURIComponent(userId)}:${encodeURIComponent(lessonId)}`;
}
export function lastLessonKey(userId: string) {
  return `mewcode:last-lesson:v1:${encodeURIComponent(userId)}`;
}
export function readDrafts(storage: Pick<Storage, "getItem">, userId: string, lessonIds: string[]) {
  const drafts: Record<string, string> = {};
  for (const id of lessonIds) {
    const code = storage.getItem(draftKey(userId, id));
    if (code !== null && code.length <= 10000) drafts[id] = code;
  }
  const last = storage.getItem(lastLessonKey(userId));
  return { drafts, lastLessonId: last && lessonIds.includes(last) ? last : undefined };
}
export function saveDraft(storage: Pick<Storage, "setItem">, userId: string, lessonId: string, code: string) {
  if (code.length > 10000) throw new Error("Bản nháp quá dài.");
  storage.setItem(draftKey(userId, lessonId), code);
  storage.setItem(lastLessonKey(userId), lessonId);
}
