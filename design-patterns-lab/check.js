const patterns = require('./src/patterns');
const runChecks = require('./tests/cases');

// 在练习目录运行 node check.js 验收全部关卡，追加关卡号（如 8）可单独验收。
// 退出码 0 表示通过，1 表示验收失败或运行异常，2 表示关卡号无效。
const arg = process.argv[2];
if (arg !== undefined && !/^[1-8]$/.test(arg)) {
  console.error('用法：node check.js [1-8]');
  process.exit(2);
}

async function main() {
  const groups = await runChecks(patterns, Number(arg));
  let failures = 0;
  for (const [index, group] of groups.entries()) {
    // 单关验收也保留其他关卡的数组位置，跳过空组即可维持与页面一致的编号。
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
