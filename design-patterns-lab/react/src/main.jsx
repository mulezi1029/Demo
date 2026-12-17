import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// 基础样式由两个版本共用。后加载的 react.css 负责 React 图标、跟练高亮和窄屏布局。
import '../../style.css';
import './react.css';

// 开发时 StrictMode 会额外执行一次 Effect 的设置和清理。若 useBooking 漏掉退订，一次选座可能被重复计数。
createRoot(document.getElementById('root')).render(
  <StrictMode><App /></StrictMode>,
);
