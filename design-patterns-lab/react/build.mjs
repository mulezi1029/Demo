import { build, context } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

// esbuild 同时支持 JSX 和原练习的 CommonJS 导出，两版共用同一套业务代码。
const options = {
  entryPoints: ['src/main.jsx'],
  outfile: 'public/app.js',
  bundle: true,
  jsx: 'automatic',
  loader: { '.svg': 'dataurl' },
  charset: 'utf8',
};
if (process.argv.includes('--dev')) {
  // 开发服务器在内存中提供构建结果。修改共享练习文件后，浏览器会收到 change 事件并刷新。
  const dev = await context({
    ...options,
    write: false,
    sourcemap: true,
    footer: { js: "new EventSource('/esbuild').addEventListener('change', () => location.reload());" },
  });
  await dev.watch();
  const host = process.env.HOST || '127.0.0.1';
  const { port } = await dev.serve({ servedir: 'public', host, port: Number(process.env.PORT || 5173) });
  console.log(`Pattern Lab → http://${host}:${port}/`);
} else {
  // 将 CSS、海报、React 和练习都放在同一个 HTML 中，方便离线打开。
  const html = await readFile('public/index.html', 'utf8');
  const { outputFiles } = await build({ ...options, minify: true, write: false, legalComments: 'inline' });
  const asset = ext => outputFiles.find(file => file.path.endsWith(ext)).text;
  // 用回调返回待插入的源码，避免 replace 把打包内容中的 $& 等字符当作替换指令。
  const page = html
    .replace('<link rel="stylesheet" href="./app.css" />', () => `<style>${asset('.css')}</style>`)
    .replace('<script src="./app.js"></script>', () => `<script>${asset('.js')}</script>`);
  await mkdir('dist', { recursive: true });
  await writeFile('dist/index.html', page);
  console.log('已生成 dist/index.html');
}
