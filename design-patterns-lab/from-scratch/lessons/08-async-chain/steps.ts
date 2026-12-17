import { show } from '../../support.ts'

// 2　朴素实现
const calls: string[] = []
async function login() {
  calls.push('登录')
  return '请登录'
}
show(2, '等待登录检查', await login(), '请登录')

// 3　需求变化
async function seats() {
  calls.push('座位')
  return null
}
async function sale() {
  calls.push('场次')
  return null
}
const rules = [login, sale, seats]
calls.length = 0
const all = await Promise.all(rules.map(fn => fn()))
show(
  3,
  '文案没错，但请求已发出',
  [all.find(Boolean), calls],
  ['请登录', ['登录', '场次', '座位']],
)

// 4　逐步重构
async function pair() {
  const error = await login()
  if (error !== null) return error
  return sale()
}
show(4, '先写两步', await pair(), '请登录')
type Check = () => Promise<string | null>
async function serial(checks: Check[]) {
  for (const check of checks) {
    const result = await check()
    if (result !== null) return result
  }
  return null
}
calls.length = 0
show(4, '串行拦截', [await serial(rules), calls], ['请登录', ['登录']])

// 6　实现对比
calls.length = 0
await Promise.all([sale(), seats()])
show(6, '独立查询全部启动', calls, ['场次', '座位'])

// 7　项目应用
let busy = false
async function onClick(checks: Check[]) {
  if (busy) return '处理中'
  busy = true
  try {
    return (await serial(checks)) ?? 'LOCK'
  } finally {
    busy = false
  }
}
const failed = await onClick([
  async () => {
    throw new Error('超时')
  },
]).catch(e => e.message)
show(7, '失败后可重试', [failed, busy, await onClick([sale, seats])], ['超时', false, 'LOCK'])
