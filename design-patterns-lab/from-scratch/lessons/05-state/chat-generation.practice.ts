/**
 * 状态模式独立练习：AI 聊天助手
 * Node.js 24: node lessons/05-state/chat-generation.practice.ts
 * 仅修改 TODO 区域；业务函数为同步模拟，不涉及网络、FSM 或异步竞态。
 * stop 后进入 completed，保留已有内容。
 *
 * 事件         idle          generating       completed       failed
 * send         开始生成       忽略             开始生成        开始生成
 * stop         忽略           停止→completed   忽略            忽略
 * regenerate   忽略           忽略             重新生成        重新生成
 * complete     忽略           完成→completed   忽略            忽略
 * fail         忽略           失败→failed      忽略            忽略
 * 开始生成、重新生成均进入 generating。
 */
import assert from 'node:assert/strict'

type StateName = 'idle' | 'generating' | 'completed' | 'failed'
const calls: string[] = []
function startGeneration(message: string) { calls.push('send:' + message) }
function stopGeneration() { calls.push('stop') }
function regenerateResponse() { calls.push('regenerate') }
function finishGeneration() { calls.push('complete') }
function recordError(error: Error) { calls.push('fail:' + error.message) }

// TODO 1: 定义统一状态行为契约，返回下一状态或 void。
interface State {}

// TODO 2: 实现四个状态对象。
const idleState: State = {}
const generatingState: State = {}
const completedState: State = {}
const failedState: State = {}

// TODO 3: 建立状态集合，持有当前状态。
let currentState: StateName = 'idle'

// TODO 4: 委托当前状态执行行为，统一更新状态。
function send(message: string): void { throw new Error('TODO') }
function stop(): void { throw new Error('TODO') }
function regenerate(): void { throw new Error('TODO') }
function complete(): void { throw new Error('TODO') }
function fail(error: Error): void { throw new Error('TODO') }

// 以下为验收区：不要修改。覆盖全部 20 个状态/事件组合。
const events = {
  send: () => send('hello'),
  stop,
  regenerate,
  complete,
  fail: () => fail(new Error('network'))
}
type EventName = keyof typeof events
const expected: Record<StateName, Partial<Record<EventName, [StateName, string]>>> = {
  idle: { send: ['generating', 'send:hello'] },
  generating: {
    stop: ['completed', 'stop'],
    complete: ['completed', 'complete'],
    fail: ['failed', 'fail:network']
  },
  completed: {
    send: ['generating', 'send:hello'],
    regenerate: ['generating', 'regenerate']
  },
  failed: {
    send: ['generating', 'send:hello'],
    regenerate: ['generating', 'regenerate']
  }
}
for (const state of Object.keys(expected) as StateName[]) {
  for (const event of Object.keys(events) as EventName[]) {
    currentState = state
    calls.length = 0
    events[event]()
    const result = expected[state][event]
    assert.equal(currentState, result?.[0] ?? state, state + '/' + event)
    assert.deepEqual(calls, result ? [result[1]] : [], state + '/' + event)
  }
}
currentState = 'idle'
calls.length = 0
send('hello')
stop()
regenerate()
complete()
send('next')
fail(new Error('network'))
regenerate()
assert.equal(currentState, 'generating')
assert.deepEqual(calls, ['send:hello', 'stop', 'regenerate', 'complete', 'send:next', 'fail:network', 'regenerate'])
console.log('PASS: 20 state/event combinations + full generation lifecycle')
