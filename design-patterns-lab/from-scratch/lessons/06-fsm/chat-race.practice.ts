// Node 24 · node chat-race.practice.ts
// B 已经替代 A。只补两个 TODO，使用纯 Guard 和不可变更新。
// generating 只接受当前请求的 FAIL / COMPLETE。其他情况返回 undefined。
// FAIL 保存错误，COMPLETE 清除错误。两者都释放请求 ID，保留内容和重试次数。
// effect 只在 dispatch 提交后调用一次，传入已提交的快照。
import assert from 'node:assert/strict'

type Snapshot = Readonly<{
  state: 'generating' | 'failed' | 'completed'
  context: Readonly<{requestId: string | null, retryCount: number, content: string, error: string | null}>
}>
type Reply = {type:'FAIL', requestId:string, error:string} | {type:'COMPLETE', requestId:string}


type StateName = Snapshot['state']
type Context = Snapshot['context']

interface Transition {
  target: StateName
  guard: (ctx: Context, event: Reply) => boolean
  updateContext: (ctx: Context, event: Reply) => Context
}

type TransitionTable = Partial<
  Record<StateName, Partial<Record<Reply['type'], Transition>>>
  >

const transitionTable: TransitionTable = {
  generating: {
    FAIL: {
      target: 'failed',
      guard: (ctx: Context, event: Reply) => event.requestId === ctx.requestId,
      updateContext: (ctx: Context, event: Reply) => ({
        ...ctx,
        requestId: null,
        error: event.type === 'FAIL' ? event.error : null,
      } as const)
    },
    COMPLETE: {
      target: 'completed',
      guard: (ctx: Context, event: Reply) => event.requestId === ctx.requestId,
      updateContext: (ctx: Context, event: Reply) => ({
        ...ctx,
        requestId: null,
        error: null,
      } as const)
    },
  }
}

function transition(s: Snapshot, e: Reply): Snapshot | undefined {
  // TODO 1 先校验，再计算下一份快照
  const rule = transitionTable[s.state]?.[e.type]
  if (!rule) return undefined
  if (!rule.guard(s.context, e)) return undefined

  const nextContext = rule.updateContext(s.context, e)

  return {
    state: rule.target,
    context: nextContext
  }
}

function createChat(initial: Snapshot, effect: (next: Snapshot) => void) {
  let snapshot = initial
  const preview = (e: Reply) => transition(snapshot, e)
  const can = (e: Reply) => preview(e) !== undefined
  function dispatch(e: Reply) {
    // TODO 2 复用 preview，忽略无效事件，提交并执行副作用
    const next = preview(e)
    if (!next) return
    snapshot = next
    effect(next)
  }
  return {can, preview, dispatch, read: () => snapshot}
}

// 验收区。模拟异步回调乱序到达，无需网络或定时器。
const initial: Snapshot = Object.freeze({
  state:'generating', context:Object.freeze({requestId:'B', retryCount:3, content:'部分回复', error:null})
})
for (const type of ['FAIL','COMPLETE'] as const) {
  const effects: Snapshot[] = []
  const chat = createChat(initial, next => {
    assert.equal(chat.read(), next, '应先提交再执行 effect')
    effects.push(next)
  })
  for (const stale of [{type:'FAIL',requestId:'A',error:'旧错误'}, {type:'COMPLETE',requestId:'A'}] as const) {
    assert.equal(chat.can(stale),false)
    assert.equal(chat.preview(stale),undefined)
    chat.dispatch(stale)
    assert.equal(chat.read(),initial)
  }
  const event: Reply = type === 'FAIL' ? {type,requestId:'B',error:'超时'} : {type,requestId:'B'}
  const expected = {
    state:type === 'FAIL' ? 'failed':'completed',
    context:{...initial.context,requestId:null,error:type === 'FAIL' ? '超时':null}
  }
  assert.ok(chat.can(event))
  assert.deepEqual(chat.preview(event),expected)
  assert.equal(chat.read(),initial)
  assert.equal(effects.length,0)
  chat.dispatch(event)
  assert.deepEqual(chat.read(),expected)
  chat.dispatch(event)
  assert.deepEqual(effects,[expected])
  assert.deepEqual(chat.read(),expected)
}
console.log('PASS · 过期事件、预览、成功与失败、重复回调、提交顺序')
