// 01 策略模式 · node check.js 1
/**
 * 创建订单的计价函数。每种票价策略都接收单价数组，返回总价，金额统一用分。
 * src/theater.js 的 total 只负责收集已选座位的单价，切换票种时复用同一个 quote。
 * @param {Record<string, (prices: number[]) => number>} [extra] 自定义票种，同名时覆盖内置策略
 * @returns {(plan: string, prices: number[]) => number}
 * @example
 * const quote = createPricing({ staff: () => 0 });
 * quote('pair', [4800, 4800, 4800]); // 13200 分，第三张按原价
 */
function createPricing(extra = {}) {
  const sum = (prices) => prices.reduce((total, price) => total + price, 0);

  const strategies = {
    standard: sum,
    // 对整单打折后只取整一次，逐张取整可能造成总价相差一分。
    member: prices => Math.round(sum(prices) * 0.8),
    pair: prices => {
      // 每两张减 12 元。低价票的优惠最多抵扣到零元。
      const discount = Math.floor(prices.length / 2) * 1200;
      return Math.max(0, sum(prices) - discount);
    },
    ...extra,
  };

  // quote 通过闭包保留当前订单的策略表，每次调用再根据 plan 选择算法。
  return function quote(plan, prices) {
    // 只允许表中显式注册的函数，避免把原型上的 toString 等方法当作票种。
    if (!Object.hasOwn(strategies, plan) || typeof strategies[plan] !== 'function') {
      throw new RangeError('还没有这个票种的计价规则');
    }
    return strategies[plan](prices);
  };
}

if (typeof module !== 'undefined') module.exports = createPricing;
