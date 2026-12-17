import { show } from '../../support.ts'

// 2　朴素实现
let position = 10
const notifications: number[] = []
function oldMove(x: number) {
  position = x
  notifications.push(x)
}
oldMove(18)
show(2, '第一次移动', position, 18)

// 3　需求变化
oldMove(37)
// 旧版没有取消所需的初值。
show(3, '取消后仍留下两次写入', [position, notifications], [37, [18, 37]])

// 4　逐步重构
type Session = { start: number; preview: number }
const begin = (x: number): Session => ({ start: x, preview: x })
const trial = begin(10)
trial.preview = 37
show(4, '预览和起点分离', trial, { start: 10, preview: 37 })

type Move = (x: number) => number
type Rule = (x: number) => boolean
type Command = { execute(): void; undo(): void }

function createEditor(initial: number, strategy: Move, rules: Rule[]) {
  let x = initial
  // null 表示空闲。按下建立会话，结束、取消都丢弃会话。
  let active: Session | null = null
  const history: Command[] = []
  const listeners = new Set<(value: number) => void>()
  function write(next: number) {
    x = next
    for (const fn of [...listeners]) fn(x)
  }
  return {
    subscribe(fn: (value: number) => void) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    down() {
      active ??= begin(x)
    },
    move(target: number) {
      if (active) active.preview = strategy(target)
    },
    cancel() {
      active = null
    },
    up() {
      if (!active) return
      const { start, preview } = active
      active = null
      if (preview === start) return
      for (const rule of rules) if (!rule(preview)) return
      const command = { execute: () => write(preview), undo: () => write(start) }
      history.push(command)
      command.execute()
    },
    undo() {
      if (!active) history.pop()?.undo()
    },
    snapshot() {
      return [x, active?.preview ?? x, history.length]
    },
  }
}
const editor = createEditor(10, x => Math.round(x / 10) * 10, [x => x >= 0, x => x <= 100])
const changes: number[] = []
const off = editor.subscribe(x => changes.push(x))
editor.down()
editor.move(18)
editor.move(37)
show(4, '正式值、预览值、记录数', editor.snapshot(), [10, 40, 0])
editor.up()
editor.up()
show(4, '重复松手仍只提交一次', [editor.snapshot(), changes], [[40, 40, 1], [40]])

// 6　实现对比
editor.undo()
show(
  6,
  '一次撤销整次手势',
  [editor.snapshot(), changes],
  [
    [10, 10, 0],
    [40, 10],
  ],
)

// 7　项目应用
editor.down()
editor.move(72)
editor.cancel()
editor.up()
editor.down()
editor.move(123)
editor.up()
show(
  7,
  '取消和越界都没有提交',
  [editor.snapshot(), changes],
  [
    [10, 10, 0],
    [40, 10],
  ],
)
off()
editor.down()
editor.move(21)
editor.up()
show(
  7,
  '卸载后不再通知',
  [editor.snapshot(), changes],
  [
    [20, 20, 1],
    [40, 10],
  ],
)
