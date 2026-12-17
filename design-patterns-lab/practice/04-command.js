// 04 命令模式 · node check.js 4
/**
 * 用两个栈保存可撤销和可重做的命令，栈顶始终是下一次操作的目标。
 * src/theater.js 的 change 把一次选座变化封装成一条命令。
 * 因此清空 D5、D6 后撤销一次，就能同时恢复两个座位。
 */
function createHistory() {
  let undoStack = []
  let redoStack = []
  return {
    /** @param {{execute: () => void, undo: () => void}} command 能执行和撤销的同步操作 */
    execute(command) {
      try {
        // 先执行再记入历史。命令抛错时，两边的栈都保持原样。
        command.execute();
        undoStack.push(command);
        // 例如撤销选 A1 后改选 B2，旧的 A1 操作就不能再重做。
        redoStack.length = 0;
      } catch (error) {
        console.error(error);
        return;
      }
    },

    // 撤销成功后把命令移到重做栈。空栈 pop 得到 undefined，订单保持不变。
    undo() {
      const command = undoStack.pop();
      if (command) {
        try {
          command.undo();
          redoStack.push(command);
        } catch (error) {
          console.error(error);
          // 把失败的命令放回原栈顶，保留重试顺序。业务数据的恢复由命令自身负责。
          undoStack = undoStack.concat([command]);
        }
      }
    },

    // 必须直接重放命令。调用上面的 execute 会清空剩余的重做记录。
    redo() {
      const command = redoStack.pop();
      if (command) {
        try {
          command.execute();
          undoStack.push(command);
        } catch (error) {
          console.error(error);
          // 重做失败时，下一次仍应重试这条命令。
          redoStack = redoStack.concat([command]);
        }
      }
    },

    // 这里只判断栈里有没有命令。订单锁定时能否操作，交给 createTheater 判断。
    get canUndo() {
      return undoStack.length > 0;
    },

    get canRedo() {
      return redoStack.length > 0;
    },
  };
}

if (typeof module !== 'undefined') module.exports = createHistory;
