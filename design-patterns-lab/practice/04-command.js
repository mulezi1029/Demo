// 04 命令模式 · node check.js 4
// 选座和清空已经封装成 { execute(), undo() }，见 src/theater.js。
// TODO 实现历史记录。撤销后执行新命令，要丢弃旧的重做分支。
function createHistory() {
  return {
    undoStack: [], // 撤销栈，用于记录后续需要撤销的命令
    redoStack: [], // 重做栈，用于记录后续需要重做的命令

    // 执行命令
    execute(command) {
      // 执行命令，如果执行过程中抛出错误，则打印错误信息
      try {
        command.execute();
        // 执行成功，将命令添加到撤销栈 undoStack 中
        this.undoStack.push(command);
        // 执行成功，清空重做栈 redoStack，避免重做栈中残留旧的命令
        this.redoStack = [];
      } catch (error) {
        console.error(error);
        return;
      }
    },

    // 撤销
    undo() {
      const command = this.undoStack.pop();
      if (command) {
        try {
          command.undo();
          this.redoStack.push(command);
        } catch (error) {
          console.error(error);
          return;
        }
      }
    },

    // 重做
    redo() {
      const command = this.redoStack.pop();
      if (command) {
        try {
        command.execute();
          this.undoStack.push(command);
        } catch (error) {
          console.error(error);
          return;
        }
      }
    },

    // 获取是否可以撤销
    get canUndo() {
      return this.undoStack.length > 0;
    },

    // 获取是否可以重做
    get canRedo() {
      return this.redoStack.length > 0;
    },
  };
}

if (typeof module !== 'undefined') module.exports = createHistory;
