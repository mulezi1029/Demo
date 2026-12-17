import { show } from '../../support.ts'

// 2　朴素实现
function original(price: number, type: string) {
  if (type === 'vip') return price * 0.9
  if (type === 'svip') return price * 0.8
  return price
}
show(
  2,
  '三个初始等级',
  ['normal', 'vip', 'svip'].map(t => original(100, t)),
  [100, 90, 80],
)

// 3　需求变化
show(3, '旧版漏掉新客，实际收取', original(100, 'newUser'), 100)
function expanded(price: number, type: string) {
  if (type === 'newUser') return Math.max(0, price - 20)
  if (type === 'enterprise') return price * 0.7
  if (type === 'student') return price * 0.85
  if (type === 'special') return price >= 200 ? price - 50 : price
  return original(price, type)
}
show(
  3,
  '先把全部新增规则写对',
  ['newUser', 'enterprise', 'student', 'special'].map(t => expanded(200, t)),
  [180, 140, 170, 150],
)

// 4　逐步重构
// 第一次重构。把计算与选择分开。
const vipPrice = (price: number) => price * 0.9
const newUserPrice = (price: number) => Math.max(0, price - 20)
function extracted(price: number, type: string) {
  if (type === 'vip') return vipPrice(price)
  if (type === 'newUser') return newUserPrice(price)
  return expanded(price, type)
}
show(4, '提取后保留老接口', extracted(100, 'newUser'), 80)

// 语言基础。先用加减法看清“函数引用”和“调用结果”的区别。
function add(a: number, b: number) {
  return a + b
}
function subtract(a: number, b: number) {
  return a - b
}
const operation = add
const result = operation(10, 5)
function calculate(a: number, b: number, fn: (x: number, y: number) => number) {
  return fn(a, b)
}
show(
  4,
  '保存函数，执行函数，替换函数',
  [typeof operation, result, calculate(10, 5, subtract)],
  ['function', 15, 5],
)

// 第二次重构。传入规则，收到函数以后再执行。
type PriceStrategy = (price: number) => number
function calculatePrice(price: number, strategy: PriceStrategy) {
  return strategy(price)
}
show(4, '传递函数引用', calculatePrice(100, vipPrice), 90)

// 第三次重构。类型固定了七个键，每个值必须是一种计价函数。
type Plan = 'normal' | 'vip' | 'svip' | 'newUser' | 'enterprise' | 'student' | 'special'
const pricing: Record<Plan, PriceStrategy> = {
  normal: p => p,
  vip: vipPrice,
  svip: p => p * 0.8,
  newUser: newUserPrice,
  enterprise: p => p * 0.7,
  student: p => p * 0.85,
  special: p => (p >= 200 ? p - 50 : p),
}
const quote = (p: number, plan: Plan) => calculatePrice(p, pricing[plan])
show(
  4,
  '回放旧等级、新等级和优惠边界',
  [
    quote(100, 'normal'),
    quote(100, 'vip'),
    quote(100, 'svip'),
    quote(10, 'newUser'),
    quote(199, 'special'),
    quote(200, 'special'),
  ],
  [100, 90, 80, 0, 199, 150],
)

// 6　实现对比
const vipRule = { label: '会员九折', calculate: vipPrice }
show(
  6,
  '用对象把名称和行为放在一起',
  [vipRule.label, vipRule.calculate(100)],
  ['会员九折', 90],
)

// 7　项目应用
type Point = { x: number; y: number }
type MoveStrategy = (start: Point, target: Point) => Point
const freeMove: MoveStrategy = (_start, target) => target
const gridMove: MoveStrategy = (_start, target) => ({
  x: Math.round(target.x / 10) * 10,
  y: Math.round(target.y / 10) * 10,
})
function moveSeat(start: Point, target: Point, strategy: MoveStrategy) {
  return strategy(start, target)
}
const start = { x: 10, y: 20 }
const target = { x: 37, y: 54 }
show(
  7,
  '同一目标切换移动方式',
  [moveSeat(start, target, freeMove), moveSeat(start, target, gridMove)],
  [
    { x: 37, y: 54 },
    { x: 40, y: 50 },
  ],
)
