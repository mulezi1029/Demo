import { show } from '../../support.ts'

// 2　朴素实现
let reads = 0
type Read = (id: string) => string
const source: Read = id => {
  reads++
  return '座位' + id
}
show(2, '首次查看', source('D5'), '座位D5')

// 3　需求变化
source('D5')
show(3, '重复读取次数', reads, 2)

// 4　逐步重构
const key = (venue: string, id: string) => JSON.stringify([venue, id])
show(4, '两个场馆的键不同', key('A', 'D5') !== key('B', 'D5'), true)
function cached(load: Read): Read {
  const memory = new Map<string, string>()
  return id => {
    if (!memory.has(id)) memory.set(id, load(id))
    return memory.get(id)!
  }
}
reads = 0
const read = cached(source)
read('D5')
read('D5')
show(4, '一次缓存，实际读取', reads, 1)

// 6　实现对比
source('D5')
show(6, '直接读取会访问底层', reads, 2)

// 7　项目应用
const nextVenue = cached(source)
nextVenue('D5')
show(7, '切换场馆，缓存隔离', reads, 3)
