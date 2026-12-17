import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '保存后不受原对象影响',
    async () => {
      const a = [{ id: 'A', position: { x: 1, y: 2 } }]
      const read = work.snapshot(a)
      a[0].position.x = 8
      a.length = 0
      assert.deepEqual(read(), [{ id: 'A', position: { x: 1, y: 2 } }])
    },
  ],
  [
    '每次恢复也是独立副本',
    async () => {
      const read = work.snapshot([{ id: 'B', position: { x: 2, y: 3 } }])
      const a = read()
      a[0].position.y = 0
      a[0].id = 'C'
      assert.deepEqual(read(), [{ id: 'B', position: { x: 2, y: 3 } }])
    },
  ],
  [
    '空数组可重复恢复',
    async () => {
      const read = work.snapshot([])
      read().push({})
      assert.deepEqual(read(), [])
    },
  ],
]
