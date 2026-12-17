// 两个界面共用这份订单逻辑。跟读时可以从一次真实操作入手。
// 点 A1    → click → change → history.execute → apply → changes.emit
// 同步锁座 → send('LOCK') → preflight → transition → syncStates
// 异步锁座 → lockAsync → checkRemote → transition → syncStates

// 两家模拟票源都使用 6 排 × 10 座。第 2 关负责统一座位结构、座号和金额单位。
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

// 第 7、8 关共用这组规则。数组顺序决定优先级，fault 对应复选框，error 是拦截提示。
const lockRules = [
  { id: 'login', label: '登录', fault: '未登录', error: '请先登录' },
  { id: 'sale', label: '场次', fault: '场次停售', error: '该场次已停售' },
  { id: 'seat', label: '座位', fault: '座位被占', error: '座位已被占用' },
];

// 本地模拟接口延迟，测试可以手动控制每次响应的时机。
function waitForResponse() {
  return new Promise(resolve => setTimeout(resolve, 550));
}

/**
 * 创建一张独立的模拟订单。切换票源或重置时重新创建，避免沿用旧订单的历史和订阅。
 * @param {typeof import('./patterns')} api 八关的实现，分别负责计价、库存、选座和锁座
 * @param {'local' | 'partner'} [source] 默认使用自营票源
 * @param {(ruleId: string) => Promise<void>} [wait] 控制模拟接口何时返回，测试也可让它拒绝
 */
function createTheater(api, source = 'local', wait = waitForResponse) {
  // 在入口统一库存。后面的计价、选座和渲染只依赖 id、price、sold。
  const seats = api.adaptSeats(source, inventory(source));
  if (!Array.isArray(seats) || seats.length !== 60 ||
      seats.some(s => typeof s.id !== 'string' || !Number.isInteger(s.price) || typeof s.sold !== 'boolean')) {
    throw new TypeError('请检查座位列表的长度和 id、price、sold 字段');
  }
  const quote = api.createPricing();
  const history = api.createHistory();
  const changes = api.createEvents();
  // 第 5 关按座号保存每个座位的状态对象，第 6 关用一个 phase 表示整张订单的阶段。
  const states = new Map(seats.map(seat => [seat.id, api.createSeat('available')]));
  let selected = ['D5', 'D6'];
  let phase = 'selecting';
  let plan = 'standard';
  // faults 是下一次预检的输入，report 是最近一次的执行记录。改选或改条件时清空旧记录。
  const faults = new Set();
  let report = null;
  // 异步预检期间订单仍在 selecting。单独用 checking 暂停编辑，防止检查中途换座。
  let checking = false;
  const editable = () => phase === 'selecting' && !checking;

  // 组装阶段只创建函数。第 7 关直接读取异常集合，第 8 关由处理器调用本轮的 query。
  // 两条链都可以反复调用，具体的异常条件和执行记录在每次锁座时传入。
  const handlers = lockRules.map(rule => request => {
    const blocked = request.faults.has(rule.id);
    request.record(rule, blocked);
    return blocked ? rule.error : null;
  });
  const checkLock = api.createChain(handlers);
  const checkRemote = api.createAsyncChain(lockRules.map(rule => request => request.query(rule)));

  // 第 7 关。「锁定座位」走同步链，返回值决定是否把 LOCK 交给订单状态机。
  function preflight() {
    // 每条实际运行的规则都会调用 record。只看最终提示无法判断后续规则是否也运行过。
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
    // 只有显式返回 null 才放行。漏写 return 得到的 undefined 会触发练习提示。
    const reason = result === null || (typeof result === 'string' && result.length > 0)
      ? result : '第 7 关请返回 null 或非空字符串';
    report = { reason, trace };
    return reason === null;
  }

  /**
   * 第 8 关。「异步锁座」使用同一组规则，全部放行后直接向状态机提交一次 LOCK。
   * @param {() => void} [onProgress] 界面在每次回调时读取最新的 lockReport
   * @returns {Promise<string>} 本轮结束时的订单阶段，拦截原因保存在 lockReport.reason
   */
  async function lockAsync(onProgress = () => {}) {
    if (!editable() || !selected.length) return phase;
    // 在第一次等待之前就禁止再次提交。无论检查结果如何，finally 都会解除这个标记。
    checking = true;
    const trace = lockRules.map(({ label }) => ({ label, status: '未发出' }));
    let sent = 0;
    // finished 只属于本轮，用来识别迟到的响应。下一轮会有自己的标记。
    let finished = false;

    function publish(reason = null) {
      // 逐项复制，避免下一次修改 step.status 时连已发布的记录也跟着变化。
      report = { reason, sent, pending: !finished, trace: trace.map(step => ({ ...step })) };
      onProgress();
    }

    async function query(rule) {
      const step = trace[lockRules.indexOf(rule)];
      // 在发出请求时计数。若未登录，正确的短路行为应让 sent 最终停在 1。
      sent++;
      step.status = '请求中';
      publish();
      try {
        await wait(rule.id);
        const blocked = faults.has(rule.id);
        step.status = blocked ? '拦截' : '通过';
        return blocked ? rule.error : null;
      } catch (error) {
        // 业务拦截返回提示字符串。接口故障在这里更新步骤，再抛给外层统一处理。
        step.status = '请求失败';
        throw error;
      } finally {
        // 即使练习中误用了并发请求，先结束的检查也不会被迟到的响应覆盖。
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
        // 异步链已经检查过这张订单。再调用 send('LOCK') 会重复执行第 7 关。
        phase = api.transition(phase, 'LOCK', selected.length);
        syncStates();
      }
    } catch (error) {
      reason = '接口失败 · ' + String(error?.message ?? error);
    } finally {
      checking = false;
      finished = true;
      // 链已结束但仍有请求未返回时，只保留「已发出」这一事实。
      for (const step of trace) {
        if (step.status === '请求中') step.status = '已发出';
      }
      publish(reason);
    }
    return phase;
  }

  // 把库存、已选座号和订单阶段合并成每个座位的状态。已售优先，锁座和出票后保留锁定标记。
  function syncStates() {
    for (const seat of seats) {
      const picked = selected.includes(seat.id);
      const status = picked && phase !== 'selecting' ? 'locked' : 'selected';
      states.get(seat.id).setState(seat.sold ? 'sold' : picked ? status : 'available');
    }
  }
  syncStates();

  // 第 3、4 关的交汇点。执行、撤销和重做都先同步座位，再通知计数器和选座记录。
  function apply(ids) {
    report = null;
    selected = ids;
    syncStates();
    changes.emit([...ids]);
  }

  // 每次选座都构造新数组，旧数组仍可供 undo 使用。闭包把变更前后两份列表保存在命令里。
  function change(next) {
    const previous = selected;
    const command = {
      execute: () => apply(next),
      undo: () => apply(previous),
    };
    history.execute(command);
  }

  // 第 1 关从这里接收已选座位的单价。订单内部都用分，界面显示时才换算成元。
  function total(ticket) {
    const prices = seats.filter(seat => selected.includes(seat.id)).map(seat => seat.price);
    return quote(ticket, prices);
  }

  return {
    seats,
    // 读到的是副本，调用方修改数组也无法绕过命令、历史和通知直接改选座。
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
    // 锁定只暂停历史操作。解锁或超时回到 selecting 后，原来的历史仍然可用。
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
    // 座位状态决定点击意图，订单负责判断能否执行。只有 select 和 remove 会写入历史。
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
    // 同步锁座先检查业务条件。解锁、超时和出票只需按第 6 关的迁移表处理。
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
