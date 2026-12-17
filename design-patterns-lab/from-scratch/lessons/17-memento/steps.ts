import { show } from '../../support.ts'

// 2　朴素实现
let name = 'A1'
const old = name
name = 'B1'
show(2, '字符串副本', [old, name], ['A1', 'B1'])

// 3　需求变化
const row = [{ x: 10 }]
const shallow = [...row]
row[0].x = 37
show(3, '浅拷贝中的旧位置已失效', shallow[0].x, 37)

// 4　逐步重构
const copy = () => row.map(point => ({ ...point }))
const backup = copy()
row[0].x = 20
show(4, '复制每个坐标', backup[0].x, 37)
function checkpoint() {
  const saved = copy()
  return () => {
    row.splice(0, row.length, ...saved.map(p => ({ ...p })))
  }
}
const cancel = checkpoint()
row[0].x = 99
cancel()
show(4, '恢复快照', row[0].x, 20)

// 6　实现对比
row[0].x += 3
row[0].x -= 3
show(6, '简单平移也能做逆操作', row[0].x, 20)

// 7　项目应用
row.push({ x: 80 })
cancel()
show(7, '再次取消，新增座位被移除', row, [{ x: 20 }])
