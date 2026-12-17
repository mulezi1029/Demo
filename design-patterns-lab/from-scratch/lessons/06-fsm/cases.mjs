import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '停止后保留旧文本',
    async () => {
      const a = Object.freeze({ id: 'a', phase: 'generating', text: '旧' })
      const b = work.reduce(a, { type: 'STOP', id: 'a' })
      assert.deepEqual(b, { ...a, phase: 'stopped' })
      assert.deepEqual(work.reduce(b, { type: 'CHUNK', id: 'a', value: '坏' }), b)
    },
  ],
  [
    '重开后丢弃上轮分块和停止事件',
    async () => {
      const b = work.reduce(
        { id: 'a', phase: 'stopped', text: '旧' },
        { type: 'START', id: 'b' },
      )
      assert.deepEqual(b, { id: 'b', phase: 'generating', text: '' })
      for (const type of ['CHUNK', 'STOP'])
        assert.deepEqual(work.reduce(Object.freeze(b), { type, id: 'a', value: '迟到' }), b)
    },
  ],
  [
    '当前轮次正常追加',
    async () => {
      const a = Object.freeze({ id: 'b', phase: 'generating', text: '你' })
      assert.deepEqual(work.reduce(a, { type: 'CHUNK', id: 'b', value: '好' }), {
        ...a,
        text: '你好',
      })
    },
  ],
]
