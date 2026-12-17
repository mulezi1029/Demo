import { show } from '../../support.ts'

// 2　朴素实现
let locked = false
let confirmed = false
locked = true
confirmed = true
show(2, '按顺序锁座、出票', [locked, confirmed], [true, true])

// 3　需求变化
locked = false // 延迟到达的超时回调
show(
  3,
  '同时已出票且能编辑',
  { confirmed, editable: !locked },
  { confirmed: true, editable: true },
)

// 4　逐步重构
type Phase = 'selecting' | 'locked' | 'confirmed'
type Event = 'LOCK' | 'CONFIRM' | 'TIMEOUT'
const canLock = (n: number) => Number.isInteger(n) && n >= 1 && n <= 4
show(4, '先单独验证守卫', [0, 2, 5].map(canLock), [false, true, false])
function transition(phase: Phase, event: Event, count: number): Phase {
  if (phase === 'selecting' && event === 'LOCK' && canLock(count)) return 'locked'
  if (phase === 'locked' && event === 'CONFIRM') return 'confirmed'
  if (phase === 'locked' && event === 'TIMEOUT') return 'selecting'
  return phase
}
show(4, '跳过锁座无法确认', transition('selecting', 'CONFIRM', 2), 'selecting')

// 6　实现对比
const stateBehavior = { confirmed: { click: () => '显示票根' } }
show(
  6,
  '状态行为和转换规则',
  [stateBehavior.confirmed.click(), transition('confirmed', 'TIMEOUT', 2)],
  ['显示票根', 'confirmed'],
)

// 7　项目应用
let phase: Phase = 'selecting'
function send(event: Event) {
  phase = transition(phase, event, 2)
  return phase
}
show(
  7,
  '迟到超时不会重开订单',
  [send('LOCK'), send('CONFIRM'), send('TIMEOUT')],
  ['locked', 'confirmed', 'confirmed'],
)
