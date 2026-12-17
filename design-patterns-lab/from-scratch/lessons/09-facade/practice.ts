// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Services = {
  valid(id: string): boolean
  encode(id: string): string
  write(data: string): void
}
export function createSave(api: Services): (id: string) => boolean {
  // TODO
  throw new Error('本题待实现')
}
