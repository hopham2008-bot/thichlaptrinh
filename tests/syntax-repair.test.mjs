import test from 'node:test';
import assert from 'node:assert/strict';
import { knownSyntaxRepair, parseRepair } from '../lib/syntax-repair.ts';

test('adds missing colon without replacing learner logic', () => {
  const code = 'for number in range(1, 6)\n    print(number)\n';
  assert.equal(knownSyntaxRepair('python', code, 1).correctedCode, 'for number in range(1, 6):\n    print(number)\n');
});
test('handles parser reporting the following line', () => {
  assert.equal(knownSyntaxRepair('python', 'if ready\n    work()', 2).correctedCode, 'if ready:\n    work()');
});
test('does not guess inside quoted or multiline headers', () => {
  for (const source of ['if name == "a:b"', 'for x in range(', 'if ready:', '# if ready']) {
    assert.equal(knownSyntaxRepair('python', source, 1), undefined);
  }
  assert.equal(knownSyntaxRepair('javascript', 'if (ready)', 1), undefined);
});
test('accepts a complete structured repair', () => {
  assert.equal(parseRepair('```json\n{"explanation":"Thiếu :", "correctedCode":"if ready:\\n    work()"}\n```', 'if ready\n    work()').correctedCode, 'if ready:\n    work()');
});
test('rejects malformed, empty, unchanged and oversized model output', () => {
  for (const answer of ['not JSON', 'null', '{}', '{"explanation":"ok","correctedCode":""}', '{"explanation":"ok","correctedCode":"original"}', JSON.stringify({explanation:'ok',correctedCode:'x'.repeat(10001)})]) {
    assert.throws(() => parseRepair(answer, 'original'));
  }
});
test('explains actual punctuation change instead of a conflicting model claim', () => {
  const repair = parseRepair(JSON.stringify({ explanation: 'Sai return, cần dấu ngoặc tròn', correctedCode: 'function f() { return 1; }' }), 'function f() { return 1; ');
  assert.match(repair.explanation, /ngoặc nhọn/);
  assert.doesNotMatch(repair.explanation, /Sai return/);
});
test('closes unmatched block without counting braces in strings or comments', () => {
  const code = 'function cleanName(name) {\n // }\n return name + "{";\n';
  assert.equal(knownSyntaxRepair('javascript', code).correctedCode, code + '}\n');
  assert.equal(knownSyntaxRepair('javascript', 'const r = /{/;'), undefined);
  assert.equal(knownSyntaxRepair('javascript', 'function f() { return "unfinished'), undefined);
});
