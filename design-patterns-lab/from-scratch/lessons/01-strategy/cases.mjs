import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '斜向拖动只改变水平位置',
    async () => {
      assert.deepEqual(
        work.moveSeat({ x: 10, y: 20 }, { x: 37, y: 54 }, work.horizontalMove),
        { x: 37, y: 20 },
      )
    },
  ],
  [
    '负坐标和小数不能被网格吸附',
    async () => {
      assert.deepEqual(work.horizontalMove({ x: 10, y: -1.5 }, { x: -3.5, y: 0 }), {
        x: -3.5,
        y: -1.5,
      })
    },
  ],
  [
    '纯竖直移动且不修改输入',
    async () => {
      const a = Object.freeze({ x: 0, y: 2 })
      const b = Object.freeze({ x: 0, y: 7 })
      assert.deepEqual(work.horizontalMove(a, b), { x: 0, y: 2 })
    },
  ],
  [
    '输入冻结时仍能向右移动',
    async () => {
      assert.deepEqual(
        work.horizontalMove(Object.freeze({ x: 1, y: 2 }), Object.freeze({ x: 9, y: 7 })),
        { x: 9, y: 2 },
      )
    },
  ],
]
