import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '保留零值，只算一次',
    async () => {
      const out = []
      const fn = work.withAudit(
        x => {
          out.push(x)
          return 0
        },
        (x, y) => out.push([x, y]),
      )
      assert.equal(fn(10), 0)
      assert.deepEqual(out, [10, [10, 0]])
    },
  ],
  [
    '异常不记成功',
    async () => {
      const e = new Error('x')
      const fn = work.withAudit(() => {
        throw e
      }, assert.fail)
      assert.throws(
        () => fn(2),
        err => err === e,
      )
    },
  ],
  [
    '包装可叠加',
    async () => {
      const out = []
      const fn = work.withAudit(
        work.withAudit(
          x => x + 1,
          () => out.push('内'),
        ),
        () => out.push('外'),
      )
      assert.equal(fn(9), 10)
      assert.deepEqual(out, ['内', '外'])
    },
  ],
]
