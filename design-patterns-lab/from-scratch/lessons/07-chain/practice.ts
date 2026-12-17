// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Draft = { seats: number }
type Rule = (draft: Draft) => string | null
export function createCheck(rules: readonly Rule[]): Rule {
  // TODO
  throw new Error('本题待实现')
}
