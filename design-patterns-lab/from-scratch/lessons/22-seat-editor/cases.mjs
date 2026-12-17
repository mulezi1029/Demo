import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '空闲和取消都不提交',
    async () => {
      const drag = work.createDrag({
        move: (_, t) => t,
        rules: [],
        run: assert.fail,
        write: assert.fail,
      })
      assert.equal(drag.preview({ x: 4, y: 2 }), null)
      drag.begin({ x: 1, y: 0 })
      drag.preview({ x: 9, y: 0 })
      drag.cancel()
      drag.end()
      assert.equal(drag.preview({ x: 2, y: 1 }), null)
    },
  ],
  [
    '策略预览，一百次移动也只提交一次',
    async () => {
      const events = [],
        stack = []
      const drag = work.createDrag({
        move: (a, t) => ({ x: t.x * 2, y: a.y + 1 }),
        rules: [p => p.x < 205],
        run: c => {
          stack.push(c)
          c.execute()
        },
        write: p => events.push(p),
      })
      drag.begin(Object.freeze({ x: 1, y: 3 }))
      drag.begin({ x: 8, y: 9 })
      for (let x = 1; x <= 100; x++)
        assert.deepEqual(drag.preview(Object.freeze({ x, y: 9 })), { x: x * 2, y: 4 })
      assert.deepEqual(events, [])
      drag.end()
      drag.end()
      assert.equal(stack.length, 1)
      assert.deepEqual(events, [{ x: 200, y: 4 }])
      stack[0].undo()
      stack[0].execute()
      assert.deepEqual(events, [
        { x: 200, y: 4 },
        { x: 1, y: 3 },
        { x: 200, y: 4 },
      ])
    },
  ],
  [
    '非法移动短路并结束会话',
    async () => {
      const calls = []
      const drag = work.createDrag({
        move: (_, t) => t,
        rules: [
          p => {
            calls.push(p.x)
            return false
          },
          assert.fail,
        ],
        run: assert.fail,
        write: assert.fail,
      })
      drag.begin({ x: 1, y: 1 })
      drag.preview({ x: -2, y: 1 })
      drag.end()
      assert.deepEqual(calls, [-2])
      assert.equal(drag.preview({ x: 1, y: 1 }), null)
    },
  ],
  [
    '没有位移不提交',
    async () => {
      const d = work.createDrag({
        move: (_, t) => t,
        rules: [],
        run: assert.fail,
        write: assert.fail,
      })
      d.begin({ x: 0, y: 2 })
      d.end()
      d.begin({ x: 0, y: 3 })
      d.preview({ x: 0, y: 3 })
      d.end()
    },
  ],
  [
    '命令保存坐标，跨会话可撤销',
    async () => {
      const out = [],
        hist = []
      const a = { x: 1, y: 2 },
        b = { x: 3, y: 4 }
      const d = work.createDrag({
        move: (_, t) => t,
        rules: [],
        run: c => {
          hist.push(c)
          c.execute()
        },
        write: p => out.push({ ...p }),
      })
      d.begin(a)
      d.preview(b)
      d.end()
      a.x = 99
      b.x = 98
      d.begin({ x: 3, y: 4 })
      d.preview({ x: 3, y: 6 })
      d.end()
      hist[0].undo()
      hist[0].execute()
      assert.deepEqual(out, [
        { x: 3, y: 4 },
        { x: 3, y: 6 },
        { x: 1, y: 2 },
        { x: 3, y: 4 },
      ])
    },
  ],
]
