import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '按顺序通知',
    async () => {
      const s = work.createFeed(),
        out = []
      s.subscribe(x => out.push('a' + x))
      s.subscribe(x => out.push('b' + x))
      s.emit('D5')
      assert.deepEqual(out, ['aD5', 'bD5'])
    },
  ],
  [
    '重复订阅可独立取消',
    async () => {
      const s = work.createFeed(),
        out = [],
        fn = x => out.push(x)
      const off = s.subscribe(fn)
      s.subscribe(fn)
      s.emit('D5')
      off()
      off()
      s.emit('D6')
      assert.deepEqual(out, ['D5', 'D5', 'D6'])
    },
  ],
  [
    '当轮名单稳定',
    async () => {
      const s = work.createFeed(),
        out = []
      let off
      s.subscribe(() => {
        off()
        s.subscribe(() => out.push(3))
      })
      off = s.subscribe(() => out.push(2))
      s.emit('a')
      assert.deepEqual(out, [2])
      s.emit('b')
      assert.deepEqual(out, [2, 3])
    },
  ],
]
