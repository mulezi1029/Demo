// 01 策略模式 · 所有金额都用分。先跑 node check.js 1
// TODO 把分支改成可替换的计价函数，增加 pair，支持传入新的策略。
// extra 示例 { staff: prices => 0 }。未知票种仍抛 RangeError。
function createPricing(extra = {}) {
  return function quote(plan, prices) {
    const sum = prices.reduce((total, price) => total + price, 0);
    if (plan === 'standard') return sum;
    if (plan === 'member') return Math.round(sum * 0.8);
    throw new RangeError('还没有这个票种的计价规则');
  };
}

if (typeof module !== 'undefined') module.exports = createPricing;
