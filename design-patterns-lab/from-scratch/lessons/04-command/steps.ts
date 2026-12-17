import { show } from '../../support.ts'

// 2　朴素实现
let x = 10
x = 37
show(2, '移动后只剩终点', x, 37)

// 3　需求变化
const path = [10, 18, 26, 37]
path.pop()
show(3, '按每帧撤销只能回到', path.at(-1), 26)

// 4　逐步重构
const change = { before: 10, after: 37 }
show(4, '按一次手势保存', [change.before, change.after], [10, 37])
type Command = { execute(): void; undo(): void }
function createMove(before: number, after: number): Command {
  return {
    execute() {
      x = after
    },
    undo() {
      x = before
    },
  }
}
const done: Command[] = []
function commit(command: Command) {
  command.execute()
  done.push(command)
}
commit(createMove(change.before, change.after))
done.pop()?.undo()
show(4, '撤销一次', x, 10)

// 6　实现对比
const snapshot = { x }
x = 99
x = snapshot.x
show(6, '小快照也能复原', x, 10)

// 7　项目应用
let preview = x
for (const value of [18, 26, 37]) preview = value
if (preview !== x) commit(createMove(x, preview))
show(7, '三次预览，一条历史', [x, done.length], [37, 1])
