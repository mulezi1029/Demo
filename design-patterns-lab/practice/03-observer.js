// 第 3 关 · 观察者模式。运行 node check.js 3 验证多个订阅者的通知顺序与退订时机。
/**
 * createEvents 为一张订单创建订阅列表。返回对象的 subscribe 负责登记回调，emit 负责逐个通知。
 * 订单的 apply 只发布已选座号。页面用两个订阅分别更新次数和记录，可以独立停止任意一个。
 *
 * @returns 包含 subscribe 和 emit 的对象，两者通过闭包访问同一份订阅列表
 * @example
 * const changes = createEvents();
 * const log = [];
 * const stop = changes.subscribe(ids => log.push(ids));
 * changes.emit(['D5', 'D6']);
 * stop();
 * changes.emit([]); // log 仍只有第一条记录 [['D5', 'D6']]
 */
function createEvents() {
  const listeners = new Set();

  return {
    /**
     * 每调用一次 subscribe 就得到一份独立的订阅。
     * @param {(ids: string[]) => void} fn 在 emit 期间同步执行，接收最新的全部已选座号
     * @returns {() => void} 只取消本次订阅的函数，可以安全地重复调用
     */
    subscribe(fn) {
      // Set 会合并同一个函数引用。每次创建独立条目，同一函数注册两次就能收到两次通知。
      const listener = { fn };
      listeners.add(listener);
      // 退订函数只记住本次的 listener。再次删除它时，其他条目仍然有效。
      return () => {
        listeners.delete(listener);
      };
    },

    /** @param {string[]} ids 本次选座完成后的完整列表，清空座位时为 [] */
    emit(ids) {
      // 按注册顺序复制本轮名单。若 A 在通知中取消 B，B 从下一轮才停止接收。
      const currentListeners = Array.from(listeners);
      currentListeners.forEach(l => {
        try {
          // 每次回调都拿到独立的数组，前一个回调改动座号时不会污染后一个回调的数据。
          l.fn([...ids]);
        } catch (error) {
          // 记录当前回调同步抛出的异常，继续通知剩余的订阅者。
          console.error(error);
        }
      });
    },
  };
}

if (typeof module !== 'undefined') module.exports = createEvents;
