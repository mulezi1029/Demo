import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '画布触发，不回写画布',
    async () => {
      const l = []
      const f = work.connect({
        map: assert.fail,
        list: x => l.push('l' + x),
        detail: x => l.push(x),
      })
      f('map', 'A')
      assert.deepEqual(l, ['lA', 'A'])
    },
  ],
  [
    '列表触发且重复过滤',
    async () => {
      const l = []
      const f = work.connect({
        map: x => l.push('m' + x),
        list: assert.fail,
        detail: x => l.push(x),
      })
      f('list', 'A')
      f('map', 'A')
      f('list', 'B')
      assert.deepEqual(l, ['mA', 'A', 'mB', 'B'])
    },
  ],
  [
    '实例隔离',
    async () => {
      let n = 0
      const v = {
        map() {},
        list() {},
        detail() {
          n++
        },
      }
      work.connect(v)('map', 'D')
      work.connect(v)('list', 'D')
      assert.equal(n, 2)
    },
  ],
]
