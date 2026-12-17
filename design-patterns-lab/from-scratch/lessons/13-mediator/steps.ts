import { show } from '../../support.ts'

// 2　朴素实现
const log: string[] = []
const detail = (id: string) => log.push('详情' + id)
detail('D5')
show(2, '画布直连详情', log, ['详情D5'])

// 3　需求变化
let events = 0
function mapClick() {
  if (++events < 4) listClick()
}
function listClick() {
  if (++events < 4) mapClick()
}
mapClick()
show(3, '一次点击绕回四次，已人为截断', events, 4)

// 4　逐步重构
const paint = (id: string) => log.push('画布' + id)
const mark = (id: string) => log.push('列表' + id)
log.length = 0
paint('A1')
show(4, '静默渲染不派发事件', log, ['画布A1'])
function coordinator() {
  let current: string | undefined
  return function select(id: string) {
    if (id === current) return
    current = id
    paint(id)
    mark(id)
    detail(id)
  }
}
const select = coordinator()
log.length = 0
select('D5')
show(4, '一次意图协调三处', log, ['画布D5', '列表D5', '详情D5'])

// 6　实现对比
select('D5')
show(6, '相同输入被过滤', log.length, 3)

// 7　项目应用
const fromList = select
fromList('B2')
show(7, '列表也能发起选择', log.slice(-3), ['画布B2', '列表B2', '详情B2'])
