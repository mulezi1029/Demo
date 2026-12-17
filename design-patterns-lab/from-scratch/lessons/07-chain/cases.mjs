import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '首个错误后停止调用',
    async () => {
      const calls = []
      const fn = work.createCheck([
        () => {
          calls.push(1)
          return '座位重叠'
        },
        () => {
          calls.push(2)
          return '超界'
        },
      ])
      assert.equal(fn({ seats: 2 }), '座位重叠')
      assert.deepEqual(calls, [1])
    },
  ],
  [
    '空链和全部通过',
    async () => {
      assert.equal(work.createCheck([])({ seats: 0 }), null)
      assert.equal(work.createCheck([() => null])({ seats: 1 }), null)
    },
  ],
  [
    '同一输入和同一条链可复用',
    async () => {
      const x = { seats: 0 },
        seen = []
      const fn = work.createCheck(
        Object.freeze([
          d => {
            assert.equal(d, x)
            seen.push(d.seats)
            return null
          },
          d => (d.seats ? null : '空图'),
        ]),
      )
      assert.equal(fn(x), '空图')
      x.seats = 1
      assert.equal(fn(x), null)
      assert.deepEqual(seen, [0, 1])
    },
  ],
]
