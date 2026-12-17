import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '空白不触发子类',
    async () => {
      class A extends work.ImportFlow {
        parse() {
          assert.fail()
        }
      }
      assert.deepEqual(new A().run('  '), [])
    },
  ],
  [
    '修剪、分派与过滤',
    async () => {
      const log = []
      class A extends work.ImportFlow {
        parse(s) {
          log.push(s)
          return s.split(',')
        }
      }
      assert.deepEqual(new A().run(' A,,0,B '), ['A', '0', 'B'])
      assert.deepEqual(log, ['A,,0,B'])
    },
  ],
  [
    '保留子类异常',
    async () => {
      const e = new Error('格式错误')
      class B extends work.ImportFlow {
        parse() {
          throw e
        }
      }
      assert.throws(
        () => new B().run('x'),
        x => x === e,
      )
    },
  ],
]
