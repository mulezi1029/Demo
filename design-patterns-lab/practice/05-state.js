// 第 5 关 · 状态模式。运行 node check.js 5 对比同一座位在不同状态下的点击结果。
/** @typedef {{label: string, click: (full: boolean) => string}} SeatState 一种座位状态对应的显示文案和点击规则 */

/**
 * createSeat 为一个座位创建独立对象。订单的 syncStates 调用 setState 切换规则，
 * 读取 label 和调用 click 时都使用当前规则。click 给出操作意图，订单再判断能否执行。
 *
 * @param {string} initial 创建时使用的状态名
 * @param {Record<string, SeatState>} [extra] 调用方可以新增状态，也可以覆盖内置状态
 * @returns 座位对象，包含 setState、label 和 click。click 的参数表示本单是否已经选满四座
 * @example
 * const seat = createSeat('available');
 * seat.click(true);  // 'full'，本单已满，不能再增加座位
 * seat.setState('selected');
 * seat.click(true);  // 'remove'，仍可取消已选座位
 * seat.setState('locked');
 * seat.click(false); // 'locked'，此时点击只提示锁定状态
 */
function createSeat(initial, extra = {}) {
  // 先从表中取出一组有效的 label 和 click。解析失败时赋值尚未发生，原有状态仍可用。
  function resolveState(state) {
    if (!Object.hasOwn(stateMap, state)) {
      throw new RangeError(`还没有这个状态：${state}`);
    }
    const { label, click } = stateMap[state];
    if (!label || typeof label !== 'string') {
      throw new RangeError(`还没有这个状态的文案：${state}`);
    }
    if (!click || typeof click !== 'function') {
      throw new RangeError(`还没有这个状态的点击行为：${state}`);
    }
    return { label, click };
  }
  // 每个状态把文案和行为放在一起。只有 available 需要根据 full 决定能否新增座位。
  const stateMap = {
    available: {
      label: '可选',
      click: (full) => full ? 'full' : 'select',
    },
    selected: {
      label: '已选',
      click: () => 'remove',
    },
    locked: {
      label: '已锁定',
      click: () => 'locked',
    },
    sold: {
      label: '已售',
      click: () => 'sold',
    },
    ...extra,
  }
  // 外部持有的座位对象保持不变。setState 替换闭包中的 state，下一次读文案和点击都会用新规则。
  let state = resolveState(initial);
  return {
    setState(next) { state = resolveState(next); },
    get label() { return state.label; },
    click(full) { return state.click(full); },
  };
}

if (typeof module !== 'undefined') module.exports = createSeat;
