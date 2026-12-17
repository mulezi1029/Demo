import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '复用并冻结',
    async () => {
      const get = work.makePool(),
        a = get('red', 1)
      assert.deepEqual(a, { color: 'red', radius: 1 })
      assert.ok(Object.isFrozen(a))
      assert.equal(a, get('red', 1))
    },
  ],
  [
    '区分两种属性',
    async () => {
      const get = work.makePool()
      assert.notEqual(get('red', 1), get('red', 2))
      assert.notEqual(get('red', 1), get('blue', 1))
    },
  ],
  [
    '不同池隔离',
    async () => {
      assert.notEqual(work.makePool()('red', 2), work.makePool()('red', 2))
    },
  ],
]
