import { show } from '../../support.ts'

// 2　朴素实现
const tool = { mode: 'select', ids: [] as string[] }
show(2, '新工具', tool.ids, [])

// 3　需求变化
const second = { ...tool }
tool.ids.push('D5')
show(3, '第二个工具也被写入', second.ids, ['D5'])

// 4　逐步重构
function make(mode: string) {
  return { mode, ids: [] as string[] }
}
const left = make('select')
const right = make('select')
left.ids.push('A1')
show(4, '把初始化移入工厂', right.ids, [])
class Panel {
  makeTool() {
    return make('select')
  }
  open() {
    return { ready: true, tool: this.makeTool() }
  }
}
class DrawPanel extends Panel {
  override makeTool() {
    return make('draw')
  }
}
show(4, '覆写创建步骤', new DrawPanel().open().tool.mode, 'draw')

// 6　实现对比
show(
  6,
  '函数和工厂方法都能创建选择工具',
  [make('select').mode, new Panel().open().tool.mode],
  ['select', 'select'],
)

// 7　项目应用
const panel = new Panel()
const a = panel.open()
const b = panel.open()
a.tool.ids.push('B3')
show(7, '两个标签页', [a.tool.ids, b.tool.ids], [['B3'], []])
