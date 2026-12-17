// 第 4 关 · 命令模式。运行 node check.js 4 验证撤销、重做和改选后的历史记录。
/**
 * createHistory 返回一份操作历史。它负责决定下一条要执行的命令，命令本身负责修改业务数据。
 * theater.js 的 change 把修改前后的座号列表保存在命令里。一次清空无论涉及几个座位，都只入栈一次。
 *
 * @returns 可执行命令、撤销和重做的对象。读取 canUndo 和 canRedo 可检查两个栈是否有内容
 * @example
 * const history = createHistory();
 * let selected = ['D5', 'D6'];
 * const previous = selected;
 * history.execute({ execute() { selected = []; }, undo() { selected = previous; } });
 * history.undo(); // 恢复 D5 和 D6
 * history.redo(); // 再次清空
 */
function createHistory() {
  let undoStack = []
  let redoStack = []
  return {
    /** @param {{execute: () => void, undo: () => void}} command 一次完整操作，两个方法分别同步应用和还原变更 */
    execute(command) {
      try {
        // 命令成功执行后才进入撤销栈。执行期间抛错时，保留原来的两份操作历史。
        command.execute();
        undoStack.push(command);
        // 撤销选中 A1 后又选了 B2，就从当前位置开始新的操作序列，之前的 A1 不再可重做。
        redoStack.length = 0;
      } catch (error) {
        console.error(error);
        return;
      }
    },

    // 取出最近成功执行的命令，还原它并放入重做栈。空栈没有可还原的操作。
    undo() {
      const command = undoStack.pop();
      if (command) {
        try {
          command.undo();
          redoStack.push(command);
        } catch (error) {
          console.error(error);
          // 撤销失败就把命令放回原位供下次重试。命令已产生的业务副作用需要由命令自行处理。
          undoStack = undoStack.concat([command]);
        }
      }
    },

    // 重做只调用命令自身的 execute。若调用 history.execute，会把后面还能重做的命令一并清空。
    redo() {
      const command = redoStack.pop();
      if (command) {
        try {
          command.execute();
          undoStack.push(command);
        } catch (error) {
          console.error(error);
          // 重放失败时恢复重做栈顶，下一次 redo 仍会尝试同一条命令。
          redoStack = redoStack.concat([command]);
        }
      }
    },

    // 这两个 getter 只描述操作历史。订单还会检查是否正在预检、是否锁座，再决定能否操作。
    get canUndo() {
      return undoStack.length > 0;
    },

    get canRedo() {
      return redoStack.length > 0;
    },
  };
}

if (typeof module !== 'undefined') module.exports = createHistory;
