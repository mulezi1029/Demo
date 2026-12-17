// 原生版的 theater 和 React 版的 model 都来自 createTheater。两种界面各自创建订单，共用这里的业务规则。
// 先看函数末尾返回的对象，从一个公开方法沿调用顺序阅读。
// 选中 A1    → click('A1') → change → history.execute → apply → syncStates → changes.emit
// 同步锁座   → send('LOCK') → preflight → 检查通过后执行 transition 和 syncStates
// 异步锁座   → lockAsync → 等待 checkRemote → 检查通过后执行 transition 和 syncStates

// 两种票源都提供 6 排座位，每排 10 座。自营库存按座列出，单价用分。合作库存按排分组，单价用元。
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

// 两条预检链按数组顺序检查。id 标识规则，fault 是复选框上的异常条件，error 是对应的拦截原因。
const lockRules = [
  { id: 'login', label: '登录', fault: '未登录', error: '请先登录' },
  { id: 'sale', label: '场次', fault: '场次停售', error: '该场次已停售' },
  { id: 'seat', label: '座位', fault: '座位被占', error: '座位已被占用' },
];

// 每次模拟请求都从这里取得一个延迟完成的 Promise。测试可以传入自己的 wait 控制响应时机。
function waitForResponse() {
  return new Promise(resolve => setTimeout(resolve, 550));
}

/**
 * createTheater 是创建购票模型的工厂函数。每次调用都返回一张独立的模拟订单。
 * 返回对象的方法和 getter 通过闭包共享这次调用的变量。比如 click 会更新 selected，
 * 之后读取 total 时，计价函数就能看到新的座位列表。不同实例各自保存选座、历史和订阅。
 *
 * @param {typeof import('./patterns')} api 八关的实现，提供计价、库存转换、通知、历史、状态和预检能力
 * @param {'local' | 'partner'} [source] 模拟票源，默认选用自营库存
 * @param {(ruleId: string) => Promise<void>} [wait] 模拟单次请求，可在测试中控制完成时间或抛出错误
 * @returns 订单实例。用属性查询当前状态，用方法执行操作，用 subscribe 监听选座变化
 * @example
 * const model = createTheater(patterns);
 * const before = model.selected; // ['D5', 'D6']
 * model.click('A1');             // 'select'，修改的是这张订单
 * model.selected;                // ['D5', 'D6', 'A1']，before 仍然只有两个座号
 * model.total;                   // 14400 分，三张自营标准票
 * model.undo();
 * model.total;                   // 9600 分，撤销后按原来的两座重新计算
 */
function createTheater(api, source = 'local', wait = waitForResponse) {
  // 第 2 关（适配器）把不同库存转成统一的 id、price、sold。先校验格式，后续模块即可共用 seats。
  const seats = api.adaptSeats(source, inventory(source));
  if (!Array.isArray(seats) || seats.length !== 60 ||
      seats.some(s => typeof s.id !== 'string' || !Number.isInteger(s.price) || typeof s.sold !== 'boolean')) {
    throw new TypeError('请检查座位列表的长度和 id、price、sold 字段');
  }
  const quote = api.createPricing();   // 第 1 关（策略）根据票种和单价列表报价
  const history = api.createHistory(); // 第 4 关（命令）管理本单的撤销栈和重做栈
  const changes = api.createEvents();  // 第 3 关（观察者）把选座结果发给各个订阅者

  // 第 5 关（状态模式）让每个座位决定自己的文案和点击行为。第 6 关（有限状态机）管理整张订单的 phase。
  // 例如锁座后，整张订单进入 locked，只有 selected 中的座位会显示锁定图标。
  const states = new Map(seats.map(seat => [seat.id, api.createSeat('available')]));
  let selected = ['D5', 'D6'];
  let phase = 'selecting';
  let plan = 'standard';
  // faults 记录用户勾选的异常，report 记录实际检查过程。条件或选座变化后，旧报告就失效了。
  const faults = new Set();
  let report = null;
  // 异步检查期间 phase 仍为 selecting。额外检查 checking，才能在收到结果前阻止换座和重复提交。
  let checking = false;
  const editable = () => phase === 'selecting' && !checking;

  // 第 7、8 关的责任链在创建订单时组装，每次锁座时再传入本轮请求。
  // 同步处理器查询 faults 并记录结果，异步处理器交给 query 发出模拟请求。
  const handlers = lockRules.map(rule => request => {
    const blocked = request.faults.has(rule.id);
    request.record(rule, blocked);
    return blocked ? rule.error : null;
  });
  const checkLock = api.createChain(handlers);
  const checkRemote = api.createAsyncChain(lockRules.map(rule => request => request.query(rule)));

  // 第 7 关的同步预检返回布尔值。send 只关心是否放行，界面则从 report 读取拦截原因和检查记录。
  function preflight() {
    // 用 record 区分“已通过”和“未执行”。例如第一项拦截时，后两项不会留下记录。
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
    // 约定 null 表示放行，非空字符串表示拦截。处理器漏写 return 时给出练习提示。
    const reason = result === null || (typeof result === 'string' && result.length > 0)
      ? result : '第 7 关请返回 null 或非空字符串';
    report = { reason, trace };
    return reason === null;
  }

  /**
   * 第 8 关的异步锁座入口。每轮检查独立记录进度，通过后向订单状态机提交 LOCK。
   * @param {() => void} [onProgress] 发布进度后调用，界面可从 model.lockReport 读取最新记录
   * @returns {Promise<string>} 最终的订单阶段。拦截或请求失败时保留原阶段，原因见 lockReport.reason
   */
  async function lockAsync(onProgress = () => {}) {
    if (!editable() || !selected.length) return phase;
    // 在第一次 await 之前暂停编辑。正常完成和异常退出都由 finally 恢复标记。
    checking = true;
    const trace = lockRules.map(({ label }) => ({ label, status: '未发出' }));
    let sent = 0;
    // finished 属于本轮调用，用于阻止迟到的响应继续发布进度。重试时会创建新的标记。
    let finished = false;

    function publish(reason = null) {
      // 为每一步都保存副本，后续请求改写 status 时，界面上一次拿到的报告仍保留原值。
      report = { reason, sent, pending: !finished, trace: trace.map(step => ({ ...step })) };
      onProgress();
    }

    async function query(rule) {
      const step = trace[lockRules.indexOf(rule)];
      // 计数发生在发出请求的时刻。登录就被拦截时，正确的异步链只会发出这一个请求。
      sent++;
      step.status = '请求中';
      publish();
      try {
        await wait(rule.id);
        const blocked = faults.has(rule.id);
        step.status = blocked ? '拦截' : '通过';
        return blocked ? rule.error : null;
      } catch (error) {
        // 规则拦截会返回业务提示。这里处理的是请求异常，先标记失败，再交给外层生成错误说明。
        step.status = '请求失败';
        throw error;
      } finally {
        // 练习中若并发发出了多个请求，结束后才返回的结果不能再覆盖本轮报告。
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
        // 这里已完成异步预检，直接更新阶段。若改用 send('LOCK')，会额外运行一遍同步预检。
        phase = api.transition(phase, 'LOCK', selected.length);
        syncStates();
      }
    } catch (error) {
      reason = '接口失败 · ' + String(error?.message ?? error);
    } finally {
      checking = false;
      finished = true;
      // 若链提前结束，仍在等待的请求只能确认已经发出，不能判定通过或拦截。
      for (const step of trace) {
        if (step.status === '请求中') step.status = '已发出';
      }
      publish(reason);
    }
    return phase;
  }

  // 库存中的已售标记优先。其余座位由 selected 和 phase 共同决定状态，出票后仍保留锁定标记。
  function syncStates() {
    for (const seat of seats) {
      const picked = selected.includes(seat.id);
      const status = picked && phase !== 'selecting' ? 'locked' : 'selected';
      states.get(seat.id).setState(seat.sold ? 'sold' : picked ? status : 'available');
    }
  }
  syncStates();

  // 选座、清空、撤销和重做都由 apply 写入座号。先同步状态再通知，
  // 订阅者收到 A1 时立刻读 model.label('A1')，就能得到“已选”。
  function apply(ids) {
    report = null;
    selected = ids;
    syncStates();
    changes.emit([...ids]);
  }

  // 每次 change 创建一条命令，闭包保存变更前后的两份列表。以选中 A1 为例，
  // 执行和重做使用 next（D5、D6、A1），撤销使用 previous（D5、D6）。
  function change(next) {
    const previous = selected;
    const command = {
      execute: () => apply(next),
      undo: () => apply(previous),
    };
    history.execute(command);
  }

  // 先用已选座号从库存取出单价，再把票种和单价交给 quote。金额一直用整数分，显示时才换成元。
  function total(ticket) {
    const prices = seats.filter(seat => selected.includes(seat.id)).map(seat => seat.price);
    return quote(ticket, prices);
  }

  // 这个返回对象是界面操作订单的统一入口。点击座位只需调用 model.click(id)，内部会协调状态、历史和通知。
  // 同一订单的对象引用保持不变。原生页在 render 时重新读取属性，React 的 useBooking 则调用
  // snapshot(model, source) 取得新快照，交给 React 触发下一次渲染。
  return {
    // seats 是初始库存，调用方应当只读使用。每个座位的当前文案由 label(id) 提供。
    seats,
    // 读取 selected 会触发 getter 并复制当前列表。对副本执行 push 不会直接改动订单。
    get selected() { return [...selected]; },
    get phase() { return phase; },
    get checking() { return checking; },
    // 对象属性简写，等价于 lockAsync: lockAsync，调用 model.lockAsync() 就会执行上面的异步函数。
    lockAsync,
    get plan() { return plan; },

    // lockChecks 列出可模拟的条件，setFault 勾选或取消条件，lockReport 显示最近一轮的进度和结果。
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
    // total 是派生值。每次读取都用最新的 plan 和 selected 计算，撤销或换票后无需手动同步金额。
    get total() { return total(plan); },
    // 历史中有命令且订单允许编辑时，才能撤销或重做。解锁后仍可使用锁座前的历史。
    get canUndo() { return editable() && history.canUndo; },
    get canRedo() { return editable() && history.canRedo; },
    // subscribe 只监听选座变化，返回退订函数。切换票种或订单阶段时，界面要主动重新读取属性。
    subscribe: fn => changes.subscribe(fn),
    label: id => states.get(id).label,
    setPlan(ticket) {
      if (!editable()) return;
      total(ticket); // 先试算，未知票种若抛错，原来的 plan 仍然有效。
      report = null;
      plan = ticket;
    },
    // 座位先给出点击意图，订单决定是否执行。自营初始订单点 A1 得到 select，点 A3 得到 sold。
    // 只有 select 和 remove 会创建命令。其余返回值供界面解释为什么无法操作。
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
    // 一次清空对应一条命令，用一次 undo 就可以同时找回所有座位。
    clear() {
      if (editable() && selected.length) change([]);
    },
    // 这两个方法通过 this 读取操作权限。作为回调传递时，用 () => model.undo() 保留调用对象。
    undo() { if (this.canUndo) history.undo(); },
    redo() { if (this.canRedo) history.redo(); },
    // send 返回处理后的阶段。LOCK 遇到业务拦截时仍返回 selecting，具体原因保存在 lockReport 中。
    // RELEASE（解锁）、TIMEOUT（超时）和 CONFIRM（出票）由状态机直接判断。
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
