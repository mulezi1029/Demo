// 05 状态模式 · node check.js 5
// TODO 将文案和点击行为放进各状态对象。增加 locked，并支持 extra 注入。
// 例如 extra = { vip: { label: '贵宾席', click: full => 'vip' } }
// 座位只表达意图。由外层决定是否执行命令，避免在这里写订单或操作 DOM。
function createSeat(initial, extra = {}) {
  let state = initial;
  return {
    setState(next) { state = next; },
    get label() {
      if (state === 'available') return '可选';
      if (state === 'selected') return '已选';
      if (state === 'sold') return '已售';
      return '不可选';
    },
    click(full) {
      if (state === 'available') return full ? 'full' : 'select';
      if (state === 'selected') return 'remove';
      if (state === 'sold') return 'sold';
      return 'disabled';
    },
  };
}

if (typeof module !== 'undefined') module.exports = createSeat;
