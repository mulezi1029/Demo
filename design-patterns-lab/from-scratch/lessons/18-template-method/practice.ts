// 先读本章 README，再替换 TODO。保留导出名称和类型。
export abstract class ImportFlow {
  protected abstract parse(input: string): string[]
  run(raw: string): string[] {
    // TODO
    throw new Error('本题待实现')
  }
}
