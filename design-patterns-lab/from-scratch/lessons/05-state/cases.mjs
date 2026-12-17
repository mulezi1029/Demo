import assert from 'node:assert/strict'
import * as work from './practice.ts'

export default [
  [
    '初始工具接收座号',
    async () => {
      const a = work.createTool({ cursor: 'pointer', click: id => 'select:' + id })
      assert.equal(a.cursor, 'pointer')
      assert.equal(a.click('A1'), 'select:A1')
    },
  ],
  [
    '切换到带自有数据的工具',
    async () => {
      const a = work.createTool({ cursor: 'x', click: () => '' })
      a.switchTo({
        cursor: 'pen',
        click(id) {
          return this.cursor + id
        },
      })
      assert.equal(a.cursor, 'pen')
      assert.equal(a.click('D5'), 'penD5')
    },
  ],
  [
    '两个实例相互独立',
    async () => {
      const tool = Object.freeze({ cursor: 'a', click: () => 'a' })
      const a = work.createTool(tool),
        b = work.createTool(tool)
      a.switchTo({ cursor: 'b', click: () => 'b' })
      assert.equal(b.click('A'), 'a')
    },
  ],
]
