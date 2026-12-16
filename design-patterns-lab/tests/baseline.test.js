const { test } = require('node:test');
const assert = require('node:assert/strict');
const patterns = require('../src/patterns');
const { createTheater } = require('../src/theater');

test('初始座位与两种基础票价', () => {
  const app = createTheater(patterns);
  assert.equal(app.seats.length, 60);
  assert.deepEqual(app.selected, ['D5', 'D6']);
  assert.equal(app.total, 9600);
  app.setPlan('member');
  assert.equal(app.total, 7680);
  assert.throws(() => app.setPlan('missing'), RangeError);
  assert.equal(app.plan, 'member');
});

test('不能选已售席，最多四座，满额仍能取消', () => {
  const app = createTheater(patterns);
  assert.equal(app.click('A3'), 'sold');
  app.click('A1');
  app.click('A2');
  assert.equal(app.click('B1'), 'full');
  assert.equal(app.click('D5'), 'remove');
  assert.deepEqual(app.selected, ['D6', 'A1', 'A2']);
  assert.equal(app.total, 14400);
});

test('清空后不能锁座，不同实例互不影响', () => {
  const a = createTheater(patterns);
  const b = createTheater(patterns);
  a.clear();
  assert.equal(a.total, 0);
  assert.equal(a.send('LOCK'), 'selecting');
  assert.equal(b.total, 9600);
});

test('锁定时无法改变座位、历史或票价，解锁后可以继续', () => {
  const app = createTheater(patterns);
  app.click('D6');
  assert.equal(app.send('LOCK'), 'locked');
  app.click('B2');
  app.clear();
  app.undo();
  app.redo();
  app.setPlan('member');
  assert.deepEqual(app.selected, ['D5']);
  assert.equal(app.total, 4800);
  assert.equal(app.send('RELEASE'), 'selecting');
  assert.equal(app.click('D5'), 'remove');
});

test('只在实际变化时通知，外部修改快照不影响选座', () => {
  const app = createTheater(patterns);
  const seen = [];
  const stop = app.subscribe(ids => { seen.push(ids.join(',')); ids.pop(); });
  app.click('A3');
  app.click('A1');
  assert.equal(app.total, 14400);
  app.selected.pop();
  assert.equal(app.selected.length, 3);
  app.clear();
  app.clear();
  stop();
  app.click('A1');
  assert.deepEqual(seen, ['D5,D6,A1', '']);
});
