// 04 命令模式 · node check.js 4
// 选座和清空已经封装成 { execute(), undo() }，见 src/theater.js。
// TODO 实现历史记录。撤销后执行新命令，要丢弃旧的重做分支。
function createHistory() {
  let undoStack = [] // 撤销栈，用于记录后续需要撤销的命令
  let redoStack = [] // 重做栈，用于记录后续需要重做的命令
  return {
    // 执行命令
    execute(command) {
      // 执行命令，如果执行过程中抛出错误，则打印错误信息
      try {
        command.execute();
        // 执行成功，将命令添加到撤销栈 undoStack 中
        undoStack.push(command);
        // 执行成功，清空重做栈 redoStack，避免重做栈中残留旧的命令
        redoStack.length = 0;
      } catch (error) {
        console.error(error);
        return;
      }
    },

    // 撤销
    undo() {
      const command = undoStack.pop(); // 从撤销栈中取出最后一个命令
      if (command) {
        try {
          command.undo(); // 执行撤销命令
          redoStack.push(command); // 将撤销的命令添加到重做栈中，用于后续重做
        } catch (error) {
          console.error(error);
          // 撤销失败，需要命令重新放入撤销栈中原来位置，以便后续重试
          undoStack = undoStack.concat([command]);
        }
      }
    },

    // 重做
    redo() {
      const command = redoStack.pop(); // 从重做栈中取出最后一个命令
      if (command) {
        try {
        command.execute(); // 执行重做命令
          undoStack.push(command); // 将重做命令添加到撤销栈中，用于后续撤销
        } catch (error) {
          console.error(error);
          // 重做失败，需要命令重新放入重做栈中原来位置，以便后续重试
          redoStack = redoStack.concat([command]);
        }
      }
    },

    // 获取是否可以撤销
    get canUndo() {
      return undoStack.length > 0; // 如果撤销栈中还有命令，则可以撤销
    },

    // 获取是否可以重做
    get canRedo() {
      return redoStack.length > 0; // 如果重做栈中还有命令，则可以重做
    },
  };
}

if (typeof module !== 'undefined') module.exports = createHistory;
