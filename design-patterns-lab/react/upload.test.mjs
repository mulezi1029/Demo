import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFile, rm } from 'node:fs/promises';
import { serveLab } from './upload-server.mjs';
import { transfer } from './src/upload/transfer.mjs';

test('中止后按已写入字节续传，服务端文件与原文件一致', async t => {
  const server = serveLab(0);
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const uploadId = randomUUID();
  const path = '.uploads/' + uploadId;
  t.after(() => rm(path, { force: true }));
  const bytes = randomBytes(600000);
  const options = { endpoint: origin + '/uploads', uploadId, file: new Blob([bytes]) };
  const controller = new AbortController();
  const original = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (url, init) =>
    original(url, { ...init, headers: { ...init.headers, origin } }));
  await assert.rejects(transfer({ ...options, signal: controller.signal,
    progress: () => controller.abort() }), { name: 'AbortError' });
  assert.equal((await readFile(path)).length, 524288);
  const progress = [];
  await transfer({ ...options, progress: p => progress.push(p) });
  assert.deepEqual(progress, [100]);
  assert.ok((await readFile(path)).equals(bytes));
});
