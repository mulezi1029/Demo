// 两家模拟票源都使用 6 排 × 10 座。供应商返回的行结构和金额单位不同。
function inventory(source) {
  const rows = ['A', 'B', 'C', 'D', 'E', 'F'];
  const sold = source === 'local'
    ? ['A3', 'A4', 'A8', 'B6', 'B7', 'C2', 'C5', 'C6', 'D8', 'D9', 'E3', 'E4', 'F7']
    : ['A2', 'B4', 'B5', 'C9', 'D3', 'E6', 'E7', 'F8', 'F9'];
  const columns = Array.from({ length: 10 }, (_, i) => i + 1);
  if (source === 'local') {
    return rows.flatMap(row => columns.map(n => ({
      id: row + n, price: 4800, sold: sold.includes(row + n),
    })));
  }
  return rows.map(line => ({
    line,
    seats: columns.map(n => ({
      number: String(n).padStart(2, '0'),
      yuan: '42.50',
      status: sold.includes(line + n) ? 'TAKEN' : 'OPEN',
    })),
  }));
}

// 第 7 关的模拟条件。每条规则只认识自己的异常，不决定下一步由谁检查。
const lockRules = [
  { id: 'login', label: '登录', fault: '未登录', error: '请先登录' },
  { id: 'sale', label: '场次', fault: '场次停售', error: '该场次已停售' },
  { id: 'seat', label: '座位', fault: '座位被占', error: '座位已被占用' },
];

// 本地模拟接口延迟，测试可以手动控制每次响应的时机。
function waitForResponse() {
  return new Promise(resolve => setTimeout(resolve, 550));
}

function createTheater(api, source = 'local', wait = waitForResponse) {
  const seats = api.adaptSeats(source, inventory(source));
  if (!Array.isArray(seats) || seats.length !== 60 ||
      seats.some(s => typeof s.id !== 'string' || !Number.isInteger(s.price) || typeof s.sold !== 'boolean')) {
    throw new TypeError('请检查座位列表的长度和 id、price、sold 字段');
  }
  const quote = api.createPricing();
  const history = api.createHistory();
  const changes = api.createEvents();
  const states = new Map(seats.map(seat => [seat.id, api.createSeat('available')]));
  let selected = ['D5', 'D6'];
  let phase = 'selecting';
  let plan = 'standard';
  const faults = new Set();
  let report = null;
  let checking = false;
  const editable = () => phase === 'selecting' && !checking;

  // 检查链
  const handlers = lockRules.map(rule => request => {
    const blocked = request.faults.has(rule.id);
    request.record(rule, blocked);
    return blocked ? rule.error : null;
  });
  const checkLock = api.createChain(handlers);
  const checkRemote = api.createAsyncChain(lockRules.map(rule => request => request.query(rule)));

  function preflight() {
    // 只记录真正被调用的处理器，不能根据最终提示推测执行过程。
    const trace = [];
    const result = checkLock({
      faults: new Set(faults),
      record(rule, blocked) {
        trace.push({ label: rule.label, status: blocked ? '拦截' : '通过' });
      },
    });
    for (const rule of lockRules) {
      if (!trace.some(step => step.label === rule.label)) {
        trace.push({ label: rule.label, status: '未执行' });
      }
    }
    // 练习中漏写 return 时，避免把 undefined 显示为「预检通过」。
    const reason = result === null || (typeof result === 'string' && result.length > 0)
      ? result : '第 7 关请返回 null 或非空字符串';
    report = { reason, trace };
    return reason === null;
  }

  // 第 8 关记录接口真正被调用的时刻。发出请求就计数，即使最后只显示首个错误。
  async function lockAsync(onProgress = () => {}) {
    if (!editable() || !selected.length) return phase;
    checking = true;
    const trace = lockRules.map(({ label }) => ({ label, status: '未发出' })); // 记录每个规则的请求状态
    let sent = 0;
    let finished = false;

    function publish(reason = null) {
      report = { reason, sent, pending: !finished, trace: trace.map(step => ({ ...step })) };
      onProgress();
    }
    
    async function query(rule) {
      const step = trace[lockRules.indexOf(rule)];
      sent++;
      step.status = '请求中';
      publish();
      try {
        await wait(rule.id);
        const blocked = faults.has(rule.id);
        step.status = blocked ? '拦截' : '通过';
        return blocked ? rule.error : null;
      } catch (error) {
        step.status = '请求失败';
        throw error;
      } finally {
        // 并发起步版可能有晚到的响应，不能覆盖最终结果或下一轮检查。
        if (!finished) publish();
      }
    }
    publish();
    let reason;
    try {
      const result = await checkRemote({ query });
      reason = result === null || (typeof result === 'string' && result.length > 0)
        ? result : '第 8 关请返回 null 或非空字符串';
      if (reason === null) {
        phase = api.transition(phase, 'LOCK', selected.length);
        syncStates();
      }
    } catch (error) {
      reason = '接口失败 · ' + String(error?.message ?? error);
    } finally {
      checking = false;
      finished = true;
      for (const step of trace) {
        if (step.status === '请求中') step.status = '已发出';
      }
      publish(reason);
    }
    return phase;
  }

  function syncStates() {
    for (const seat of seats) {
      const picked = selected.includes(seat.id);
      const status = picked && phase !== 'selecting' ? 'locked' : 'selected';
      states.get(seat.id).setState(seat.sold ? 'sold' : picked ? status : 'available');
    }
  }
  syncStates();

  function apply(ids) {
    report = null;
    selected = ids;
    syncStates();
    changes.emit([...ids]);
  }

  function change(next) {
    const previous = selected;
    const command = {
      execute: () => apply(next),
      undo: () => apply(previous),
    };
    history.execute(command);
  }

  function total(ticket) {
    const prices = seats.filter(seat => selected.includes(seat.id)).map(seat => seat.price);
    return quote(ticket, prices);
  }

  return {
    seats,
    get selected() { return [...selected]; },
    get phase() { return phase; },
    get checking() { return checking; },
    lockAsync,
    get plan() { return plan; },
    get lockChecks() {
      return lockRules.map(({ id, fault }) => ({ id, fault, active: faults.has(id) }));
    },
    get lockReport() { return report; },
    setFault(id, active) {
      if (!editable()) return;
      for (const rule of lockRules) {
        if (id !== 'all' && id !== rule.id) continue;
        if (active) faults.add(rule.id);
        else faults.delete(rule.id);
      }
      report = null;
    },
    get total() { return total(plan); },
    get canUndo() { return editable() && history.canUndo; },
    get canRedo() { return editable() && history.canRedo; },
    subscribe: fn => changes.subscribe(fn),
    label: id => states.get(id).label,
    setPlan(ticket) {
      if (!editable()) return;
      total(ticket); // 确认新策略可用，再切换票种。
      report = null;
      plan = ticket;
    },
    click(id) {
      if (checking) return 'disabled';
      const intent = states.get(id).click(selected.length >= 4);
      if (phase !== 'selecting') {
        return selected.includes(id) ? intent : 'disabled';
      }
      if (intent === 'select') change([...selected, id]);
      if (intent === 'remove') change(selected.filter(item => item !== id));
      return intent;
    },
    clear() {
      if (editable() && selected.length) change([]);
    },
    undo() { if (this.canUndo) history.undo(); },
    redo() { if (this.canRedo) history.redo(); },
    send(event) {
      if (checking) return phase;
      if (phase === 'selecting' && event === 'LOCK' && selected.length && !preflight()) {
        return phase;
      }
      phase = api.transition(phase, event, selected.length);
      if (phase === 'selecting') report = null;
      syncStates();
      return phase;
    },
  };
}

if (typeof module !== 'undefined') module.exports = { createTheater, inventory };
