// 第 8 关 · 异步责任链。运行 node check.js 8 检查请求的发出顺序、拦截和失败重试。
/**
 * createAsyncChain 组装异步规则，返回的 check 每次调用都开启一轮检查。
 * 订单的 lockAsync 等待检查结果，只有收到 null 才提交 LOCK。业务拦截返回提示，接口失败则抛出异常。
 *
 * @template T
 * @param {ReadonlyArray<(request: T) => Promise<string | null>>} handlers 准备按顺序调用的异步函数
 * @returns {(request: T) => Promise<string | null>} 异步检查函数。等待后得到首条拦截提示或 null，失败时抛出原异常
 * @example
 * const check = createAsyncChain([
 *   async order => order.loggedIn ? null : '请先登录',
 *   async order => order.onSale ? null : '场次停售',
 * ]);
 * await check({ loggedIn: false, onSale: false }); // '请先登录'，不会发出场次请求
 */
function createAsyncChain(handlers) {
  return async function check(request) {
    // 调用 handler 才会发请求。把调用和 await 放在同一轮循环里，上一项通过后才启动下一项。
    // 如果先用 map 调用所有函数，再依次等待结果，第一项拦截时后续请求已经发出了。
    for (const handler of handlers) {
      try {
        const result = await handler(request);
        // 例如第二项返回“场次停售”，本轮直接结束。面板只应统计登录、场次两个请求。
        if (result !== null) return result;
      } catch (error) {
        // 原样抛出错误，让 lockAsync 区分接口故障和业务拦截。下一次调用 check 仍会从头检查。
        throw error;
      }
    }
    return null;
  };
}

if (typeof module !== 'undefined') module.exports = createAsyncChain;
