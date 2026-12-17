import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '惰性且只调用一次',
    async () => {
      let n = 0
      const get = work.oncePerEditor(() => ({ name: String(++n) }))
      assert.equal(n, 0)
      const a = get()
      assert.equal(a.name, '1')
      assert.equal(a, get())
      assert.equal(n, 1)
    },
  ],
  [
    '编辑器互相隔离',
    async () => {
      const make = () => ({ name: 'one' })
      assert.notEqual(work.oncePerEditor(make)(), work.oncePerEditor(make)())
    },
  ],
  [
    '初始化失败可重试',
    async () => {
      let n = 0
      const e = new Error('fail')
      const get = work.oncePerEditor(() => {
        if (!n++) throw e
        return { name: 'ok' }
      })
      assert.throws(get, x => x === e)
      assert.equal(get().name, 'ok')
      assert.equal(get(), get())
      assert.equal(n, 2)
    },
  ],
]
