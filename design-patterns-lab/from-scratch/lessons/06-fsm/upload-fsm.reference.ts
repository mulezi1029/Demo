// 文件上传 FSM 参考实现 · Node 24 · node upload-fsm.reference.ts
// 阅读顺序：先看 createUpload 和下方调用示例，再看 PAUSE / RESUME，最后看 RETRY。
// 沿用练习约定：用百分比模拟续传位置，调用方负责生成唯一请求 ID。
// Effects 是同步发出的指令，假设它们不抛异常。异步结果通过事件回传。
import assert from 'node:assert/strict'

import { createUpload, type View, type Upload } from './upload-machine.ts'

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
