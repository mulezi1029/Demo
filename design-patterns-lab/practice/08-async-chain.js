// 08 异步责任链 · node check.js 8
// handlers 是尚未发出请求的函数，调用 handler(request) 才会发出请求。
// 每次从第一项开始，把同一请求交给处理器。返回的 Promise 有三种结果。
//   兑现为 null       放行，才能发起下一次请求
//   兑现为非空字符串   拦截，返回该提示，后续接口不得调用
//   拒绝              原样传递异常，后续接口不得调用
// TODO 让接口按顺序执行。空链和全部通过返回 null，保留原数组供下次使用。
function createAsyncChain(handlers) {
  return async function check(request) {
    // 起步版提示正确，但登录结果回来之前，另外两个请求已经发出。
    for (const handler of handlers) {
      try {
        const result = await handler(request);
        if (result !== null) return result;
      } catch (error) {
        throw error;
      }
    }
    return null;
  };
}

if (typeof module !== 'undefined') module.exports = createAsyncChain;
