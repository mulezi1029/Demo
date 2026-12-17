import { show } from '../../support.ts'

// 2　朴素实现
type Order = { logged: boolean; open: boolean; free: boolean }
const bad = { logged: false, open: false, free: false }
const login = (o: Order) => (o.logged ? null : '请登录')
show(2, '单条规则', login(bad), '请登录')

// 3　需求变化
function overwritten(o: Order) {
  let error = login(o)
  if (!o.open) error = '场次停售'
  if (!o.free) error = '无座'
  return error
}
show(3, '最后一个错误覆盖了第一项', overwritten(bad), '无座')

// 4　逐步重构
function early(o: Order) {
  if (!o.logged) return '请登录'
  if (!o.open) return '场次停售'
  return o.free ? null : '无座'
}
show(4, '提前返回', early(bad), '请登录')
type Rule = (order: Order) => string | null
const rules: Rule[] = [login, o => (o.open ? null : '场次停售'), o => (o.free ? null : '无座')]
function preflight(o: Order) {
  for (const rule of rules) {
    const error = rule(o)
    if (error !== null) return error
  }
  return null
}
show(4, '登录后才检查场次', preflight({ ...bad, logged: true }), '场次停售')

// 6　实现对比
show(
  6,
  '全部执行得到三个结果',
  rules.map(fn => fn(bad)),
  ['请登录', '场次停售', '无座'],
)

// 7　项目应用
const submit = (o: Order) => preflight(o) ?? 'LOCK'
show(
  7,
  '拦截与放行',
  [submit(bad), submit({ logged: true, open: true, free: true })],
  ['请登录', 'LOCK'],
)
