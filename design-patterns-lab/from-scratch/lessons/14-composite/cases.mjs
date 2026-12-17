import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '单个座位',
    async () => {
      assert.deepEqual(work.availableIds({ kind: 'seat', id: 'B1', sold: false }), ['B1'])
      assert.deepEqual(work.availableIds({ kind: 'seat', id: 'B1', sold: true }), [])
    },
  ],
  [
    '空分组',
    async () => {
      assert.deepEqual(work.availableIds({ kind: 'group', children: [] }), [])
    },
  ],
  [
    '嵌套顺序和已售过滤',
    async () => {
      const seat = (id, sold = false) => Object.freeze({ kind: 'seat', id, sold })
      const group = (...children) =>
        Object.freeze({ kind: 'group', children: Object.freeze(children) })
      assert.deepEqual(
        work.availableIds(group(group(seat('Z'), seat('B', true)), group(group(seat('A'))))),
        ['Z', 'A'],
      )
    },
  ],
]
