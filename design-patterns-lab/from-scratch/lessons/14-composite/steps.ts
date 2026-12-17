import { show } from '../../support.ts'

// 2　朴素实现
const ids = ['A1', 'A2', 'B1']
show(2, '座位数', ids.length, 3)

// 3　需求变化
const sections = [['A1', 'A2'], ['B1']]
show(3, '顶层数的是分区', sections.length, 2)

// 4　逐步重构
show(4, '固定两层', sections.flat().length, 3)
type Node = { kind: 'seat'; id: string } | { kind: 'group'; children: Node[] }
function count(node: Node): number {
  if (node.kind === 'seat') return 1
  return node.children.reduce((sum, child) => sum + count(child), 0)
}
const hall: Node = {
  kind: 'group',
  children: sections.map(row => ({
    kind: 'group',
    children: row.map(id => ({ kind: 'seat', id })),
  })),
}
show(4, '统计整棵树', count(hall), 3)

// 6　实现对比
const floor: Node = { kind: 'group', children: [hall, { kind: 'group', children: [] }] }
show(6, '再套一层仍能复用', count(floor), 3)

// 7　项目应用
show(7, '分区面板逐个统计', hall.children.map(count), [2, 1])
