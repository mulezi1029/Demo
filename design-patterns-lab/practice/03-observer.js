// 03 观察者模式 · node check.js 3
/**
 * 为一张订单创建独立的通知通道。选座变更时，计数器和选座记录各自处理同一轮通知。
 * @example
 * const changes = createEvents();
 * const stop = changes.subscribe(ids => console.log(ids));
 * changes.emit(['D5', 'D6']); // 收到当前全部已选座号
 * stop(); // 只取消这次订阅
 */
function createEvents() {
  const listeners = new Set();

  return {
    /**
     * @param {(ids: string[]) => void} fn 同步回调，收到变更后的座号列表
     * @returns {() => void} 可以重复调用的取消函数
     */
    subscribe(fn) {
      // Set 按对象身份去重。每次用新对象包装 fn，同一函数订阅两次也会留下两个条目。
      const listener = { fn };
      listeners.add(listener);
      // 闭包记住本次的条目。再次删除已经移除的条目不会影响其他订阅。
      return () => {
        listeners.delete(listener);
      };
    },

    /** @param {string[]} ids 当前所有已选座号，清空时传空数组 */
    emit(ids) {
      // 先固定本轮的通知名单。即使 A 在回调里取消 B，B 仍会收到本轮通知。
      const currentListeners = Array.from(listeners);
      currentListeners.forEach(l => {
        try {
          // 再为每位订阅者复制数据，防止一个回调修改数组后影响下一个回调。
          l.fn([...ids]);
        } catch (error) {
          // 隔离单个回调同步抛出的异常，让其余订阅者继续执行。
          console.error(error);
        }
      });
    },
  };
}

if (typeof module !== 'undefined') module.exports = createEvents;
