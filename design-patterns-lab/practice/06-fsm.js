// 第 6 关 · 有限状态机。运行 node check.js 6 检查整张订单允许的阶段变化。
/**
 * transition 根据当前阶段和事件计算下一阶段。它只返回阶段名，订单负责保存结果并同步各座位。
 * 例如 send('LOCK') 在预检通过后调用这里。超时事件由外部发出，状态机本身无需启动计时器。
 *
 * @param {string} phase 订单当前所处的 selecting、locked 或 confirmed 阶段
 * @param {string} event 要处理的事件，如 LOCK、RELEASE、TIMEOUT 或 CONFIRM
 * @param {number} count 已选座位数，决定是否满足锁座条件
 * @returns {string} 允许流转时返回目标阶段，未知阶段、未知事件或条件不满足时保留原值
 * @example
 * const phase = transition('selecting', 'LOCK', 2); // 'locked'
 * transition(phase, 'TIMEOUT', 2);                 // 'selecting'
 * transition('selecting', 'CONFIRM', 2);           // 'selecting'，不能跳过锁座直接出票
 */
function transition(phase, event, count) {
  const transitionMap = {
    selecting: {
      // 锁座要求 1 至 4 个座位。即使直接调用 transition，空单和非整数数量也无法通过。
      LOCK: (Number.isInteger(count) && count >= 1 && count <= 4) ? 'locked' : 'selecting',
    },
    locked: {
      RELEASE: 'selecting',
      CONFIRM: 'confirmed',
      TIMEOUT: 'selecting',
    },
    // confirmed 没有后续事件。用户点“重新选座”时，界面会创建另一张订单。
    confirmed: {},
  }
  // 阶段和事件都来自外部。两次查表都使用 hasOwn，让继承来的属性无法参与流转。
  if (!Object.hasOwn(transitionMap, phase)) {
    return phase;
  }
  // 事件只在当前阶段的表中查找。例如 CONFIRM 只在 locked 阶段有效。
  const events = transitionMap[phase];
  if (!Object.hasOwn(events, event)) {
    return phase;
  }
  return events[event];
}

if (typeof module !== 'undefined') module.exports = transition;
