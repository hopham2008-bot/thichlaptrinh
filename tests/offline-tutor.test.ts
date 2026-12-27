import test from 'node:test';
import assert from 'node:assert/strict';
import { offlineTutor } from '../lib/offline-tutor';
const feedback = { title: 'Lỗi cú pháp', detail: 'SyntaxError', step: 'Kiểm tra dấu hai chấm.' };
test('does not invent results without diagnostics', () => {
  assert.match(offlineTutor('Kiểm tra logic', undefined), /Chưa có kết quả/);
});
test('explains the current diagnostic with a next step', () => {
  const answer = offlineTutor('Giải thích lỗi', feedback);
  assert.match(answer, /SyntaxError/);
  assert.match(answer, /Kiểm tra dấu hai chấm/);
});
test('unsupported questions disclose the rule based limitation', () => {
  assert.match(offlineTutor('Thời tiết hôm nay?', feedback), /chưa hiểu câu hỏi/);
});
