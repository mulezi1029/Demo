// 同一文件沿用 uploadId，每次恢复则由 FSM 生成新的请求 id。
export async function transfer({ endpoint, uploadId, file, signal, progress }) {
  const url = endpoint + '/' + uploadId;
  async function request(options) {
    const response = await fetch(url, { ...options, signal, cache: 'no-store' });
    if (!response.ok) {
      const permanent = response.status < 500 && ![408, 409, 429].includes(response.status);
      throw Object.assign(new Error('HTTP ' + response.status), { permanent });
    }
    const value = response.headers.get('Upload-Offset');
    if (!value || !/^\d+$/.test(value) || Number(value) > file.size) {
      throw new Error('无效的服务端偏移量');
    }
    return Number(value);
  }
  let offset = await request({ method: 'HEAD' });
  while (offset < file.size) {
    const end = Math.min(offset + 512 * 1024, file.size);
    offset = await request({
      method: 'PUT',
      headers: { 'Upload-Offset': String(offset), 'Upload-Length': String(file.size) },
      body: file.slice(offset, end),
    });
    if (offset !== end) throw new Error('分片未确认');
    progress(Math.floor(offset * 100 / file.size));
  }
}
