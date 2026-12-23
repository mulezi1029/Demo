const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');

test('空文件拦截，暂停后按服务端偏移续传，文件字节一致', async ({ page }) => {
  await page.goto('/');
  const input = page.locator('.uploader input');
  const file = { name: 'test.bin', mimeType: 'application/octet-stream', buffer: Buffer.alloc(0) };
  await input.setInputFiles(file);
  await expect(page.getByText('文件为空')).toBeVisible();
  file.buffer = require('node:crypto').randomBytes(600000);
  await input.setInputFiles(file);
  let path;
  let held = false;
  await page.route('**/uploads/*', async route => {
    const req = route.request();
    path = '.' + new URL(req.url()).pathname;
    if (!held && req.method() === 'PUT' && req.headers()['upload-offset'] === '524288') {
      held = true;
      return route.abort();
    }
    return route.continue();
  });
  try {
    const click = name => page.getByRole('button', { name, exact: true }).click();
    await click('开始上传');
    await expect(page.getByText('上传失败 · 87%')).toBeVisible();
    await page.route('**/uploads/*', async route => {
      await new Promise(resolve => setTimeout(resolve, 300));
      await route.continue();
    }, { times: 1 });
    await click('重试');
    await click('暂停');
    await expect(page.getByText('已暂停 · 87%')).toBeVisible();
    await click('继续上传');
    await expect(page.getByText('上传完成 · 100%')).toBeVisible();
    expect((await fs.readFile(path)).equals(file.buffer)).toBe(true);
  } finally {
    if (path && /^\.\/uploads\/[a-f0-9-]{36}$/.test(path)) await fs.rm(path, { force: true });
  }
});
