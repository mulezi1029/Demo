import { show } from '../../support.ts'

// 2　朴素实现
const make = (x: number) => ({ x, style: { color: 'red' } })
show(2, '同色不等于同一对象', make(1).style === make(2).style, false)

// 3　需求变化
const row = Array.from({ length: 1000 }, (_, i) => make(i))
show(3, '独立样式数', new Set(row.map(p => p.style)).size, 1000)

// 4　逐步重构
const shared = Object.freeze({ color: 'red' })
show(
  4,
  '位置留在外部',
  [
    { x: 1, style: shared },
    { x: 2, style: shared },
  ].map(p => p.x),
  [1, 2],
)
const styles = new Map<string, Readonly<{ color: string }>>()
function styleFor(color: string) {
  if (!styles.has(color)) styles.set(color, Object.freeze({ color }))
  return styles.get(color)!
}
const seats = row.map(p => ({ x: p.x, style: styleFor(p.style.color) }))
show(4, '一千个座位用一份样式', new Set(seats.map(s => s.style)).size, 1)

// 6　实现对比
show(6, '可同时有两种共享样式', styleFor('red') !== styleFor('blue'), true)

// 7　项目应用
seats[0].x = 50
show(
  7,
  '同样式座位仍能独立移动',
  [seats[0].x, seats[1].x, seats[0].style === seats[1].style],
  [50, 1, true],
)
