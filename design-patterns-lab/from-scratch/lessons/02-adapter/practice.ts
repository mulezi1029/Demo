// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Ticket = { code: string; cents: number; stock: number }
type Seat = { id: string; price: number; sold: boolean }
export function toSeat(ticket: Ticket): Seat {
  // TODO
  throw new Error('本题待实现')
}
