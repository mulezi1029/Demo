import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    // 挂载后调用原生模态框 API，清理时关闭同一个元素，配合 React 的卸载和重新挂载。
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="dialog-title" onCancel={onClose}
      onClick={event => { if (event.target === ref.current) onClose(); }}>
      <div className="dialog-bar">
        <h2 id="dialog-title">{title}</h2>
        <button id="close" aria-label="关闭" onClick={onClose}><X /></button>
      </div>
      <div id="content">{children}</div>
    </dialog>
  );
}
