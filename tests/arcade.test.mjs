import test from 'node:test';
import assert from 'node:assert/strict';
import { levels } from '../lib/arcade/levels.ts';
import { initialState, move, shortestRoute, rating, referenceSteps, totalStars } from '../lib/arcade/engine.ts';
import { runGame } from '../lib/arcade/interpreter.ts';
import { totalXP, isUnlocked, badges } from '../lib/arcade/progress.ts';
import { lessons } from '../lib/curriculum.ts';

test('every arcade level links to an existing lesson', () => {
  for (const level of levels) {
    assert.ok(lessons.some(lesson => lesson.id === level.lessonId), `level ${level.id}: ${level.lessonId}`);
  }
});

for (const level of levels) {
  test(`level ${level.id}: rectangular, solvable, replayed by interpreter with all items`, () => {
    assert.ok(level.map.every(row => row.length === level.map[0].length));
    assert.equal(level.map.join('').split('S').length - 1, 1);
    assert.equal(level.map.join('').split('G').length - 1, 1);
    const route = shortestRoute(level);
    const result = runGame(level, route.map(d => `move${d}();`).join('\n'));
    assert.equal(result.error, undefined);
    assert.ok(result.state.won);
    assert.equal(result.state.stars.length, totalStars(level));
    assert.equal(result.frames.length, route.length);
    assert.equal(rating(level, result.state), 3);
    assert.equal(referenceSteps(level), route.length);
  });
}
test('for, while, if/else, reusable functions, sensors use live game state', () => {
  assert.ok(runGame(levels[1], 'for (let i=0;i<6;i++) { moveRight(); }').state.won);
  assert.ok(runGame(levels[1], 'while (!isAtGoal()) { if (!isWallAhead()) { moveRight(); } else { break; } }').state.won);
  assert.ok(runGame(levels[1], 'let n=2; function twice() { for(let i=0;i<n;i++){moveRight();} } twice();twice();twice();').state.won);
  assert.ok(runGame(levels[1], 'let i=0; while(true) { if(i===6) { break; } moveRight(); i++; }').state.won);
});
test('wall collision stops and preserves last legal position', () => {
  const result = runGame(levels[0], 'moveUp();moveRight();');
  assert.match(result.error, /tường/); assert.equal(result.state.steps, 0); assert.equal(result.state.x, 1);
});
test('door requires key and goal requires all items', () => {
  assert.match(runGame(levels[4], 'moveRight();moveRight();moveRight();').error, /cửa khóa/);
  const fixture = { ...levels[0], map: ['#######','#S.G*K#','#######'], maxSteps: 20 };
  assert.equal(runGame(fixture, 'moveRight();moveRight();').state.won, false);
});
test('bounded empty loops, recursion, source size and parse depth', () => {
  assert.match(runGame(levels[0], 'while(true) {}').error, /6.000/);
  assert.match(runGame(levels[0], 'function f(){f();} f();').error, /quá sâu/);
  assert.match(runGame(levels[0], ' '.repeat(10001)).error, /10.000/);
  assert.ok(runGame(levels[0], 'if('+ '('.repeat(100) + 'true' + ')'.repeat(100) +'){}').error);
});
test('rejects DOM, network, filesystem, properties and API replacement', () => {
  for (const code of ['fetch();','window.alert();','document.body;','process.exit();','eval();','new Function();','let moveRight=1;','function moveRight(){}','globalThis;']) {
    const result = runGame(levels[0], code); assert.ok(result.error, code); assert.equal(result.state.steps, 0);
  }
});
test('syntax reports line and expected token before any robot moves', () => {
  const result = runGame(levels[0], 'moveRight();\nmoveRight()');
  assert.match(result.error, /Dòng 2.*;/); assert.equal(result.state.steps, 0);
});
test('ratings reward best path; progress XP is derived, not incremented per play', () => {
  const progress = [{levelId:1,bestSteps:2,stars:3}];
  assert.equal(totalXP(progress),150); assert.equal(totalXP([...progress]),150);
  assert.equal(isUnlocked(progress,2),true); assert.equal(isUnlocked(progress,3),false);
  assert.equal(badges(progress)[0].earned,true);
  assert.equal(rating(levels[0], {...initialState(levels[0]),won:true,steps:4}),1);
});
test('step limit is enforced by engine even for otherwise valid moves', () => {
  const level = {...levels[0],maxSteps:1};
  const state = move(level,initialState(level),'Right');
  assert.throws(()=>move(level,state,'Left'),/giới hạn/);
});
