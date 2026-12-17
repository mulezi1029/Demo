// 08 异步责任链 · node check.js 8
/**
 * 第 7 关的异步版本。调用 handler(request) 才发出请求，等待上一步放行后再调用下一项。
 * @template T
 * @param {ReadonlyArray<(request: T) => Promise<string | null>>} handlers 尚未调用的异步处理器
 * @returns {(request: T) => Promise<string | null>} 返回异步检查函数，空链或全部通过时得到 null
 */
function createAsyncChain(handlers) {
  return async function check(request) {
    // 把调用放在循环里。若先用 map 调用所有处理器，即使依次 await，三个请求也已发出。
    for (const handler of handlers) {
      try {
        const result = await handler(request);
        // 业务拦截是正常返回的提示。例如场次停售时已发出两个请求，座位仍为「未发出」。
        if (result !== null) return result;
      } catch (error) {
        // 接口故障沿用原始异常，交给 lockAsync 显示。省略这层捕获和重抛也会自然传播。
        throw error;
      }
    }
    return null;
  };
}

if (typeof module !== 'undefined') module.exports = createAsyncChain;
