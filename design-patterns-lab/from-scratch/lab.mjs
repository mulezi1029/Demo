import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { deepStrictEqual } from 'node:assert'
import { results } from './support.ts'

const root = new URL('./lessons/', import.meta.url)
const keys = readdirSync(root)
  .filter(name => /^\d\d-/.test(name))
  .sort()
const [mode = 'learn', raw, section] = process.argv.slice(2)
const number = Number(raw ?? 1)
const file = (key, name) => new URL(key + '/' + name, root)
const read = (key, name) => readFileSync(file(key, name), 'utf8').replaceAll('\r\n', '\n')
function usage() {
  console.error('用法：node lab.mjs learn 1 [1-8] | check 1 | test | guide')
  process.exit(1)
}
if (!['learn', 'check', 'test', 'guide'].includes(mode)) usage()
if (raw && (!Number.isInteger(number) || number < 1 || number > keys.length)) usage()
if (section && (mode !== 'learn' || !/^[1-8]$/.test(section))) usage()

// 文档、源文件和实际输出按步骤号配对，命令行与离线讲义不另存一套案例。
async function load(key) {
  results.length = 0
  await import(file(key, 'steps.ts'))
  const [header, ...parts] = read(key, 'README.md').split(/^## /m)
  const code = {}
  const chunks = read(key, 'steps.ts').split(/^\/\/ ([23467])　[^\n]+\n/m)
  for (let i = 1; i < chunks.length; i += 2) code[chunks[i]] = chunks[i + 1].trim()
  deepStrictEqual(Object.keys(code), ['2', '3', '4', '6', '7'], key)
  deepStrictEqual(
    parts.map(s => Number(s[0])),
    [1, 2, 3, 4, 5, 6, 7, 8],
    key,
  )
  const steps = parts.map((body, i) => {
    const id = i + 1
    const output = results.filter(r => r.step === id)
    if (code[id] && !output.length) throw Error(key + ' 缺少实际演示')
    const hints = [...body.matchAll(/<\/summary>\s*([^<]+)\s*<\/details>/g)].map(m => m[1].trim())
    const questions = body.split('**写完再回答**')[1]?.trim() ?? ''
    const paragraphs = body.split('\n\n')
    const task = paragraphs[1]?.match(/^> \*\*先动手\*\*　(.+)$/)?.[1]
    if ([2, 3, 4].includes(id) && !task) throw Error(key + ' 缺少阶段任务')
    if (id === 8 && (hints.length !== 2 || !questions)) throw Error(key + ' 缺少提示或复盘')
    return {
      name: paragraphs[0],
      task,
      text: paragraphs[task ? 2 : 1],
      source: id === 8 ? read(key, 'practice.ts').trim() : code[id],
      output,
      hints,
      questions,
    }
  })
  return { key, title: header.split('\n')[0].slice(2), steps }
}

async function check(key) {
  const cases = (await import(file(key, 'cases.mjs'))).default
  let passed = 0
  let pending = 0
  for (const [name, run] of cases) {
    try {
      await run()
      console.log('  ✓', name)
      passed++
    } catch (error) {
      if (error?.message === '本题待实现' || error?.actual?.message === '本题待实现') {
        pending++
        console.log('  ○ 待作答', name)
      } else {
        console.error('  ×', name, '\n', error?.stack ?? error)
      }
    }
  }
  console.log(key, '已通过 ' + passed + '/' + cases.length, '待作答 ' + pending)
  if (passed !== cases.length) process.exitCode = pending === cases.length ? 2 : 1
}

if (mode === 'check') {
  if (!raw) usage()
  await check(keys[number - 1])
} else if (mode === 'learn') {
  const lesson = await load(keys[number - 1])
  console.log('\n' + lesson.title)
  for (const step of lesson.steps) {
    if (section && step.name[0] !== section) continue
    console.log('\n' + step.name)
    if (step.task) console.log('先动手　' + step.task)
    console.log(step.text + '\n')
    if (section === '5') console.log(lesson.steps[3].source)
    if (step.source) console.log(step.source)
    for (const r of step.output) console.log('  →', r.label, JSON.stringify(r.value))
    if (step.questions) console.log('\n写完再回答\n' + step.questions)
  }
  console.log(
    '\n作答位置：lessons/' + lesson.key + '/practice.ts\n验收：node lab.mjs check ' + number,
  )
} else {
  let cases = 0
  const lessons = []
  for (const key of keys) {
    const lesson = await load(key)
    lessons.push(lesson)
    cases += results.length
    if (mode === 'test') console.log('✓', lesson.title, results.length + ' 项演示断言')
  }
  console.log(
    '演示通过 ' + cases + ' 项，共 ' + lessons.length + ' 章。手写题请用 check 单独验收。',
  )
  if (mode === 'guide') {
    const template = readFileSync(new URL('reader.html', import.meta.url), 'utf8')
    const data = JSON.stringify(lessons).replaceAll('<', '\\u003c')
    writeFileSync(
      new URL('guide.html', import.meta.url),
      template.replace('/* DATA */[]', () => data),
    )
    console.log('已生成离线讲义 guide.html，可直接用浏览器打开。')
  }
}
