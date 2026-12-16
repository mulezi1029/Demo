// 03 观察者模式 · node check.js 3
// TODO 让两个订阅者都能收到选座通知。每次订阅都能独立取消。
// 本轮开始时的订阅者都应收到本轮通知，订阅变更从下一轮生效。
function createEvents() {
  const listeners = new Set();   // 记录所有订阅者对象

  return {
    subscribe(fn) {
      // 1. 创建一个独立的订阅者对象，用户后续可独立取消该订阅
      const listener = { fn };
      // 2. 记录订阅者
      listeners.add(listener);
      // 3. 返回一个取消订阅的函数（将该订阅者对象从 listeners 中删除）
      return () => {
        listeners.delete(listener);
      };
    },

    emit(ids) {
      // 1. 复制一份 listeners 快照，避免在订阅的回调执行过程中会修改 listeners（如某订阅者的回调中会取消自己订阅或者其他人的订阅，导致遍历过程中 listeners 发生变化）
      const currentListeners = Array.from(listeners);
      // 2. 遍历并执行每个订阅者的 fn(ids)
      currentListeners.forEach(l => {
        try {
          l.fn([...ids]); // 使用扩展运算符复制一份 ids 快照，避免在订阅的回调执行过程中会修改 ids（如某订阅者的回调中修改了入参 ids 导致遍历过程中 ids 发生变化，从而影响其他订阅者的回调执行）
        } catch (error) {
          console.error(error); // 如果订阅者的回调执行过程中抛出错误，则打印错误信息,但不会影响其他订阅者的回调执行
        }
      });
    },
  };
}

// const events = createEvents();
// events.subscribe(ids => console.log('订阅者1', ids));
// events.subscribe(ids => console.log('订阅者2', ids));
// events.emit(['101', '102']);
// events.emit(['103', '104']);

if (typeof module !== 'undefined') module.exports = createEvents;
