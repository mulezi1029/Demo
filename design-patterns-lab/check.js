const patterns = require('./src/patterns');
const runChecks = require('./tests/cases');

const arg = process.argv[2];
if (arg !== undefined && !/^[1-6]$/.test(arg)) {
  console.error('用法：node check.js [1-6]');
  process.exit(2);
}

let failures = 0;
const groups = runChecks(patterns, Number(arg));
for (const [index, group] of groups.entries()) {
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
