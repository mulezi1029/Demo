// 先读本章 README，再替换 TODO。保留导出名称和类型。
type Point = Readonly<{ x: number; y: number }>
type Command = { execute(): void; undo(): void }
type Ports = {
  move(start: Point, target: Point): Point
  rules: readonly ((next: Point) => boolean)[]
  run(command: Command): void
  write(point: Point): void
}
type Drag = {
  begin(start: Point): void
  preview(target: Point): Point | null
  cancel(): void
  end(): void
}
export function createDrag(ports: Ports): Drag {
  // TODO
  throw new Error('本题待实现')
}
