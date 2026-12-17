const patterns = require('./src/patterns');
const runChecks = require('./tests/cases');

// 命令行和两个页面都调用 tests/cases.js 的 runChecks。运行 node check.js 检查全部关卡，追加 8 则只检查第 8 关。
// 退出码供脚本判断结果。0 表示全部通过，1 表示有失败或异常，2 表示传入的关卡号不合法。
const arg = process.argv[2];
if (arg !== undefined && !/^[1-8]$/.test(arg)) {
  console.error('用法：node check.js [1-8]');
  process.exit(2);
}

async function main() {
  const groups = await runChecks(patterns, Number(arg));
  let failures = 0;
  for (const [index, group] of groups.entries()) {
    // 单关运行时，未选中的组仍占据原下标。跳过这些空组，打印的编号就和页面一致。
    if (!group.results.length) continue;
    console.log(`\n${index + 1}. ${group.name}`);
    for (const result of group.results) {
      if (!result.ok) failures++;
      console.log(result.ok ? '  ✓' : '  ×', result.name, result.message || '');
    }
  }
  if (failures) {
    console.log(`\n还有 ${failures} 个用例待完成。查看 practice/ 中对应的 TODO。\n`);
    process.exitCode = 1;
  } else {
    console.log('\n本次验收全部通过。');
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
