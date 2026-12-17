import { show } from '../../support.ts'

// 2　朴素实现
function csv(ids: string[]) {
  return ids.length ? ids.join(',') : null
}
show(2, '文本格式', csv(['A1', 'A2']), 'A1,A2')

// 3　需求变化
show(3, '空列表处理不一致', [csv([]), JSON.stringify([])], [null, '[]'])

// 4　逐步重构
const valid = (ids: string[]) => ids.length > 0
show(4, '校验规则', valid([]), false)
abstract class ExportFlow {
  run(ids: string[]) {
    return valid(ids) ? this.format(ids) : null
  }
  protected abstract format(ids: string[]): string
}
class JsonExport extends ExportFlow {
  protected format(ids: string[]) {
    return JSON.stringify(ids)
  }
}
class TextExport extends ExportFlow {
  protected format(ids: string[]) {
    return ids.join(',')
  }
}
show(
  4,
  '两种格式共用同一判断',
  [new JsonExport().run([]), new TextExport().run([])],
  [null, null],
)

// 6　实现对比
const formatWith = (ids: string[], format: (xs: string[]) => string) =>
  valid(ids) ? format(ids) : null
show(6, '用函数参数替换步骤', formatWith(['D5'], JSON.stringify), '["D5"]')

// 7　项目应用
const exporters = { text: new TextExport(), json: new JsonExport() }
show(7, '工具栏统一调用', exporters.json.run(['B1']), '["B1"]')
