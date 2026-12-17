// 06 订单有限状态机 · node check.js 6
// TODO 根据 README 的迁移表补齐 CONFIRM 和 TIMEOUT，检查 LOCK 的数量。
// 非法事件保持原状态。这个纯函数不操作计时器、座位、网络或 DOM。
function transition(phase, event, count) {
  const transitionMap = {
    selecting: {
      LOCK: (Number.isInteger(count) && count >= 1 && count <= 4) ? 'locked' : 'selecting',
    },
    locked: {
      RELEASE: 'selecting',
      CONFIRM: 'confirmed',
      TIMEOUT: 'selecting',
    },
    confirmed: {},
  }
  // 如果还没有这个状态，保持原状态(输入的状态不存在于transitionMap中)
  if (!Object.hasOwn(transitionMap, phase)) {
    return phase;
  }
  // 如果还没有这个事件，保持原状态(输入的事件不存在于transitionMap[phase]中)
  const events = transitionMap[phase];
  if (!Object.hasOwn(events, event)) {
    return phase;
  }
  // 返回下一个状态
  return events[event];
}

if (typeof module !== 'undefined') module.exports = transition;
