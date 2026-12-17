import { show } from '../../support.ts'

// 2　朴素实现
const base = { id: 'A', seats: [{ x: 1 }] }
const copied = { ...base, id: 'B' }
show(2, '两个区域编号', [base.id, copied.id], ['A', 'B'])

// 3　需求变化
copied.seats[0].x = 7
show(3, '原区也被移动', base.seats[0].x, 7)

// 4　逐步重构
const cloneSeats = (seats: { x: number }[]) => seats.map(s => ({ ...s }))
show(4, '座位对象的引用已隔离', cloneSeats(base.seats)[0] === base.seats[0], false)
class Area {
  id: string
  seats: { x: number }[]
  constructor(id: string, seats: { x: number }[]) {
    this.id = id
    this.seats = seats
  }
  clone(id: string): Area {
    return new Area(id, cloneSeats(this.seats))
  }
}
const a = new Area('A', [{ x: 1 }])
const b = a.clone('B')
b.seats[0].x = 7
show(4, '复制后独立编辑', [a.seats[0].x, b.seats[0].x], [1, 7])

// 6　实现对比
show(
  6,
  '新建空区与复制已有区',
  [new Area('C', []).seats.length, a.clone('C').seats.length],
  [0, 1],
)

// 7　项目应用
const c = b.clone('C')
show(7, '用修改后的分区再创建一个区', [c.id, c.seats[0].x], ['C', 7])
