import { build, context } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

// 以 main.jsx 为入口，esbuild 把 React 组件和练习目录中的 CommonJS 模块打包到同一个页面。
const options = {
  entryPoints: ['src/main.jsx'],
  outfile: 'public/app.js',
  bundle: true,
  jsx: 'automatic',
  loader: { '.svg': 'dataurl' },
  charset: 'utf8',
};
if (process.argv.includes('--dev')) {
  // 开发模式将输出留在内存里。共享练习文件变化时，esbuild 通知页面重新加载，订单也随之重新创建。
  const dev = await context({
    ...options,
    write: false,
    sourcemap: true,
    footer: { js: "new EventSource('/esbuild').addEventListener('change', () => location.reload());" },
  });
  await dev.watch();
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 5173);
  if (host === '127.0.0.1') {
    const { serveLab } = await import('./upload-server.mjs');
    const upstream = await dev.serve({ servedir: 'public', host, port: 0 });
    serveLab(port, upstream.port);
  } else {
    await dev.serve({ servedir: 'public', host, port });
  }
  console.log(`Pattern Lab → http://${host}:${port}/`);
} else {
  // 离线模式先在内存中生成脚本和样式，再嵌入 HTML。海报已转成数据地址，单个文件就能独立打开。
  const html = await readFile('public/index.html', 'utf8');
  const { outputFiles } = await build({ ...options, minify: true, write: false, legalComments: 'inline' });
  const asset = ext => outputFiles.find(file => file.path.endsWith(ext)).text;
  // 替换函数返回的内容会原样插入。若直接传入字符串，其中的 $& 会被 replace 展开成匹配到的标签。
  const page = html
    .replace('<link rel="stylesheet" href="./app.css" />', () => `<style>${asset('.css')}</style>`)
    .replace('<script src="./app.js"></script>', () => `<script>${asset('.js')}</script>`);
  await mkdir('dist', { recursive: true });
  await writeFile('dist/index.html', page);
  console.log('已生成 dist/index.html');
}
