// 先读本章 README，再替换 TODO。保留导出名称和类型。
export type Point = { x: number; y: number }
export type MoveStrategy = (start: Point, target: Point) => Point

export function moveSeat(start: Point, target: Point, strategy: MoveStrategy): Point {
  return strategy(start, target)
}

export const horizontalMove: MoveStrategy = (start, target) => {
  // TODO
  throw new Error('本题待实现')
}
