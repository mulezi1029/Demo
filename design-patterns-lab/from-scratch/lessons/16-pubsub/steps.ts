import { show } from '../../support.ts'

// 2　朴素实现
const notes: string[] = []
const picked = (x: string) => notes.push('选择' + x)
const saved = (x: string) => notes.push('保存' + x)
picked('D5')
show(2, '选座通知', notes, ['选择D5'])

// 3　需求变化
notes.length = 0
for (const fn of [picked, saved]) fn('D5')
show(3, '错误广播', notes, ['选择D5', '保存D5'])

// 4　逐步重构
type Topic = 'pick' | 'save'
const channels: Record<Topic, ((value: string) => void)[]> = { pick: [], save: [] }
channels.pick.push(picked)
channels.save.push(saved)
show(4, '先按主题分类', channels.pick.length, 1)
function publish(topic: Topic, value: string) {
  for (const fn of channels[topic]) fn(value)
}
notes.length = 0
publish('pick', 'D5')
show(4, '只有匹配面板收到', notes, ['选择D5'])

// 6　实现对比
notes.length = 0
saved('V1')
show(6, '直接通知已知的接收者', notes, ['保存V1'])

// 7　项目应用
notes.length = 0
channels.pick.length = 0
publish('pick', 'A2')
publish('save', 'V2')
show(7, '卸载唯一的选择面板', notes, ['保存V2'])
