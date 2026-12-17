// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Listener = (id: string) => void
type Feed = { subscribe: (fn: Listener) => () => void; emit: (id: string) => void }
export function createFeed(): Feed {
  // TODO
  throw new Error('本题待实现')
}
