type Failure = 'network' | 'denied'
type Input =
  | { type: 'START' | 'RESUME' | 'RETRY'; id: string }
  | { type: 'PAUSE' | 'CANCEL' }
  | { type: 'PROGRESS'; id: string; percent: number }
  | { type: 'COMPLETE'; id: string }
  | { type: 'FAIL'; id: string; error: Failure }

export type View = Readonly<{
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
export interface Upload {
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

export function createUpload(effects: Effects): Upload {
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
