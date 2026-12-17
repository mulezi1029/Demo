// 05 状态模式 · node check.js 5
// TODO 将文案和点击行为放进各状态对象。增加 locked，并支持 extra 注入。
// 例如 extra = { vip: { label: '贵宾席', click: full => 'vip' } }
// 座位只表达意图。由外层决定是否执行命令，避免在这里写订单或操作 DOM。
function createSeat(initial, extra = {}) {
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
  // 状态对象：封装了不同状态下的文案和点击行为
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
  let state = resolveState(initial);
  return {
    setState(next) { state = resolveState(next); },
    get label() { return state.label; },
    click(full) { return state.click(full); },
  };
}

if (typeof module !== 'undefined') module.exports = createSeat;
