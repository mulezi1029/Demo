// 01 策略模式 · 所有金额都用分。先跑 node check.js 1
// TODO 把分支改成可替换的计价函数，增加 pair，支持传入新的策略。
// extra 示例 { staff: prices => 0 }。未知票种仍抛 RangeError。
function createPricing(extra = {}) {
  // 计算策略对象，默认支持 standard、member、pair 三种策略，并支持传入额外的策略
  
  const sum = (prices) => prices.reduce((total, price) => total + price, 0);

  const strategies = {
    standard: sum,
    member: prices => Math.round(sum(prices) * 0.8),
    pair: prices => {
      const discount = Math.floor(prices.length / 2) * 1200;
      return Math.max(0, sum(prices) - discount);
    },
    ...extra,
  };

  // 返回一个计价函数，根据传入的策略和价格计算总价
  return function quote(plan, prices) {
    // 如果策略不存在，抛出 RangeError
    if (!Object.hasOwn(strategies, plan) || typeof strategies[plan] !== 'function') {
      throw new RangeError('还没有这个票种的计价规则');
    }
    // 根据策略计算总价
    return strategies[plan](prices);
  };
}

if (typeof module !== 'undefined') module.exports = createPricing;
