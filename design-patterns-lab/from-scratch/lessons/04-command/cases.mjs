import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '空栈和一次撤销',
    async () => {
      const h = work.createHistory()
      h.undo()
      h.redo()
      let n = 0
      h.run({
        execute() {
          n++
        },
        undo() {
          n--
        },
      })
      assert.equal(n, 1)
      h.undo()
      assert.equal(n, 0)
    },
  ],
  [
    '多次撤销和重做顺序',
    async () => {
      const h = work.createHistory(),
        log = []
      for (const n of [1, 2])
        h.run({
          execute() {
            log.push(n)
          },
          undo() {
            log.push(-n)
          },
        })
      h.undo()
      h.undo()
      h.redo()
      h.redo()
      h.redo()
      assert.deepEqual(log, [1, 2, -2, -1, 1, 2])
    },
  ],
  [
    '新命令切断旧分支',
    async () => {
      let value = 0
      const h = work.createHistory()
      const set = n => ({
        execute() {
          value = n
        },
        undo() {
          value = 0
        },
      })
      h.run(set(1))
      h.undo()
      h.run(set(2))
      h.redo()
      assert.equal(value, 2)
    },
  ],
]
