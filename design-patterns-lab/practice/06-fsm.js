// 06 订单有限状态机 · node check.js 6
/**
 * 按订单阶段和事件查表，算出下一阶段。调用方保存结果，再通知各个座位切换状态。
 * 时间由外部控制，点击「模拟超时」和真实计时器都可以发出 TIMEOUT 事件。
 * @param {string} phase 当前阶段，通常为 selecting、locked 或 confirmed
 * @param {string} event 订单事件，如 LOCK、RELEASE、CONFIRM、TIMEOUT
 * @param {number} count 已选座位数量，只有 LOCK 需要检查
 * @returns {string} 下一阶段，当前阶段不接受该事件时返回原值
 */
function transition(phase, event, count) {
  const transitionMap = {
    selecting: {
      // 锁座的守卫条件。即使绕过界面的按钮限制，空订单也无法进入 locked。
      LOCK: (Number.isInteger(count) && count >= 1 && count <= 4) ? 'locked' : 'selecting',
    },
    locked: {
      RELEASE: 'selecting',
      CONFIRM: 'confirmed',
      TIMEOUT: 'selecting',
    },
    // 已出票是终态。「重新选座」会创建新订单，旧订单没有回退路径。
    confirmed: {},
  }
  // 两层查表都只接收自有属性，防止把原型上的属性当作合法阶段或事件。
  if (!Object.hasOwn(transitionMap, phase)) {
    return phase;
  }
  // 例如 selecting 下没有 CONFIRM，直接出票的请求会被忽略。
  const events = transitionMap[phase];
  if (!Object.hasOwn(events, event)) {
    return phase;
  }
  return events[event];
}

if (typeof module !== 'undefined') module.exports = transition;
