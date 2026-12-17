import { show } from '../../support.ts'

// 2　朴素实现
let loads = 0
const load = () => ({ number: ++loads })
show(2, '首次创建', load().number, 1)

// 3　需求变化
load()
show(3, '另一个工具也创建资源', loads, 2)

// 4　逐步重构
const shared = load()
const tools = [shared, shared]
show(4, '显式传递同一个对象', tools[0] === tools[1], true)
function editor() {
  let resource: { number: number } | undefined
  return {
    getResource() {
      return (resource ??= load())
    },
  }
}
const first = editor()
const before = loads
show(
  4,
  '访问两次只增加一次加载',
  [first.getResource() === first.getResource(), loads - before],
  [true, 1],
)

// 6　实现对比
show(6, '直接调用工厂产生不同实例', load() === load(), false)

// 7　项目应用
const next = editor()
show(7, '另一份编辑器实例', first.getResource() === next.getResource(), false)
