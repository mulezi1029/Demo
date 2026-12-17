import { show } from '../../support.ts'

// 2　朴素实现
const log: string[] = []
const lock = (id: string) => log.push('锁' + id)
const create = (id: string) => log.push('订单' + id)
lock('D5')
create('D5')
show(2, '购买按钮', log, ['锁D5', '订单D5'])

// 3　需求变化
log.length = 0
create('A1')
show(3, '快捷入口漏锁', log, ['订单A1'])

// 4　逐步重构
function shared(id: string) {
  lock(id)
  create(id)
}
log.length = 0
shared('A1')
show(4, '抽取公共流程', log, ['锁A1', '订单A1'])
type Services = {
  allowed(id: string): boolean
  lock(id: string): void
  create(id: string): void
}
function checkout(api: Services) {
  return function book(id: string) {
    if (!api.allowed(id)) return '不可售'
    api.lock(id)
    api.create(id)
    return '成功'
  }
}
const book = checkout({ allowed: id => id !== 'B9', lock, create })
show(4, '库存不允许时停止', book('B9'), '不可售')

// 6　实现对比
const fromPartner = (number: number) => 'A' + number
show(6, '适配器提供参数，门面组织步骤', book(fromPartner(3)), '成功')

// 7　项目应用
log.length = 0
const onClick = book
const onShortcut = book
onClick('B9')
onShortcut('A1')
show(7, '拦截的座位没有进入订单', log, ['锁A1', '订单A1'])
