import { useEffect, useState } from 'react';
import { Activity, Atom, BookOpen, ChevronRight, CodeXml, RotateCcw } from 'lucide-react';
import Cinema from './Cinema';
import Dialog from './Dialog';
import Exercises from './Exercises';
import { useBooking } from './useBooking';

function Help() {
  return (
    <>
      <p><strong>1　选一关，点「开始跟练」</strong><br />
        每关从自营票源、标准票、D5 和 D6 开始，合计 ¥96。跟练和重置场景都会清空当前订单的操作记录。</p>
      <p><strong>2　操作橙框里的控件</strong><br />
        比较「起步版」和「完成后」的表现，做完一步再点「下一步」。翻步骤只切换说明，想重置订单可点「从头开始」。</p>
      <p><strong>3　查看代码，验证行为</strong><br />
        两版共用 <code>practice/</code> 中的代码。保存后点「验证本关」，或在 React 目录运行 <code>npm test</code>。
        第 7 关请观察锁座预检中的「通过」「拦截」和「未执行」。
        第 8 关用「异步锁座」，观察模拟接口的请求数和发出顺序。
        已完成关数由实际验收结果决定，跟练不会改变它。</p>
      <p>所有票源、选座和出票都在本地模拟，不会产生真实订单。</p>
    </>
  );
}

function Records({ records }) {
  if (!records.length) return <p>还没有变更。试着选中 A1，再取消它。</p>;
  return (
    <>
      <p>每条记录显示一次变更后的全部已选座位。撤销和重做也会留下记录。</p>
      <ol className="log">
        {records.map((ids, i) => <li key={i}>{ids.join('、') || '已清空'}</li>)}
      </ol>
    </>
  );
}

export default function App() {
  // 提示、弹窗和跟练步骤属于页面状态。订单的创建、订阅和操作统一放在 useBooking。
  const [notice, setNotice] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [guide, setGuide] = useState(null);
  const order = useBooking(text => setNotice(text ? { text } : null));
  // 将当前步骤映射到真实控件，Cinema 用 data-spot 标出对应的按钮或座位。
  const target = guide?.lesson.targets[guide.index];

  useEffect(() => {
    if (!notice) return;
    // 连续点击时先清除上一次的计时器，避免旧提示的回调提前隐藏新提示。
    const timer = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  function changeGuide(next, restart = false) {
    // 开始和重新跟练才重置订单。前后翻页保留操作结果，用户可以对照说明检查界面。
    if (restart) order.reset('local', '');
    setGuide(next);
  }

  function reset() {
    order.reset();
    if (guide) setGuide({ ...guide, index: 0 });
  }

  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <div className="brand">
            <div className="brand-icon"><CodeXml /></div>
            Pattern Lab
            <div className="edition"><Atom />React</div>
            <span>设计模式练习场</span>
          </div>
          <nav aria-label="工具">
            <button id="reset" onClick={reset}><RotateCcw />重置场景</button>
            <button id="help" onClick={() => setDialog('help')}><BookOpen />练习指南</button>
          </nav>
        </div>
      </header>
      <main className={guide ? 'wrap guiding' : 'wrap'}>
        <Cinema order={order} target={target} />
        <aside>
          <Exercises guide={guide} onGuide={changeGuide} checking={order.checking} />
          <button className="card activity" data-spot={target === 'activity'} onClick={() => setDialog('records')}>
            <Activity /><span>选座记录</span><small id="counter">变更 {order.count} 次</small>
            <ChevronRight />
          </button>
        </aside>
      </main>
      {dialog === 'help' && <Dialog title="练习指南" onClose={() => setDialog(null)}><Help /></Dialog>}
      {dialog === 'records' && (
        <Dialog title={`选座记录 · 变更 ${order.count} 次`} onClose={() => setDialog(null)}>
          <Records records={order.records} />
        </Dialog>
      )}
      {notice && <div id="toast" role="status">{notice.text}</div>}
    </>
  );
}
