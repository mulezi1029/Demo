// 05 状态模式 · node check.js 5
// TODO 将文案和点击行为放进各状态对象。增加 locked，并支持 extra 注入。
// 例如 extra = { vip: { label: '贵宾席', click: full => 'vip' } }
// 座位只表达意图。由外层决定是否执行命令，避免在这里写订单或操作 DOM。
function createSeat(initial, extra = {}) {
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
  let state = initial;
  return {
    setState(next) { state = next; },
    get label() {
      if (!Object.hasOwn(stateMap, state)) {
        throw new RangeError('还没有这个状态的文案');
      }
      return stateMap[state].label;
    },
    click(full) {
      if (!Object.hasOwn(stateMap, state)) {
        throw new RangeError('还没有这个状态的点击行为');
      }
      return stateMap[state].click(full);
    },
  };
}

if (typeof module !== 'undefined') module.exports = createSeat;
