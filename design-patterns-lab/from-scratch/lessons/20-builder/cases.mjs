import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '默认值',
    async () => {
      assert.deepEqual(work.createBuilder().build(), { name: 'hall', scale: 1 })
    },
  ],
  [
    '链式设置，结果隔离',
    async () => {
      const b = work.createBuilder()
      assert.equal(b.name('map').scale(2), b)
      const old = b.build()
      b.name('next').scale(3)
      assert.deepEqual(old, { name: 'map', scale: 2 })
      assert.deepEqual(b.build(), { name: 'next', scale: 3 })
    },
  ],
  [
    '最后统一校验',
    async () => {
      for (const n of [0, -1, Infinity, NaN]) {
        const b = work.createBuilder().scale(n)
        assert.throws(() => b.build(), RangeError)
      }
    },
  ],
]
