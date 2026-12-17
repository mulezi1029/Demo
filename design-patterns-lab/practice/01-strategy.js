// 第 1 关 · 策略模式。对同一批座位切换票种，运行 node check.js 1 验证总价。
/**
 * createPricing 组装计价规则，返回的 quote 负责按票种调用其中一条规则。
 * createTheater 为每张订单创建一次 quote。读订单总价时，total 会把当前票种和单价列表交给它。
 * 每条策略只接收以分为单位的单价数组，新增票种时可以通过 extra 注册算法。
 *
 * @param {Record<string, (prices: number[]) => number>} [extra] 追加的策略，同名时优先使用传入的版本
 * @returns {(plan: string, prices: number[]) => number} 计价函数，返回整单金额（分）
 * @throws {RangeError} 调用 quote 时指定的票种没有对应函数
 * @example
 * const quote = createPricing({ staff: () => 0 });
 * const prices = [4800, 4800, 4800];
 * quote('standard', prices); // 14400
 * quote('pair', prices);     // 13200，只有前两张能组成一对
 * quote('staff', prices);    // 0，使用调用方注册的规则
 */
function createPricing(extra = {}) {
  const sum = (prices) => prices.reduce((total, price) => total + price, 0);

  const strategies = {
    standard: sum,
    // 先把整单打八折再四舍五入。例如两张各 102 分的票合计 163 分，逐张取整会得到 164 分。
    member: prices => Math.round(sum(prices) * 0.8),
    pair: prices => {
      // 每满两张减 1200 分，奇数张剩下的一张没有优惠。优惠超过总价时按零元结算。
      const discount = Math.floor(prices.length / 2) * 1200;
      return Math.max(0, sum(prices) - discount);
    },
    ...extra,
  };

  // 闭包让 quote 记住这次创建的策略表。plan 由每次调用传入，所以换票种可以复用同一个函数。
  return function quote(plan, prices) {
    // 票种必须是策略表自己的属性且可以调用，防止把继承来的 toString 当成计价规则。
    if (!Object.hasOwn(strategies, plan) || typeof strategies[plan] !== 'function') {
      throw new RangeError('还没有这个票种的计价规则');
    }
    return strategies[plan](prices);
  };
}

if (typeof module !== 'undefined') module.exports = createPricing;
