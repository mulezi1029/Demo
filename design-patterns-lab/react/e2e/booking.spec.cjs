const { test, expect } = require('@playwright/test');
const { readFile } = require('node:fs/promises');
const chapters = require('../../guide/chapters');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#progress')).toHaveText('6 / 6 已完成');
  await expect(page.locator('#seats button')).toHaveCount(60);
});

test('验证本关、提示、全部验收与练习指南不影响订单', async ({ page }) => {
  await page.locator('#plan').selectOption('member');
  await page.getByText('提示', { exact: true }).click();
  await expect(page.locator('.tip')).toBeVisible();
  await page.getByText('验证本关').click();
  await expect(page.locator('.body .case.ok')).toHaveCount(3);
  await page.getByText('运行全部').click();
  await expect(page.locator('dialog .case.ok')).toHaveCount(18);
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

// 只操作跟练标记的控件。用各步的业务结果检查标记、顺序和交互。
const expectedTotals = [
  ['84', '132', '168'],
  ['85', '85'],
  ['144', '96', '96'],
  ['0', '96', '0', '96', '144'],
  ['96', '96', '96', '48'],
  ['96', '96', '96', '96', '96'],
];

chapters.forEach(({ name, steps }, i) => {
  test(`跟练 · ${name}`, async ({ page }) => {
    if (i !== 0) await page.locator('summary').filter({ hasText: name }).click();
    await page.getByText('开始跟练').click();
    for (const [step, instruction] of steps.entries()) {
      await expect(page.locator('.instruction')).toHaveText(instruction.action);
      const spot = page.locator('[data-spot="true"]');
      await expect(spot).toBeVisible();
      if (step === 0 && i < 2) {
        await spot.locator('select').selectOption(i === 0 ? 'pair' : 'partner');
      } else {
        // 已售或已锁定的座位仍可点击查看原因。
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
      const next = step === steps.length - 1 ? '结束跟练' : '下一步';
      await page.getByRole('button', { name: next, exact: true }).click();
    }
    await expect(page.locator('.tasks')).toBeVisible();
  });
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
  await expect(page.locator('#progress')).toHaveText('6 / 6 已完成');
  await page.getByText('锁定座位').click();
  await page.getByText('确认出票').click();
  await expect(page.locator('#phase')).toHaveText('模拟出票成功');
  await page.getByText('重新选座').click();
  await expect(page.locator('#chips button')).toHaveText(['D5', 'D6']);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375);
  expect(requests).toEqual([]);
});
