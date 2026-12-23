import { createServer, request } from 'node:http';
import { mkdir, stat, appendFile } from 'node:fs/promises';

const busy = new Set();
async function size(path) {
  try { return (await stat(path)).size; }
  catch (error) { if (error.code === 'ENOENT') return 0; throw error; }
}

// 开发环境只允许本机同源写入，文件名由 UUID 决定，不使用用户路径。
async function upload(req, res, id) {
  const end = code => { res.writeHead(code); res.end(); };
  const path = '.uploads/' + id;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'HEAD') {
    res.setHeader('Upload-Offset', await size(path));
    return end(200);
  }
  if (req.method !== 'PUT') return end(405);
  const offset = Number(req.headers['upload-offset']);
  const total = Number(req.headers['upload-length']);
  if (!Number.isSafeInteger(total) || total < 1 || total > 20 * 1024 ** 2) return end(413);
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 512 * 1024) return end(413);
    chunks.push(chunk);
  }
  if (!bytes || offset + bytes > total) return end(400);
  if (busy.has(id)) return end(409);
  busy.add(id);
  try {
    await mkdir('.uploads', { recursive: true });
    if (await size(path) !== offset) return end(409);
    await appendFile(path, Buffer.concat(chunks));
    res.setHeader('Upload-Offset', offset + bytes);
    end(204);
  } finally { busy.delete(id); }
}

export function serveLab(port, upstream) {
  return createServer((req, res) => {
    if (req.url.startsWith('/uploads/')) {
      const match = /^\/uploads\/([a-f0-9-]{36})$/.exec(req.url);
      if (!match || req.headers.host !== '127.0.0.1:' + req.socket.localPort ||
          (req.method === 'PUT' && req.headers.origin !== 'http://127.0.0.1:' + req.socket.localPort)) {
        res.writeHead(403).end();
        return;
      }
      upload(req, res, match[1]).catch(() => res.writeHead(500).end());
      return;
    }
    const proxy = request({ hostname: '127.0.0.1', port: upstream, path: req.url,
      method: req.method, headers: { ...req.headers, host: '127.0.0.1:' + upstream } }, response => {
      res.writeHead(response.statusCode, response.headers);
      response.pipe(res);
    });
    proxy.on('error', () => res.writeHead(502).end());
    res.on('close', () => proxy.destroy());
    req.pipe(proxy);
  }).listen(port, '127.0.0.1');
}
