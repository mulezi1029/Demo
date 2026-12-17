import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// 先加载两版共用的选座样式，再由 React 版补充跟练和图标样式。
import '../../style.css';
import './react.css';

// 开发模式下 StrictMode 会额外执行一次 Effect 的设置和清理，可用来发现遗漏的退订。
createRoot(document.getElementById('root')).render(
  <StrictMode><App /></StrictMode>,
);
