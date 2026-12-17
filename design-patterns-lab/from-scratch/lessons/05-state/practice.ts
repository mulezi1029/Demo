// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Tool = { cursor: string; click(id: string): string }
type Context = Tool & { switchTo(next: Tool): void }
export function createTool(initial: Tool): Context {
  // TODO
  throw new Error('本题待实现')
}
