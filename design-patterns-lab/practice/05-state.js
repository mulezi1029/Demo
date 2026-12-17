// 05 状态模式 · node check.js 5
/** @typedef {{label: string, click: (full: boolean) => string}} SeatState */

/**
 * 每个座位都有自己的当前状态。界面读 label 和点击座位时，都会委托给这个状态对象。
 * click 返回操作意图，src/theater.js 决定是否执行选座命令。
 * @param {string} initial 初始状态名
 * @param {Record<string, SeatState>} [extra] 额外的状态定义，可覆盖同名状态
 * @example
 * const seat = createSeat('selected');
 * seat.click(true); // 'remove'，满座时仍能取消
 * seat.setState('locked');
 * seat.click(true); // 'locked'，同一个座位现在只能提示已锁定
 */
function createSeat(initial, extra = {}) {
  // 在切换前校验状态名、文案和行为。解析失败会抛错，当前状态不会被替换。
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
  // 只有可选席需要检查四座上限。已选、已锁定、已售各自决定如何响应点击。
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
  // 同一个上下文可以反复切换状态，外部始终通过同一套接口访问座位。
  let state = resolveState(initial);
  return {
    setState(next) { state = resolveState(next); },
    get label() { return state.label; },
    click(full) { return state.click(full); },
  };
}

if (typeof module !== 'undefined') module.exports = createSeat;
