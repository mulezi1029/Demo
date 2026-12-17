import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '默认空并支持添加',
    async () => {
      const a = work.createSelection()
      assert.deepEqual(a.ids, [])
      a.add('D5')
      assert.deepEqual(a.ids, ['D5'])
    },
  ],
  [
    '每个实例独立',
    async () => {
      const base = Object.freeze(['D5'])
      const a = work.createSelection(base),
        b = work.createSelection(base)
      a.add('D6')
      assert.deepEqual(a.ids, ['D5', 'D6'])
      assert.deepEqual(b.ids, ['D5'])
    },
  ],
  [
    '重复选择',
    async () => {
      const a = work.createSelection(['D5'])
      a.add('D5')
      assert.deepEqual(a.ids, ['D5'])
    },
  ],
]
