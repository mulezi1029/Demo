import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '零元可选且不写入源数据',
    async () => {
      assert.deepEqual(work.toSeat(Object.freeze({ code: 'B2', cents: 0, stock: 1 })), {
        id: 'B2',
        price: 0,
        sold: false,
      })
    },
  ],
  [
    '保留分和座号',
    async () => {
      assert.deepEqual(work.toSeat({ code: 'A10', cents: 4850, stock: 0 }), {
        id: 'A10',
        price: 4850,
        sold: true,
      })
    },
  ],
  [
    '未知库存拒绝转换',
    async () => {
      assert.throws(() => work.toSeat({ code: 'A', cents: 2, stock: 9 }), RangeError)
    },
  ],
]
