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
  const nextPhase = transitionMap[phase]?.[event];
  return nextPhase || phase;
}

if (typeof module !== 'undefined') module.exports = transition;
