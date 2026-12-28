// Node.js 24. Rebuild only the marked part of the standalone page after editing the reference.
import { readFileSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'

const file = name => fileURLToPath(new URL(name, import.meta.url))
const htmlFile = file('seat-command.html')
const html = readFileSync(htmlFile, 'utf8')
const ts = readFileSync(file('seat-command.reference.ts'), 'utf8')
const core = ts.slice(ts.indexOf('// 2. 管理器'), ts.indexOf('function moveSelectedSeats'))
const api = 'return { execute, undo, redo, getHistory }'
if (!core.includes(api) || !core.includes('function createCompositeCommand')) {
  throw new Error('请核对命令管理器和组合命令的代码边界')
}
// 仅增加用于展示的只读快照。返回副本，界面不能改写历史数组。
const js = stripTypeScriptTypes(core.replace(api,
  'return { execute, undo, redo, getHistory, inspect: () => [undoStack.slice(), redoStack.slice()] }'))
  .replace(/[ \t]+$/gm, '').trim()
const block = /<!-- reference:start -->[\s\S]*?<!-- reference:end -->/
if (!block.test(html)) throw new Error('找不到页面内的源码标记')
const output = html.replace(block, () => [
  '<!-- reference:start -->',
  '<script id="reference" type="text/plain">' + ts.replace(/<\/script/gi, '&lt;/script') + '</script>',
  '<script>', js, '</script>', '<!-- reference:end -->'
].join('\n'))
if (process.argv.includes('--check')) {
  if (html !== output) throw new Error('请运行 node build-demo.mjs 同步演示代码')
} else {
  writeFileSync(htmlFile, output)
}
