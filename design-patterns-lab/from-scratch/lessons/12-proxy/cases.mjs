import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '拒绝时绝不读取',
    async () => {
      assert.equal(work.guard(assert.fail, () => false)('A'), null)
    },
  ],
  [
    '动态变化和调用顺序',
    async () => {
      const log = []
      let allowed = true
      const fn = work.guard(
        id => {
          log.push('读' + id)
          return ''
        },
        id => {
          log.push('查' + id)
          return allowed
        },
      )
      assert.equal(fn('B'), '')
      allowed = false
      assert.equal(fn('B'), null)
      assert.deepEqual(log, ['查B', '读B', '查B'])
    },
  ],
  [
    '传播原异常',
    async () => {
      const e = new Error('fail')
      assert.throws(
        () =>
          work.guard(
            () => {
              throw e
            },
            () => true,
          )('A'),
        err => err === e,
      )
    },
  ],
]
