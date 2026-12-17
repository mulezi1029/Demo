import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '业务拦截不启动后续请求',
    async () => {
      const log = []
      const gate = work.createGate([
        async id => {
          log.push(id)
          return '请登录'
        },
        async () => {
          log.push('座位')
          return null
        },
      ])
      assert.equal(await gate('A'), '请登录')
      assert.deepEqual(log, ['A'])
    },
  ],
  [
    '等待上一项完成才发下一项',
    async () => {
      const log = []
      const gate = work.createGate([
        async id => {
          log.push(id)
          await Promise.resolve()
          log.push('完成')
          return null
        },
        async id => {
          log.push(id)
          return null
        },
      ])
      assert.equal(await gate('B'), null)
      assert.deepEqual(log, ['B', '完成', 'B'])
      assert.equal(await work.createGate([])('空'), null)
    },
  ],
  [
    '异常原样上抛且可重试',
    async () => {
      const err = new Error('超时'),
        log = []
      let n = 0
      const gate = work.createGate(
        Object.freeze([
          async () => {
            log.push(1)
            if (!n++) throw err
            return null
          },
          async () => {
            log.push(2)
            return null
          },
        ]),
      )
      await assert.rejects(gate('C'), e => e === err)
      assert.deepEqual(log, [1])
      assert.equal(await gate('C'), null)
      assert.deepEqual(log, [1, 1, 2])
    },
  ],
]
