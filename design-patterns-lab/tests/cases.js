/**
 * runChecks 为原生页面、React 和命令行提供同一套逐关验收。每个用例单独创建所需对象，
 * 运行时保留用户当前的订单。等待返回的 Promise 后，就能按关卡顺序读取每个用例的结果。
 *
 * @param {typeof import('../src/patterns')} api 要检查的八个练习实现
 * @param {number} [only] 指定 1 至 8 的关卡号可单独运行一组，省略时运行全部
 * @returns {Promise<Array<{name: string, results: Array<{name: string, ok: boolean, message?: string}>}>>} 每关的名称与用例结果，失败时附带原因
 */
async function runChecks(api, only) {
  const groups = [];
  const pending = [];
  let current;
  function group(name, run) {
    // 先为每关创建结果组，再决定是否运行。只验收第 8 关时，依然可以通过 groups[7] 读取它。
    current = { name, results: [] };
    groups.push(current);
    if (!only || groups.length === only) run();
  }
  function test(name, fn) {
    // 先按声明顺序放入结果对象，把引用交给 evaluate。即使用例跨组完成，结果也会写回原来的位置。
    const result = { name, ok: false };
    current.results.push(result);
    pending.push(evaluate(fn, result));
  }
  async function evaluate(fn, result) {
    let timer;
    try {
      const value = fn();
      if (value && typeof value.then === 'function') {
        // 两秒内没有完成就把用例记为失败。Promise.race 只结束这里的等待，原任务仍可能继续运行。
        const timeout = new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('检查超时，请确认 Promise 能结束')), 2000);
        });
        await Promise.race([value, timeout]);
      }
      result.ok = true;
    } catch (error) {
      result.message = String(error?.message ?? error);
    } finally {
      clearTimeout(timer);
    }
  }
  // 数组逐项递归检查，可以发现座号或请求顺序的差异。其他值使用 Object.is，对象只有引用相同才算相等。
  function equal(actual, expected) {
    if (Array.isArray(expected)) {
      if (Array.isArray(actual) && actual.length === expected.length) {
        expected.forEach((item, index) => equal(actual[index], item));
        return;
      }
    } else if (Object.is(actual, expected)) return;
    throw new Error(`期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`);
  }
  function rejects(fn) {
    try { fn(); } catch (error) {
      if (error instanceof RangeError) return;
      throw error;
    }
    throw new Error('预期抛出 RangeError');
  }

  group('策略模式', () => {
    test('原价、会员八折和未知票种', () => {
      const quote = api.createPricing();
      equal(quote('standard', [4800, 4250]), 9050);
      equal(quote('member', [101, 102]), 162);
      rejects(() => quote('missing', [4800]));
    });
    test('双人票每两张减 12 元，奇数张留一张原价', () => {
      const quote = api.createPricing();
      for (const [count, price] of [0, 4800, 8400, 13200, 16800].entries()) {
        equal(quote('pair', Array(count).fill(4800)), price);
      }
      equal(quote('pair', [100, 100]), 0);
    });
    test('调用方可注入新的计价规则', () => {
      const quote = api.createPricing({ festival: prices => prices.length * 2000 });
      equal(quote('festival', [4250, 4800]), 4000);
    });
  });

  group('适配器模式', () => {
    test('保留本地票源，拒绝未知来源', () => {
      const local = [{ id: 'A1', price: 1200, sold: false }];
      equal(api.adaptSeats('local', local)[0].id, 'A1');
      rejects(() => api.adaptSeats('other', []));
    });
    test('多排展平、座号去零、元转分、映射售出状态', () => {
      const input = [
        { line: 'A', seats: [
          { number: '01', yuan: '48.50', status: 'OPEN' },
          { number: '10', yuan: '19.99', status: 'TAKEN' },
        ] },
        { line: 'B', seats: [{ number: '02', yuan: '0.29', status: 'OPEN' }] },
      ];
      // 转换前先保存输入内容。最后再序列化一次，就能发现适配器是否顺带修改了原始库存。
      const before = JSON.stringify(input);
      const seats = api.adaptSeats('partner', input);
      equal(seats.map(s => [s.id, s.price, s.sold]), [
        ['A1', 4850, false], ['A10', 1999, true], ['B2', 29, false],
      ]);
      equal(JSON.stringify(input), before);
      equal(api.adaptSeats('partner', []), []);
    });
    test('未知库存状态抛出 RangeError', () => {
      rejects(() => api.adaptSeats('partner', [
        { line: 'C', seats: [{ number: '01', yuan: '48', status: 'UNKNOWN' }] },
      ]));
    });
  });

  group('观察者模式', () => {
    test('两个订阅者按注册顺序收到同一批座号', () => {
      const bus = api.createEvents();
      const seen = [];
      bus.subscribe(ids => seen.push('A:' + ids.join(',')));
      bus.subscribe(ids => seen.push('B:' + ids.join(',')));
      bus.emit(['A2', 'A3']);
      equal(seen, ['A:A2,A3', 'B:A2,A3']);
    });
    test('同一个函数可以独立订阅两次，重复取消无副作用', () => {
      const bus = api.createEvents();
      let calls = 0;
      const watch = () => calls++;
      const stop = bus.subscribe(watch);
      const other = bus.subscribe(watch);
      bus.emit([]);
      stop();
      stop();
      bus.emit([]);
      other();
      bus.emit([]);
      equal(calls, 3);
    });
    test('通知中取消订阅，从下一次生效', () => {
      const bus = api.createEvents();
      const seen = [];
      bus.subscribe(() => { seen.push('A'); stop(); });
      const stop = bus.subscribe(() => seen.push('B'));
      bus.emit([]);
      bus.emit([]);
      equal(seen, ['A', 'B', 'A']);
    });
  });

  group('命令模式', () => {
    // 用加法执行、减法撤销。不同命令改变不同的数值，因此每次读 value 都能看出是哪条命令生效。
    function setup() {
      const history = api.createHistory();
      let value = 1;
      return {
        history, value: () => value,
        run(n) { history.execute({ execute() { value += n; }, undo() { value -= n; } }); },
      };
    }
    test('空历史安全，多步撤销按后进先出执行', () => {
      const { history, run, value } = setup();
      history.undo();
      history.redo();
      run(2);
      run(5);
      equal([value(), history.canUndo, history.canRedo], [8, true, false]);
      history.undo();
      equal(value(), 3);
      history.undo();
      equal([value(), history.canUndo, history.canRedo], [1, false, true]);
    });
    test('多步重做还原结果', () => {
      const { history, run, value } = setup();
      run(5);
      run(3);
      history.undo();
      history.undo();
      history.redo();
      equal(value(), 6);
      history.redo();
      equal([value(), history.canRedo], [9, false]);
    });
    test('撤销后新建命令将丢弃旧分支', () => {
      const { history, run, value } = setup();
      run(7);
      history.undo();
      run(3);
      history.redo();
      equal([value(), history.canRedo], [4, false]);
    });
  });

  group('状态模式', () => {
    test('可选席检查上限，满额时仍可取消，已售不可选', () => {
      const seat = api.createSeat('available');
      equal([seat.label, seat.click(false), seat.click(true)], ['可选', 'select', 'full']);
      seat.setState('selected');
      equal([seat.label, seat.click(true)], ['已选', 'remove']);
      seat.setState('sold');
      equal([seat.label, seat.click(false)], ['已售', 'sold']);
    });
    test('锁座时切换标签和点击行为，解锁后恢复', () => {
      const seat = api.createSeat('selected');
      seat.setState('locked');
      equal([seat.label, seat.click(false)], ['已锁定', 'locked']);
      seat.setState('selected');
      equal(seat.click(false), 'remove');
    });
    test('新增状态对象可以接管标签和点击行为', () => {
      const seat = api.createSeat('available', {
        balcony: { label: '楼座', click: full => full ? 'full' : 'balcony' },
      });
      seat.setState('balcony');
      equal([seat.label, seat.click(false), seat.click(true)], ['楼座', 'balcony', 'full']);
    });
  });

  group('有限状态机', () => {
    const step = api.transition;
    test('只有 1 至 4 张的整数订单才能锁座', () => {
      for (const count of [0, -1, 1.5, 5, '2']) equal(step('selecting', 'LOCK', count), 'selecting');
      for (const count of [1, 2, 3, 4]) equal(step('selecting', 'LOCK', count), 'locked');
    });
    test('锁定后可以解锁、超时或确认出票', () => {
      equal(step('locked', 'RELEASE', 2), 'selecting');
      equal(step('locked', 'TIMEOUT', 2), 'selecting');
      equal(step('locked', 'CONFIRM', 2), 'confirmed');
    });
    test('禁止跳步，拒绝未知事件，出票后不能回退', () => {
      for (const event of ['LOCK', 'RELEASE', 'TIMEOUT', 'CONFIRM', 'OTHER']) {
        equal(step('confirmed', event, 2), 'confirmed');
        if (event !== 'LOCK') equal(step('selecting', event, 2), 'selecting');
      }
      equal(step('locked', 'LOCK', 2), 'locked');
      equal(step('locked', 'OTHER', 2), 'locked');
    });
  });

  group('责任链模式', () => {
    test('多个条件不满足时，只返回第一个拦截原因', () => {
      const check = api.createChain([
        req => req.loggedIn ? null : '请先登录',
        req => req.onSale ? null : '该场次已停售',
        req => req.available ? null : '座位已被占用',
      ]);
      equal(check({ loggedIn: false, onSale: false, available: false }), '请先登录');
      equal(check({ loggedIn: true, onSale: false, available: false }), '该场次已停售');
    });
    test('将同一请求按顺序传递，拦截后不调用后续处理器', () => {
      const calls = [];
      const request = Object.freeze({ ticket: 'student' });
      const check = api.createChain([
        req => { calls.push('A'); equal(req === request, true); return null; },
        req => { calls.push('B'); equal(req === request, true); return '需要学生证'; },
        () => { calls.push('C'); return null; },
      ]);
      equal(check(request), '需要学生证');
      equal(calls, ['A', 'B']);
    });
    test('空链和全部通过返回 null，同一条链每次从头检查', () => {
      equal(api.createChain([])({}), null);
      const calls = [];
      const check = api.createChain(Object.freeze([
        req => { calls.push(1); return req.closed ? '已关闭' : null; },
        () => { calls.push(2); return null; },
      ]));
      equal(check({ closed: true }), '已关闭');
      equal(check({ closed: false }), null);
      equal(calls, [1, 1, 2]);
    });
  });
  group('异步责任链', () => {
    // 即使所有请求都提前发出，最终提示仍可能正确。额外检查 calls 才能验证拦截后没有继续调用。
    test('登录或场次拦截时，后续接口一次都不能发出', async () => {
      const calls = [];
      const check = api.createAsyncChain([
        async req => { calls.push('登录'); return req.login ? null : '请先登录'; },
        async () => { calls.push('场次'); return '该场次已停售'; },
        async () => { calls.push('座位'); return '座位已被占用'; },
      ]);
      equal(await check({ login: false }), '请先登录');
      equal(calls, ['登录']);
      calls.length = 0;
      equal(await check({ login: true }), '该场次已停售');
      equal(calls, ['登录', '场次']);
    });
    test('等上一个接口返回后再发下一个，空链和全部通过返回 null', async () => {
      const empty = api.createAsyncChain([])({});
      if (!empty || typeof empty.then !== 'function') throw new Error('check 应返回 Promise');
      equal(await empty, null);
      const events = [];
      const request = Object.freeze({ id: 42 });
      const handler = name => async req => {
        equal(req === request, true);
        events.push(name + '发出');
        // 把响应推迟到下一轮任务。若 B 在 A 返回前发出，events 就会暴露这两次调用发生了重叠。
        await new Promise(resolve => setTimeout(resolve, 0));
        events.push(name + '返回');
        return null;
      };
      const check = api.createAsyncChain(Object.freeze([handler('A'), handler('B')]));
      equal(events, []);
      equal(await check(request), null);
      equal(events, ['A发出', 'A返回', 'B发出', 'B返回']);
    });
    test('接口拒绝时原样传递异常，后续请求不发出，同一条链可重试', async () => {
      const offline = new Error('网络断开');
      const calls = [];
      const check = api.createAsyncChain([
        async () => { calls.push('A'); return null; },
        async req => { calls.push('B'); if (req.offline) throw offline; return null; },
        async () => { calls.push('C'); return null; },
      ]);
      let caught;
      try { await check({ offline: true }); } catch (error) { caught = error; }
      if (caught !== offline) throw new Error('调用方应收到接口抛出的原始异常');
      equal(calls, ['A', 'B']);
      calls.length = 0;
      equal(await check({ offline: false }), null);
      equal(calls, ['A', 'B', 'C']);
    });
  });
  // 独立的验收用例可以一起等待。第 8 关要求串行执行的是同一次检查中的各条规则。
  await Promise.all(pending);
  return groups;
}

if (typeof module !== 'undefined') module.exports = runChecks;
