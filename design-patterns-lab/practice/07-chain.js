// 第 7 关 · 同步责任链。运行 node check.js 7 检查哪条规则先拦截、后续规则是否跳过。
/**
 * createChain 接收规则列表，返回可重复调用的 check。组装时确定优先级，调用时才传入本次请求。
 * theater.js 把登录、场次、座位依次交给这条链。每条规则只处理自己的条件，返回 null 表示继续。
 *
 * @template T
 * @param {ReadonlyArray<(request: T) => string | null>} handlers 按优先级排列的同步规则
 * @returns {(request: T) => string | null} 检查函数，返回首条拦截提示。空链或全部放行时返回 null
 * @example
 * const check = createChain([
 *   order => order.loggedIn ? null : '请先登录',
 *   order => order.onSale ? null : '场次停售',
 * ]);
 * check({ loggedIn: false, onSale: false }); // '请先登录'，场次规则不会执行
 * check({ loggedIn: true, onSale: true });   // null，两项均通过
 */
function createChain(handlers) {
  return function check(request) {
    // 每次调用都从头遍历。规则拿到的是同一个请求对象，前面写入的执行记录会保留下来。
    for (const handler of handlers) {
      const result = handler(request);
      if (result !== null) {
        // 立即从 check 返回，后续规则不会执行。只有 null 表示放行，漏写 return 会把 undefined 交给预检。
        return result;
      }
    }
    return null;
  };
}

if (typeof module !== 'undefined') module.exports = createChain;
