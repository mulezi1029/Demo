// 先读本章 README，再替换 TODO。保留导出名称和类型。
export type Node =
  | { kind: 'seat'; id: string; sold: boolean }
  | { kind: 'group'; children: readonly Node[] }
export function availableIds(node: Node): string[] {
  // TODO
  throw new Error('本题待实现')
}
