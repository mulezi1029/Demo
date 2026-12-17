import { show } from '../../support.ts'

// 2　朴素实现
type Listener = (ids: string[]) => void
let count = 0
const logs: string[] = []
let listener: Listener = ids => {
  count = ids.length
}
listener(['D5'])
show(2, '计数', count, 1)

// 3　需求变化
listener = ids => logs.push(ids.join(','))
listener(['D5', 'D6'])
show(3, '复现计数停在 1', [count, logs[0]], [1, 'D5,D6'])

// 4　逐步重构
const callbacks: Listener[] = [
  ids => {
    count = ids.length
  },
  listener,
]
callbacks.forEach(fn => fn(['D5', 'D6']))
show(4, '两人都收到', [count, logs.length], [2, 2])

function createSubject() {
  const entries = new Set<{ fn: Listener }>()
  return {
    subscribe(fn: Listener) {
      const entry = { fn }
      entries.add(entry)
      return () => {
        entries.delete(entry)
      }
    },
    emit(ids: string[]) {
      for (const entry of [...entries]) entry.fn([...ids])
    },
  }
}
const subject = createSubject()
const stop = subject.subscribe(ids => {
  count = ids.length
})
subject.subscribe(listener)
subject.emit(['A1'])
show(4, '一次发布驱动两个面板', [count, logs.at(-1)], [1, 'A1'])

// 6　实现对比
function directly(ids: string[]) {
  count = ids.length
  logs.push(ids.join(','))
}
directly(['A1'])
show(6, '固定调用同样能更新', [count, logs.at(-1)], [1, 'A1'])

// 7　项目应用
stop()
subject.emit(['B1', 'B2'])
show(7, '卸载计数器之后', [count, logs.at(-1)], [1, 'B1,B2'])
