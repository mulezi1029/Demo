// 文件上传 FSM 参考实现 · Node 24 · node upload-fsm.reference.ts
// 阅读顺序：先看 createUpload 和下方调用示例，再看 PAUSE / RESUME，最后看 RETRY。
// 沿用练习约定：用百分比模拟续传位置，调用方负责生成唯一请求 ID。
// Effects 是同步发出的指令，假设它们不抛异常。异步结果通过事件回传。
import assert from 'node:assert/strict'

type Failure = 'network' | 'denied'
type Input =
  | { type: 'START' | 'RESUME' | 'RETRY'; id: string }
  | { type: 'PAUSE' | 'CANCEL' }
  | { type: 'PROGRESS'; id: string; percent: number }
  | { type: 'COMPLETE'; id: string }
  | { type: 'FAIL'; id: string; error: Failure }

type View = Readonly<{
  state:
    | 'idle'
    | 'uploading'
    | 'paused'
    | 'failed'
    | 'blocked'
    | 'cancelled'
    | 'completed'
  id: string | null
  percent: number
  retryCount: number
  error: Failure | null
}>
interface Effects {
  start(id: string, offset: number): void
  abort(id: string): void
  notify(error: Failure): void
}
interface Upload {
  read(): View
  can(event: Input): boolean
  preview(event: Input): View | undefined
  dispatch(event: Input): void
}

type State = View['state']
type Context = Omit<View, 'state'>
const empty: Context = { id: null, percent: 0, retryCount: 0, error: null }

// 每个事件只能读取自己携带的字段。Input 里的 START / RESUME / RETRY 共用 id。
type Kind = Input['type']
type EventOf<K extends Kind> = Input & { type: K }
type Rule<K extends Kind> = {
  target: State
  guard?: (ctx: Context, event: EventOf<K>) => boolean
  updateContext: (ctx: Context, event: EventOf<K>) => Context
  effect?: (effects: Effects, before: View, after: View) => void
}
type Table = Record<State, { [K in Kind]?: Rule<K>[] }>

// 启动看新快照，终止看旧快照。暂停后的 id 已清空。
function startUpload(effects: Effects, _before: View, after: View) {
  if (after.id !== null) effects.start(after.id, after.percent)
}
function abortUpload(effects: Effects, before: View) {
  if (before.id !== null) effects.abort(before.id)
}
function isCurrent(ctx: Context, event: { id: string }) {
  return ctx.id === event.id
}

const start: Rule<'START'> = {
  target: 'uploading',
  updateContext: (_, event) => ({ ...empty, id: event.id }),
  effect: startUpload,
}
const cancel: Rule<'CANCEL'> = {
  target: 'cancelled',
  updateContext: () => empty,
}

const transitions: Table = {
  idle: { START: [start] },
  uploading: {
    PROGRESS: [
      {
        target: 'uploading',
        guard: (ctx, e) =>
          isCurrent(ctx, e) &&
          Number.isInteger(e.percent) &&
          e.percent > ctx.percent &&
          e.percent < 100,
        updateContext: (ctx, e) => ({ ...ctx, percent: e.percent }),
      },
    ],
    PAUSE: [
      {
        target: 'paused',
        updateContext: (ctx) => ({ ...ctx, id: null }),
        effect: abortUpload,
      },
    ],
    CANCEL: [{ ...cancel, effect: abortUpload }],
    COMPLETE: [
      {
        target: 'completed',
        guard: isCurrent,
        updateContext: (ctx) => ({ ...ctx, id: null, percent: 100 }),
      },
    ],
    FAIL: [
      {
        target: 'failed',
        guard: isCurrent,
        updateContext: (ctx, e) => ({ ...ctx, id: null, error: e.error }),
      },
    ],
  },
  paused: {
    RESUME: [
      {
        target: 'uploading',
        updateContext: (ctx, e) => ({ ...ctx, id: e.id }),
        effect: startUpload,
      },
    ],
    CANCEL: [cancel],
  },
  failed: {
    RETRY: [
      {
        target: 'uploading',
        guard: (ctx) => ctx.error === 'network' && ctx.retryCount < 2,
        updateContext: (ctx, e) => ({
          ...ctx,
          id: e.id,
          error: null,
          retryCount: ctx.retryCount + 1,
        }),
        effect: startUpload,
      },
      {
        target: 'blocked',
        guard: (ctx) =>
          ctx.error === 'denied' ||
          (ctx.error === 'network' && ctx.retryCount >= 2),
        updateContext: (ctx) => ctx,
        effect: (effects, _, after) => {
          if (after.error !== null) effects.notify(after.error)
        },
      },
    ],
    CANCEL: [cancel],
  },
  blocked: { CANCEL: [cancel] },
  cancelled: { START: [start] },
  completed: { START: [start] },
}

// 只判断能否处理。即使目标是 blocked，RETRY 仍是合法事件。
function resolveTransition<K extends Kind>(
  view: View,
  event: EventOf<K>,
): Rule<K> | undefined {
  const candidates = transitions[view.state][event.type]
  return candidates?.find((rule) => !rule.guard || rule.guard(view, event))
}

// 纯计算，返回待提交的快照和待执行的函数引用。
function transition<K extends Kind>(before: View, event: EventOf<K>) {
  const rule = resolveTransition<K>(before, event)
  if (!rule) return
  const { state: _state, ...context } = before
  const next: View = Object.freeze({
    ...rule.updateContext(context, event),
    state: rule.target,
  })
  return { next, effect: rule.effect }
}

function createUpload(effects: Effects): Upload {
  let snapshot: View = Object.freeze({ ...empty, state: 'idle' })
  function dispatch(event: Input) {
    const before = snapshot
    const result = transition(before, event)
    if (!result) return
    snapshot = result.next
    result.effect?.(effects, before, result.next)
  }
  return {
    read: () => snapshot,
    can: (event) => resolveTransition(snapshot, event) !== undefined,
    preview: (event) => transition(snapshot, event)?.next,
    dispatch,
  }
}

// 示例：A 上传至 35% 暂停，B 续传。A 的迟到结果不能完成 B。
function demo() {
  const upload = createUpload({
    start: (id, offset) => console.log('启动', id, offset + '%'),
    abort: (id) => console.log('中止', id),
    notify: (error) => console.log('无法重试', error),
  })
  upload.dispatch({ type: 'START', id: 'A' })
  upload.dispatch({ type: 'PROGRESS', id: 'A', percent: 35 })
  console.log('暂停预览', upload.preview({ type: 'PAUSE' }))
  upload.dispatch({ type: 'PAUSE' })
  upload.dispatch({ type: 'RESUME', id: 'B' })
  upload.dispatch({ type: 'COMPLETE', id: 'A' })
  console.log('收到 A 的过期回调后', upload.read())
}
demo()

// 验收区。每一步都检查查询纯度、转换结果、提交顺序与调用次数。
const base: View = {
  state: 'idle',
  id: null,
  percent: 0,
  retryCount: 0,
  error: null,
}
function scenario() {
  const log: unknown[] = []
  const api: Upload = createUpload({
    start: (id, offset) => log.push(['start', id, offset, api.read()]),
    abort: (id) => log.push(['abort', id, api.read()]),
    notify: (error) => log.push(['notify', error, api.read()]),
  })
  assert.deepEqual(api.read(), base)
  function step(event: Input, patch?: Partial<View>, call?: unknown[]) {
    const before = Object.freeze(api.read())
    const expected = patch && { ...before, ...patch }
    const label = before.state + ' ' + JSON.stringify(event)
    assert.equal(api.can(event), !!patch, label)
    assert.deepEqual(api.preview(event), expected, label)
    assert.equal(api.read(), before, label)
    assert.deepEqual(log, [], label)
    api.dispatch(event)
    assert.deepEqual(api.read(), expected ?? before, label)
    if (!patch) assert.equal(api.read(), before, label)
    assert.deepEqual(log.splice(0), call ? [[...call, expected]] : [], label)
  }
  return step
}
const a = scenario()
a({ type: 'PAUSE' })
a({ type: 'START', id: 'A' }, { state: 'uploading', id: 'A' }, [
  'start',
  'A',
  0,
])
a({ type: 'START', id: 'duplicate' })
a({ type: 'PROGRESS', id: 'A', percent: 35 }, { percent: 35 })
for (const percent of [-1, 0, 20, 35, 36.5, 100, 101])
  a({ type: 'PROGRESS', id: 'A', percent })
a({ type: 'PAUSE' }, { state: 'paused', id: null }, ['abort', 'A'])
a({ type: 'COMPLETE', id: 'A' })
a({ type: 'RESUME', id: 'B' }, { state: 'uploading', id: 'B' }, [
  'start',
  'B',
  35,
])
a({ type: 'FAIL', id: 'A', error: 'network' })
a({ type: 'PROGRESS', id: 'A', percent: 90 })
a({ type: 'COMPLETE', id: 'A' })
a({ type: 'COMPLETE', id: 'B' }, { state: 'completed', id: null, percent: 100 })
a({ type: 'COMPLETE', id: 'B' })
a({ type: 'START', id: 'C' }, { ...base, state: 'uploading', id: 'C' }, [
  'start',
  'C',
  0,
])
a({ type: 'CANCEL' }, { ...base, state: 'cancelled' }, ['abort', 'C'])
a({ type: 'START', id: 'D' }, { state: 'uploading', id: 'D' }, [
  'start',
  'D',
  0,
])
a({ type: 'PAUSE' }, { state: 'paused', id: null }, ['abort', 'D'])
a({ type: 'CANCEL' }, { state: 'cancelled' })
for (const error of ['network', 'denied'] as const) {
  const b = scenario()
  b({ type: 'START', id: '0' }, { state: 'uploading', id: '0' }, [
    'start',
    '0',
    0,
  ])
  b({ type: 'PROGRESS', id: '0', percent: 42 }, { percent: 42 })
  const limit = error === 'network' ? 2 : 0
  for (let i = 0; i <= limit; i++) {
    b(
      { type: 'FAIL', id: String(i), error },
      { state: 'failed', id: null, error },
    )
    const id = String(i + 1)
    if (i < limit) {
      b(
        { type: 'RETRY', id },
        { state: 'uploading', id, retryCount: i + 1, error: null },
        ['start', id, 42],
      )
      b({ type: 'COMPLETE', id: String(i) })
    } else {
      b({ type: 'RETRY', id }, { state: 'blocked' }, ['notify', error])
    }
  }
  b({ type: 'RETRY', id: 'x' })
  b({ type: 'CANCEL' }, { ...base, state: 'cancelled' })
}
console.log('PASS · 上传、暂停恢复、过期回调、重试限制、取消与副作用顺序')
