// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Session = { id: string; phase: 'generating' | 'stopped'; text: string }
type Event =
  | { type: 'START' | 'STOP'; id: string }
  | { type: 'CHUNK'; id: string; value: string }
export function reduce(state: Session, event: Event): Session {
  // TODO
  throw new Error('本题待实现')
}
