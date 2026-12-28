// 命令模式 · 座位图编辑器  |  Node.js 24  |  node seat-command.reference.ts
// 先看 1 的调用，再看 2 的两个栈。3、4 分别展示单条和组合命令。
// 约定：同步、无重入。每次新操作创建独立命令，重做由管理器复用原命令。
// 子命令抛错前不留下修改，已完成步骤的补偿必须可靠。演示只涉及内存数据。
import assert from 'node:assert/strict'

type Position = { x: number; y: number }
type Seat = Position & { id: string }

interface Command {
  execute(): void
  undo(): void
}

// 1. 调用方。一次批量移动只产生一条历史记录。
function demo() {
  const manager = createCommandManager()
  const seats: Seat[] = [
    { id: 'A1', x: 100, y: 100 },
    { id: 'A2', x: 150, y: 100 },
    { id: 'A3', x: 200, y: 100 }
  ]

  function show(step: string) {
    const xs = seats.map(seat => seat.x)
    console.log(step, '横坐标', xs, '历史', manager.getHistory())
  }

  show('初始')
  manager.execute(createMoveCommand(seats[0]!, 120, 100))
  show('单独移动 A1')

  moveSelectedSeats(manager, seats, 100, 0)
  show('整体右移 100')

  manager.undo()
  show('撤销整组')

  manager.redo()
  show('重做整组')
}

// 2. 管理器只管理历史。数组右端是栈顶，at(-1) 读取，pop() 移除。
function createCommandManager() {
  const undoStack: Command[] = []
  const redoStack: Command[] = []

  function executeAndRecord(command: Command) {
    command.execute()
    undoStack.push(command)
  }

  function execute(command: Command) {
    executeAndRecord(command)
    // 新命令成功才丢弃之前的重做路径。
    redoStack.length = 0
  }

  function undo() {
    const command = undoStack.at(-1)
    if (!command) return

    command.undo() // 失败会抛出异常，下面两行不会执行。
    undoStack.pop()
    redoStack.push(command)
  }

  function redo() {
    const command = redoStack.at(-1)
    if (!command) return

    // 不能调用管理器的 execute，否则会清空剩余的重做记录。
    executeAndRecord(command)
    redoStack.pop()
  }

  function getHistory() {
    return { undo: undoStack.length, redo: redoStack.length }
  }

  return { execute, undo, redo, getHistory }
}

// 3. 单次移动。创建时确定目标，执行时才读取这一刻的原坐标。
function createMoveCommand(seat: Seat, x: number, y: number): Command {
  let previousPosition: Position | null = null

  return {
    execute() {
      previousPosition = { x: seat.x, y: seat.y }
      seat.x = x
      seat.y = y
    },
    undo() {
      if (!previousPosition) return
      seat.x = previousPosition.x
      seat.y = previousPosition.y
    }
  }
}

// 4. 组合命令。子命令直接执行，只有整组命令交给管理器。
function createCompositeCommand(commands: readonly Command[]): Command {
  const children = [...commands]

  return {
    execute() {
      const executed: Command[] = []
      try {
        for (const child of children) {
          child.execute()
          executed.push(child)
        }
      } catch (error) {
        // executed 只属于本次调用，可以直接反转。
        for (const child of executed.reverse()) child.undo()
        throw error
      }
    },

    undo() {
      const undone: Command[] = []
      try {
        // children 下次重做还要用，复制后再反转。
        for (const child of [...children].reverse()) {
          child.undo()
          undone.push(child)
        }
      } catch (error) {
        // 例：撤销 C、B 后，撤销 A 失败。依次重做 B、C 恢复原状。
        for (const child of undone.reverse()) child.execute()
        throw error
      }
    }
  }
}

function moveSelectedSeats(
  manager: ReturnType<typeof createCommandManager>,
  selectedSeats: readonly Seat[],
  dx: number,
  dy: number
) {
  if (selectedSeats.length === 0 || (dx === 0 && dy === 0)) return
  const commands = selectedSeats.map(seat =>
    createMoveCommand(seat, seat.x + dx, seat.y + dy)
  )
  manager.execute(createCompositeCommand(commands))
}

// 5. 回归测试。上面的示例读完后，再看这些边界情况。
function testHistory() {
  const m = createCommandManager()
  const seat = { id: 'A1', x: 100, y: 100 }
  const a = createMoveCommand(seat, 200, 200)
  const b = createMoveCommand(seat, 300, 300)
  m.undo()
  m.redo()
  assert.deepEqual(m.getHistory(), { undo: 0, redo: 0 })
  m.execute(a)
  m.execute(b)
  m.undo()
  assert.equal(seat.x, 200)
  m.undo()
  assert.equal(seat.x, 100)
  m.redo()
  assert.deepEqual(m.getHistory(), { undo: 1, redo: 1 })
  m.redo()
  assert.equal(seat.x, 300)
  m.undo()
  m.execute(createMoveCommand(seat, 400, 400))
  m.redo()
  assert.equal(seat.x, 400)
  assert.deepEqual(m.getHistory(), { undo: 2, redo: 0 })
}

function testBatch() {
  const m = createCommandManager()
  const seats = [100, 150, 200].map((x, i) => ({ id: 'A' + (i + 1), x, y: 100 }))
  const before = seats.map(s => ({ ...s }))
  moveSelectedSeats(m, seats, 100, 20)
  const after = before.map(s => ({ ...s, x: s.x + 100, y: 120 }))
  assert.deepEqual(seats, after)
  assert.deepEqual(m.getHistory(), { undo: 1, redo: 0 })
  m.undo()
  assert.deepEqual(seats, before)
  moveSelectedSeats(m, [], 100, 20)
  moveSelectedSeats(m, seats, 0, 0)
  assert.deepEqual(m.getHistory(), { undo: 0, redo: 1 })
  m.redo()
  assert.deepEqual(seats, after)
}

function testRollback() {
  const m = createCommandManager()
  const seat = { id: 'A1', x: 100, y: 100 }
  let blocked: 'execute' | 'undo' | null = null
  // 让第二步在修改前失败。第一步和第三步都操作同一座位，顺序会影响结果。
  const middle = createMoveCommand(seat, 300, 300)
  const guarded: Command = {
    execute() {
      if (blocked === 'execute') throw new Error('禁止移动')
      middle.execute()
    },
    undo() {
      if (blocked === 'undo') throw new Error('禁止撤销')
      middle.undo()
    }
  }
  const group = createCompositeCommand([
    createMoveCommand(seat, 200, 200),
    guarded,
    createMoveCommand(seat, 400, 400)
  ])
  function check(position: number, undo: number, redo: number) {
    assert.deepEqual(seat, { id: 'A1', x: position, y: position })
    assert.deepEqual(m.getHistory(), { undo, redo })
  }

  blocked = 'execute'
  assert.throws(() => m.execute(group), /禁止移动/)
  check(100, 0, 0)
  blocked = null
  m.execute(group)
  check(400, 1, 0)

  blocked = 'undo'
  assert.throws(() => m.undo(), /禁止撤销/)
  check(400, 1, 0)
  blocked = null
  m.undo()
  check(100, 0, 1)

  blocked = 'execute'
  assert.throws(() => m.redo(), /禁止移动/)
  check(100, 0, 1)
  assert.throws(() => m.execute({ execute() { throw new Error('新操作失败') }, undo() {} }), /新操作失败/)
  check(100, 0, 1)
  blocked = null
  m.redo()
  check(400, 1, 0)
}

demo()
testHistory()
testBatch()
testRollback()
console.log('通过：连续撤销与重做、批量移动、失败回滚与重试')
