import { show } from '../../support.ts'

// 2　朴素实现
type Draw = (id: string) => string[]
const draw: Draw = id => [id]
show(2, '基础层', draw('D5'), ['D5'])

// 3　需求变化
function flags(id: string, vip: boolean, selected: boolean) {
  if (vip && selected) return [id, '角标', '描边']
  if (vip) return [id, '角标']
  return selected ? [id, '描边'] : [id]
}
show(3, '两种效果叠加', flags('D5', true, true), ['D5', '角标', '描边'])

// 4　逐步重构
const append = (layers: string[], name: string) => [...layers, name]
show(4, '单独追加一层', append(draw('D5'), '描边'), ['D5', '描边'])
function layer(name: string) {
  return (inner: Draw): Draw =>
    id =>
      append(inner(id), name)
}
const vip = layer('角标')
const outline = layer('描边')
const highlighted = outline(vip(draw))
show(4, '按组合顺序绘制', highlighted('D5'), ['D5', '角标', '描边'])

// 6　实现对比
show(6, '换顺序', vip(outline(draw))('D5'), ['D5', '描边', '角标'])

// 7　项目应用
const vipOnly = vip(draw)
const selectedOnly = outline(draw)
function render(id: string, isVip: boolean, selected: boolean) {
  if (isVip) return (selected ? highlighted : vipOnly)(id)
  return (selected ? selectedOnly : draw)(id)
}
show(
  7,
  '同一渲染器复用',
  [render('A1', true, true), render('A2', false, false)],
  [['A1', '角标', '描边'], ['A2']],
)
