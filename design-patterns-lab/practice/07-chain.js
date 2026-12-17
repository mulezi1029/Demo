// 07 责任链模式 · node check.js 7
/**
 * 组装同步检查链。影院在 src/theater.js 中排好登录、场次、座位的顺序。
 * 每条规则只检查自己的条件，返回 null 就放行，返回非空字符串就拦截。
 * @template T
 * @param {ReadonlyArray<(request: T) => string | null>} handlers 按优先级排列的处理器
 * @returns {(request: T) => string | null} 返回第一条拦截提示，空链或全部通过时返回 null
 */
function createChain(handlers) {
  return function check(request) {
    // 每次调用都从第一项开始，原样传递同一个请求，重试时仍可复用整条链。
    for (const handler of handlers) {
      const result = handler(request);
      if (result !== null) {
        // 直接退出 check。未登录时，场次和座位处理器没有被调用，界面显示「未执行」。
        return result;
      }
    }
    return null;
  };
}

if (typeof module !== 'undefined') module.exports = createChain;
