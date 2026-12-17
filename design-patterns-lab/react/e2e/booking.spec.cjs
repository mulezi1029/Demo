const { test, expect } = require('@playwright/test');
const { readFile } = require('node:fs/promises');
const chapters = require('../../guide/chapters');
const runChecks = require('../../tests/cases');
const patterns = require('../../src/patterns');

// 前七关固定要求通过。先独立验收第 8 关，再按结果检查页面进度、拦截位置和实际发出的请求数。
let passed, complete, progress;
test.beforeAll(async () => {
  const group = (await runChecks(patterns, 8))[7];
  passed = group.results.filter(result => result.ok).length;
  complete = passed === 3;
  progress = complete ? '8 / 8 已完成' : '7 / 8 已完成';
});

async function openLesson(page, index) {
  const lesson = page.locator('.tasks details').nth(index);
  if (!await lesson.evaluate(item => item.open)) await lesson.locator('summary').click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#progress')).toHaveText(progress);
  await expect(page.locator('.tasks details:nth-of-type(-n+7) .num.pass')).toHaveCount(7);
  await expect(page.locator('#seats button')).toHaveCount(60);
});

test('验证本关、提示、全部验收与练习指南不影响订单', async ({ page }) => {
  await openLesson(page, 0);
  await page.locator('#plan').selectOption('member');
  await page.getByText('提示', { exact: true }).click();
  await expect(page.locator('.tip')).toBeVisible();
  await page.getByText('验证本关').click();
  await expect(page.locator('.body .case.ok')).toHaveCount(3);
  await page.getByText('运行全部').click();
  await expect(page.locator('dialog .case')).toHaveCount(24);
  await expect(page.locator('dialog .case.ok')).toHaveCount(21 + passed);
  await page.keyboard.press('Escape');
  await page.getByText('练习指南').click();
  await expect(page.locator('dialog')).toContainText('起步版');
  await page.getByLabel('关闭').click();
  await expect(page.locator('#total')).toHaveText('¥76.80');
});

test('满额可取消，换票源和重置后订阅不重复', async ({ page }) => {
  const seat = id => page.locator(`[data-id="${id}"]`);
  for (const id of ['A1', 'A2', 'B1']) await seat(id).click();
  await expect(page.locator('#toast')).toHaveText('每次最多选择 4 个座位');
  await page.getByLabel('取消 D5').click();
  await expect(page.locator('#total')).toHaveText('¥144');
  await expect(page.locator('#counter')).toHaveText('变更 3 次');
  await page.locator('#source').selectOption('partner');
  await expect(page.locator('#counter')).toHaveText('变更 0 次');
  await page.locator('#reset').click();
  await seat('A1').click();
  await expect(page.locator('#counter')).toHaveText('变更 1 次');
  await page.locator('.activity').click();
  await expect(page.locator('.log li')).toHaveText(['D5、D6、A1']);
});

// 每行对应一关，各列是操作橙框所指控件后的预期总价。这样也能发现步骤和控件的对应关系出错。
const expectedTotals = [
  ['84', '132', '168'],
  ['85', '85'],
  ['144', '96', '96'],
  ['0', '96', '0', '96', '144'],
  ['96', '96', '96', '48'],
  ['96', '96', '96', '96', '96'],
  Array(8).fill('96'),
  Array(8).fill('96'),
];

async function checkPreflight(page, step, remote) {
  await expect(page.locator('#counter')).toHaveText('变更 0 次');
  await expect(page.locator('#chips button')).toHaveText(['D5', 'D6']);
  // 从索引 0 开始，每两步检查一轮。先改异常条件并清掉旧报告，再尝试锁座并核对新的执行记录。
  if (step % 2 === 0) {
    await expect(page.locator('.check-report')).toBeEmpty();
    await expect(page.locator('.fault-list :checked')).toHaveCount(3 - step / 2);
    return;
  }
  const skipped = remote ? (complete ? '未发出' : '拦截') : '未执行';
  const results = {
    1: ['请先登录', '拦截', skipped, skipped],
    3: ['该场次已停售', '通过', '拦截', skipped],
    5: ['座位已被占用', '通过', '通过', '拦截'],
    7: ['预检通过', '通过', '通过', '通过'],
  };
  const [reason, login, sale, seat] = results[step];
  await expect(page.locator('.check-report strong')).toHaveText(reason);
  if (remote) {
    const count = complete && step < 5 ? (step + 1) / 2 : 3;
    await expect(page.locator('.check-report small')).toHaveText(`已发 ${count} 个请求`);
  }
  await expect(page.locator('.check-report span')).toHaveText([
    '登录 · ' + login, '场次 · ' + sale, '座位 · ' + seat,
  ]);
  if (step === 7) await expect(page.locator('#phase')).toHaveText('座位已锁定');
  else await expect(page.locator('#plan')).toBeEnabled();
}

chapters.forEach(({ name, steps }, i) => {
  test(`跟练 · ${name}`, async ({ page }) => {
    await openLesson(page, i);
    await page.getByText('开始跟练').click();
    for (const [step, instruction] of steps.entries()) {
      await expect(page.locator('.instruction')).toHaveText(instruction.action);
      const spot = page.locator('[data-spot="true"]');
      await expect(spot).toBeVisible();
      if (step === 0 && i < 2) {
        await spot.locator('select').selectOption(i === 0 ? 'pair' : 'partner');
      } else {
        // 已售和锁定座位带有 aria-disabled，仍需触发点击才能检查原因提示。
        await spot.click({ force: await spot.getAttribute('aria-disabled') === 'true' });
      }
      await expect(page.locator('#total')).toHaveText('¥' + expectedTotals[i][step]);
      if (i === 1 && step === 1) await expect(page.locator('#toast')).toHaveText('该座位已售');
      if (i === 2 && step === 2) {
        await expect(page.locator('.log li')).toHaveText(['D5、D6、A1', 'D5、D6']);
        await page.getByLabel('关闭').click();
      }
      if (i === 3 && step === 4) await expect(page.getByLabel('重做')).toBeDisabled();
      if (i === 4 && step === 1) await expect(page.locator('#toast')).toHaveText('该座位已锁定');
      if (i === 5 && step === 3) {
        await expect(page.locator('#phase')).toHaveText('模拟出票成功');
        await expect(page.locator('#plan')).toBeDisabled();
        await expect(page.locator('[data-event="RELEASE"]')).toHaveCount(0);
      }
      if (i === 6 || i === 7) await checkPreflight(page, step, i === 7);
      const next = step === steps.length - 1 ? '结束跟练' : '下一步';
      await page.getByRole('button', { name: next, exact: true }).click();
    }
    await expect(page.locator('.tasks')).toBeVisible();
  });
});

test('等待接口时禁止重复提交，重置后旧响应不改变新订单', async ({ page }) => {
  // 冻结时间让请求保持等待，重置后给新单换成会员票。再推进时钟，验证旧响应无法改写新单金额和报告。
  await page.clock.install({ time: new Date('2026-01-01T10:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T10:05:00Z'));
  await page.locator('#async-lock').click();
  await expect(page.locator('#async-lock')).toBeDisabled();
  await expect(page.locator('[data-event="LOCK"]')).toBeDisabled();
  await expect(page.locator('[data-status="请求中"]')).toHaveCount(complete ? 1 : 3);
  await page.locator('#reset').click();
  await page.locator('#plan').selectOption('member');
  await page.clock.runFor(2500);
  await expect(page.locator('.check-report')).toBeEmpty();
  await expect(page.locator('#total')).toHaveText('¥76.80');
  await expect(page.locator('#async-lock')).toBeEnabled();
  await page.locator('#clear').click();
  await expect(page.locator('#async-lock')).toBeDisabled();
});

test('手机离线版可独立使用，无需请求其他资源', async ({ page }) => {
  const html = await readFile('dist/index.html', 'utf8');
  await page.setViewportSize({ width: 375, height: 810 });
  await page.goto('about:blank');
  const requests = [];
  await page.route('**/*', route => {
    requests.push(route.request().url());
    return route.abort();
  });
  await page.setContent(html);
  await expect(page.locator('#progress')).toHaveText(progress);
  await page.locator('#simulate').click();
  await page.locator('#async-lock').click();
  await expect(page.locator('.check-report strong')).toHaveText('请先登录');
  await expect(page.locator('.check-report small')).toHaveText(complete ? '已发 1 个请求' : '已发 3 个请求');
  await page.locator('#simulate').click();
  await page.getByText('锁定座位').click();
  await page.getByText('确认出票').click();
  await expect(page.locator('#phase')).toHaveText('模拟出票成功');
  await page.getByText('重新选座').click();
  await expect(page.locator('#chips button')).toHaveText(['D5', 'D6']);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375);
  expect(requests).toEqual([]);
});
