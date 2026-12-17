// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Topic = 'pick' | 'save'
type Bus = {
  on(topic: Topic, fn: (value: string) => void): () => void
  emit(topic: Topic, value: string): void
}
export function createBus(): Bus {
  // TODO
  throw new Error('本题待实现')
}
