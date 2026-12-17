// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Price = (amount: number) => number
export function withAudit(inner: Price, log: (input: number, result: number) => void): Price {
  // TODO
  throw new Error('本题待实现')
}
