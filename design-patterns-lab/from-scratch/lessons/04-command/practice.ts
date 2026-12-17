// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Command = { execute(): void; undo(): void }
type History = { run(c: Command): void; undo(): void; redo(): void }
export function createHistory(): History {
  // TODO
  throw new Error('本题待实现')
}
