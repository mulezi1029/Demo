import { useEffect, useRef, useState } from 'react';
import { createUpload } from '../../../from-scratch/lessons/06-fsm/upload-machine.ts';
import createAsyncChain from '../../../practice/08-async-chain.js';
import { transfer } from './transfer.mjs';

const labels = {
  idle: '等待上传', uploading: '上传中', paused: '已暂停', cancelled: '已取消',
  completed: '上传完成', failed: '上传失败', blocked: '无法重试',
};

export default function FileUpload({
  endpoint = '/uploads', maxBytes = 20 * 1024 ** 2, checks = [], transport = transfer, onComplete,
}) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const validation = useRef(null);
  useEffect(() => () => validation.current?.abort(), []);

  async function select(event) {
    const candidate = event.target.files[0];
    event.target.value = '';
    if (!candidate) return;
    validation.current?.abort();
    const controller = validation.current = new AbortController();
    setChecking(true);
    setFile(null);
    setError('');
    const check = createAsyncChain([
      f => f.size ? null : '文件为空',
      f => f.size <= maxBytes ? null : '文件超过大小限制',
      ...checks.map(rule => f => {
        controller.signal.throwIfAborted();
        return rule(f, controller.signal);
      }),
    ]);
    try {
      const message = await check(candidate);
      if (controller.signal.aborted) return;
      if (message !== null) setError(message);
      else setFile({ raw: candidate, id: crypto.randomUUID() });
    } catch {
      if (!controller.signal.aborted) setError('校验失败，请重新选择');
    } finally {
      if (!controller.signal.aborted) setChecking(false);
    }
  }

  return <section className="card uploader" aria-label="文件上传">
    <h2>文件上传</h2>
    <label>选择单个文件 · 最大 {maxBytes / 1024 ** 2} MiB
      <input type="file" onChange={select} />
    </label>
    {checking && <span role="status">校验中…</span>}
    {error && <span role="alert">{error}</span>}
    {file && <Task key={file.id} file={file.raw} uploadId={file.id}
      endpoint={endpoint} transport={transport} onComplete={onComplete} />}
  </section>;
}

// 一次选择对应一个状态机。换文件或离开页面时中止旧任务。
function Task({ file, uploadId, endpoint, transport, onComplete }) {
  const active = useRef(null);
  const complete = useRef(onComplete);
  useEffect(() => { complete.current = onComplete; }, [onComplete]);
  const [machine] = useState(() => createUpload({
    abort: () => active.current?.abort(),
    notify: () => {}, // blocked 直接由视图展示
    async start(id) {
      const controller = active.current = new AbortController();
      const { signal } = controller;
      try {
        await transport({ file, uploadId, endpoint, signal,
          progress: percent => !signal.aborted && send({ type: 'PROGRESS', id, percent }),
        });
      } catch (cause) {
        if (!signal.aborted) send({ type: 'FAIL', id, error: cause?.permanent ? 'denied' : 'network' });
        return;
      }
      if (signal.aborted) return;
      send({ type: 'COMPLETE', id });
      complete.current?.({ file, uploadId });
    },
  }));
  const [view, setView] = useState(machine.read);
  useEffect(() => () => active.current?.abort(), []);

  function send(event) {
    machine.dispatch(event);
    setView(machine.read());
  }
  const retry = machine.preview({ type: 'RETRY', id: 'preview' });
  const denied = view.error === 'denied';
  return <>
    <strong>{file.name}</strong>
    <progress aria-label="上传进度" value={view.percent} max="100" />
    <span role="status">{labels[view.state]} · {view.percent}%</span>
    {view.error && <span role="alert">{denied ? '服务端拒绝上传' :
      retry?.state === 'uploading' ? '传输异常，可重试' : '重试次数已用完'}</span>}
    <div>
      {Object.entries({ START: '开始上传', PAUSE: '暂停', RESUME: '继续上传',
        RETRY: '重试', CANCEL: '取消' }).map(([type, label]) =>
        machine.can({ type, id: 'preview' }) && (type !== 'RETRY' || retry.state === 'uploading') &&
        <button type="button" key={type} onClick={() => send({ type, id: crypto.randomUUID() })}>{label}</button>)}
    </div>
  </>;
}
