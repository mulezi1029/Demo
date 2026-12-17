import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '重建标识并清除选择',
    async () => {
      const a = {
        id: 'A',
        seats: [
          { id: 'A7', x: 7, selected: true },
          { id: 'A3', x: 1, selected: false },
        ],
      }
      assert.deepEqual(work.duplicate(a, 'Z'), {
        id: 'Z',
        seats: [
          { id: 'Z1', x: 7, selected: false },
          { id: 'Z2', x: 1, selected: false },
        ],
      })
    },
  ],
  [
    '互不影响',
    async () => {
      const a = Object.freeze({
        id: 'A',
        seats: Object.freeze([Object.freeze({ id: 'A1', x: 1, selected: true })]),
      })
      const b = work.duplicate(a, 'B')
      b.seats[0].x = 9
      assert.equal(a.seats[0].x, 1)
    },
  ],
  [
    '空分区',
    async () => {
      assert.deepEqual(work.duplicate({ id: 'A', seats: [] }, 'X'), { id: 'X', seats: [] })
    },
  ],
]
