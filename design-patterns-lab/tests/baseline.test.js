// 运行 node --test 检查各模块在同一张订单中如何配合。若要单独定位某一关的行为，参见 tests/cases.js。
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
  assert.equal(a.lockReport, null);
  assert.equal(b.total, 9600);
});

test('预检拦截不触发 FSM，也不改变选座、票种、历史和通知', () => {
  // 只看 phase 无法确认预检是否阻止了 LOCK。保留真实的状态转换，同时记录传入的事件来验证调用顺序。
  const events = [];
  const app = createTheater({
    ...patterns,
    transition(phase, event, count) {
      events.push(event);
      return patterns.transition(phase, event, count);
    },
  });
  app.setPlan('member');
  app.click('A1');
  app.undo();
  const seen = [];
  app.subscribe(ids => seen.push(ids));
  app.setFault('seat', true);
  assert.equal(app.send('LOCK'), 'selecting');
  assert.equal(app.lockReport.reason, '座位已被占用');
  assert.deepEqual(app.lockReport.trace.map(step => step.status), ['通过', '通过', '拦截']);
  assert.deepEqual(events, []);
  assert.deepEqual(app.selected, ['D5', 'D6']);
  assert.equal(app.total, 7680);
  assert.equal(app.canRedo, true);
  assert.deepEqual(seen, []);

  app.setFault('seat', false);
  assert.equal(app.lockReport, null);
  assert.equal(app.send('LOCK'), 'locked');
  assert.deepEqual(app.lockReport.trace.map(step => step.status), ['通过', '通过', '通过']);
  assert.equal(app.send('TIMEOUT'), 'selecting');
  assert.equal(app.lockReport, null);
  assert.deepEqual(events, ['LOCK', 'TIMEOUT']);
  app.redo();
  assert.deepEqual(seen, [['D5', 'D6', 'A1']]);
});

test('预检面板根据实际调用区分未执行和通过，改选后清空结果', () => {
  // 只让登录规则有机会执行。报告应把场次和座位标为“未执行”，避免把没有记录误解成检查通过。
  const app = createTheater({ ...patterns, createChain: handlers => request => handlers[0](request) });
  app.setFault('login', true);
  app.send('LOCK');
  assert.deepEqual(app.lockReport.trace, [
    { label: '登录', status: '拦截' },
    { label: '场次', status: '未执行' },
    { label: '座位', status: '未执行' },
  ]);
  app.click('D5');
  assert.equal(app.lockReport, null);
});

test('检查链漏写返回值时提示第 7 关，订单保持可编辑', () => {
  const app = createTheater({ ...patterns, createChain: () => () => undefined });
  assert.equal(app.send('LOCK'), 'selecting');
  assert.match(app.lockReport.reason, /第 7 关.*null/);
});

test('异步预检期间阻止重复锁座和改单，全部通过后才进入 FSM', async () => {
  // 把 wait 替换为手动完成的 Promise。在调用 respond 之前，所有操作都确定发生在请求等待期间。
  let respond;
  const pending = new Promise(resolve => { respond = resolve; });
  const calls = [];
  const app = createTheater(patterns, 'local', id => {
    calls.push(id);
    return pending;
  });
  const first = app.lockAsync();
  assert.equal(app.checking, true);
  assert.equal(app.lockReport.pending, true);
  assert.equal(await app.lockAsync(), 'selecting');
  assert.equal(app.send('LOCK'), 'selecting');
  app.click('D5');
  app.clear();
  app.setPlan('member');
  app.setFault('all', true);
  assert.deepEqual(app.selected, ['D5', 'D6']);
  assert.equal(app.total, 9600);
  assert.equal(app.lockChecks.some(item => item.active), false);
  respond();
  assert.equal(await first, 'locked');
  assert.deepEqual(calls, ['login', 'sale', 'seat']);
  assert.equal(app.checking, false);
  assert.equal(app.lockReport.sent, 3);
  assert.equal(app.lockReport.pending, false);
  assert.equal(app.send('TIMEOUT'), 'selecting');
  assert.equal(app.lockReport, null);
  app.clear();
  assert.equal(await app.lockAsync(), 'selecting');
  assert.equal(calls.length, 3);
});

test('接口拒绝后恢复编辑，原订单可以再次异步锁座', async () => {
  let offline = true;
  const app = createTheater(patterns, 'local', async id => {
    if (offline && id === 'sale') throw new Error('网络断开');
  });
  assert.equal(await app.lockAsync(), 'selecting');
  assert.equal(app.checking, false);
  assert.match(app.lockReport.reason, /网络断开/);
  assert.equal(app.lockReport.trace[1].status, '请求失败');
  assert.equal(app.click('D6'), 'remove');
  assert.equal(app.lockReport, null);
  offline = false;
  assert.equal(await app.lockAsync(), 'locked');
  assert.deepEqual(app.selected, ['D5']);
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
  // 回调和调用者分别修改拿到的数组。后面再读座位数和总价，验证这两条路径都没有改动订单。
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
