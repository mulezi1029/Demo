import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '未订阅时静默',
    async () => {
      work.createBus().emit('save', 'V1')
    },
  ],
  [
    '按主题分发',
    async () => {
      const bus = work.createBus(),
        log = []
      bus.on('pick', x => log.push('p' + x))
      bus.on('save', x => log.push('s' + x))
      bus.emit('save', '1')
      bus.emit('pick', '2')
      assert.deepEqual(log, ['s1', 'p2'])
    },
  ],
  [
    '重复注册独立退订',
    async () => {
      const bus = work.createBus(),
        log = [],
        f = x => log.push(x)
      const off = bus.on('pick', f)
      bus.on('save', f)
      bus.on('pick', f)
      off()
      off()
      bus.emit('pick', 'A')
      bus.emit('save', 'B')
      assert.deepEqual(log, ['A', 'B'])
    },
  ],
]
