import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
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
