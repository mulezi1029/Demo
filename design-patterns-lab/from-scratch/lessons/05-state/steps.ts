import { show } from '../../support.ts'

// 2　朴素实现
function click(selected: boolean) {
  return selected ? 'remove' : 'select'
}
show(2, '再次点击', click(true), 'remove')

// 3　需求变化
function wrong(selected: boolean, full: boolean) {
  return full ? 'full' : click(selected)
}
show(3, '复现满额无法取消', wrong(true, true), 'full')

// 4　逐步重构
function fixed(selected: boolean, full: boolean) {
  if (selected) return 'remove'
  return full ? 'full' : 'select'
}
show(4, '先修正条件顺序', fixed(true, true), 'remove')
type Behavior = { label: string; click(full: boolean): string }
const available: Behavior = { label: '可选', click: full => (full ? 'full' : 'select') }
const selected: Behavior = { label: '已选', click: () => 'remove' }
const locked: Behavior = { label: '锁定', click: () => 'locked' }
function createSeat(current: Behavior) {
  return {
    setState(next: Behavior) {
      current = next
    },
    get label() {
      return current.label
    },
    click(full: boolean) {
      return current.click(full)
    },
  }
}
const seat = createSeat(selected)
show(4, '满额仍可移除', seat.click(true), 'remove')

// 6　实现对比
seat.setState(available)
show(6, '同样的点击，换状态后受限', seat.click(true), 'full')

// 7　项目应用
seat.setState(locked)
show(7, '页面读取文案和点击意图', [seat.label, seat.click(false)], ['锁定', 'locked'])
