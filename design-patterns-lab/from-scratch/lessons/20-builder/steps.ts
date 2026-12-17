import { show } from '../../support.ts'

// 2　朴素实现
const simple = (row: string, count: number) =>
  Array.from({ length: count }, (_, i) => row + (i + 1))
show(2, '默认编号', simple('A', 2), ['A1', 'A2'])

// 3　需求变化
function series(row: string, count: number, start: number, step: number) {
  return Array.from({ length: count }, (_, i) => row + (start + step * i))
}
show(3, '起号和步长传反', series('A', 2, 2, 5), ['A2', 'A7'])

// 4　逐步重构
function row(options: { start: number; step: number }) {
  return series('A', 2, options.start, options.step)
}
show(4, '具名选项', row({ start: 5, step: 2 }), ['A5', 'A7'])
function builder() {
  let start = 1
  let step = 1
  return {
    startAt(n: number) {
      start = n
      return this
    },
    stride(n: number) {
      step = n
      return this
    },
    build() {
      if (!Number.isInteger(step) || step < 1) throw new RangeError('步长必须是正整数')
      return row({ start, step })
    },
  }
}
show(4, '分步构建', builder().startAt(5).stride(2).build(), ['A5', 'A7'])

// 6　实现对比
show(6, '一次性配置和分步设置一致', builder().build(), row({ start: 1, step: 1 }))

// 7　项目应用
const form = builder().startAt(5)
const preview = form.build()
form.stride(2)
show(
  7,
  '旧预览不受新配置影响',
  [preview, form.build()],
  [
    ['A5', 'A6'],
    ['A5', 'A7'],
  ],
)
