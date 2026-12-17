// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Source = 'map' | 'list'
type Views = Record<Source | 'detail', (id: string) => void>
export function connect(views: Views): (source: Source, id: string) => void {
  // TODO
  throw new Error('本题待实现')
}
