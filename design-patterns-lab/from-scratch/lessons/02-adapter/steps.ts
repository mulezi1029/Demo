import { show } from '../../support.ts'

// 2　朴素实现
type Seat = { id: string; price: number; sold: boolean }
function label(s: Seat) {
  return s.id + ' ¥' + (s.price / 100).toFixed(2) + (s.sold ? ' 已售' : ' 可选')
}
const local = { id: 'A1', price: 4850, sold: false }
show(2, '自营卡片', label(local), 'A1 ¥48.50 可选')

// 3　需求变化
type Row = { line: string; number: string; yuan: string; status: 'OPEN' | 'TAKEN' }
const partner: Row = { line: 'A', number: '01', yuan: '48.50', status: 'OPEN' }
function partnerCard(row: Row) {
  return (
    row.line +
    Number(row.number) +
    ' ¥' +
    row.yuan +
    (row.status === 'OPEN' ? ' 可选' : ' 已售')
  )
}
show(3, '又写了一份卡片', partnerCard(partner), label(local))

// 4　逐步重构
const seatId = (row: Row) => row.line + Number(row.number)
const toCents = (yuan: string) => Number(yuan.replace('.', ''))
show(4, '先单测换算', toCents('48.50'), 4850)
function adapt(row: Row): Seat {
  if (row.status !== 'OPEN' && row.status !== 'TAKEN') throw new RangeError('未知库存')
  return { id: seatId(row), price: toCents(row.yuan), sold: row.status === 'TAKEN' }
}
show(4, '两种来源对应同一内部座位', adapt(partner), local)

// 6　实现对比
show(
  6,
  '原展示函数复用',
  [partnerCard(partner), label(adapt(partner))],
  ['A1 ¥48.50 可选', 'A1 ¥48.50 可选'],
)

// 7　项目应用
const rows: Row[] = [partner, { ...partner, number: '02', status: 'TAKEN' }]
const seats = rows.map(adapt)
show(
  7,
  '已售卡片和剩余数量',
  [label(seats[1]), seats.filter(s => !s.sold).length],
  ['A2 ¥48.50 已售', 1],
)
