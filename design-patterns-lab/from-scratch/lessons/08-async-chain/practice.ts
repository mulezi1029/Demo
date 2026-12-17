// 先读本章 README，再替换 TODO。保留导出名称和类型。
type RequestCheck = (orderId: string) => Promise<string | null>
export function createGate(checks: readonly RequestCheck[]): RequestCheck {
  // TODO
  throw new Error('本题待实现')
}
