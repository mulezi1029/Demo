// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Options = { name: string; scale: number }
type Builder = {
  name(value: string): Builder
  scale(value: number): Builder
  build(): Options
}
export function createBuilder(): Builder {
  // TODO
  throw new Error('本题待实现')
}
