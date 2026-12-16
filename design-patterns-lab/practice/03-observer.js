// 03 观察者模式 · node check.js 3
// TODO 让两个订阅者都能收到选座通知。每次订阅都能独立取消。
// 本轮开始时的订阅者都应收到本轮通知，订阅变更从下一轮生效。
function createEvents() {
  let listener;
  return {
    subscribe(fn) {
      listener = fn;
      return () => {
        if (listener === fn) listener = undefined;
      };
    },
    emit(ids) {
      listener?.(ids);
    },
  };
}

if (typeof module !== 'undefined') module.exports = createEvents;
