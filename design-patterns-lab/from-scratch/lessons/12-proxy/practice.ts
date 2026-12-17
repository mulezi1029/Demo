// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Read = (id: string) => string
export function guard(
  read: Read,
  canRead: (id: string) => boolean,
): (id: string) => string | null {
  // TODO
  throw new Error('本题待实现')
}
