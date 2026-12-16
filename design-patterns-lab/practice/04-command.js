// 04 命令模式 · node check.js 4
// 选座和清空已经封装成 { execute(), undo() }，见 src/theater.js。
// TODO 实现历史记录。撤销后执行新命令，要丢弃旧的重做分支。
function createHistory() {
  return {
    execute(command) {
      command.execute();
    },
    undo() {},
    redo() {},
    get canUndo() { return false; },
    get canRedo() { return false; },
  };
}

if (typeof module !== 'undefined') module.exports = createHistory;
