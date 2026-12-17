// 07 责任链模式 · node check.js 7
// handlers 是按执行顺序排好的同步处理函数。每个 handler(request) 返回：
//   null       本关放行，将同一请求交给下一位
//   非空字符串   本关拦截，立即返回这条消息，后续处理函数不能执行
// TODO 实现可重复使用的检查链。空链或全部放行返回 null。
// 不要写死登录、场次、座位等业务规则，也不要消耗或重排原数组。
function createChain(handlers) {
  return function check(request) {
    // 起步版会运行全部检查，最后一条错误还会盖掉前面的错误。
    for (const handler of handlers) {
      const result = handler(request);
      if (result !== null) {
        return result;
      }
    }
    return null;
  };
}

if (typeof module !== 'undefined') module.exports = createChain;
