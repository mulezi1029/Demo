import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '服务收到正确输入',
    async () => {
      const log = []
      const save = work.createSave({
        valid: id => {
          log.push(id)
          return true
        },
        encode: id => '#' + id,
        write: s => log.push(s),
      })
      assert.equal(save('A'), true)
      assert.deepEqual(log, ['A', '#A'])
    },
  ],
  [
    '未通过就停止',
    async () => {
      const save = work.createSave({
        valid: () => false,
        encode: assert.fail,
        write: assert.fail,
      })
      assert.equal(save('B'), false)
    },
  ],
  [
    '保留服务异常',
    async () => {
      const err = new Error('disk')
      const save = work.createSave({
        valid: () => true,
        encode: x => x,
        write() {
          throw err
        },
      })
      assert.throws(
        () => save('C'),
        e => e === err,
      )
    },
  ],
]
