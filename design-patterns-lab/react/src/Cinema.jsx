import { Fragment, useEffect, useRef } from 'react';
import {
  ArrowRight, Check, ChevronDown, CircleCheck, Database, Film, LockKeyhole,
  Redo2, Ticket, Undo2, X,
} from 'lucide-react';

const money = cents => '¥' + (cents / 100).toFixed(2).replace(/\.00$/, '');

// 切换票源会新建订单。撤销与重做按钮读取订单的 canUndo、canRedo，包含历史和编辑权限两项判断。
function Toolbar({ order, target }) {
  return (
    <div className="toolbar">
      <div className="source">
        <label className="select" data-spot={target === 'source'}>
          <i><Database size={16} /></i>
          <select id="source" aria-label="票源" value={order.source}
            disabled={order.phase !== 'selecting'} onChange={e => order.chooseSource(e.target.value)}>
            <option value="local">自营票源</option>
            <option value="partner">合作票源</option>
          </select>
          <i><ChevronDown /></i>
        </label>
        <span id="price">{money(order.seats[0].price)} / 座</span>
      </div>
      <div className="history">
        <button aria-label="撤销" title="撤销" disabled={!order.canUndo} onClick={order.undo}
          data-spot={target === 'undo'}><Undo2 /><span>撤销</span></button>
        <button aria-label="重做" title="重做" disabled={!order.canRedo} onClick={order.redo}
          data-spot={target === 'redo'}><Redo2 /><span>重做</span></button>
      </div>
    </div>
  );
}

// 第 5 关的 label 用作座位提示。点击时只传座号，具体行为由当前座位状态决定。
function SeatMap({ order, target }) {
  const editable = order.phase === 'selecting';
  return (
    <div className="hall">
      <div className="screen">
        <svg viewBox="0 0 420 42" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="wash" x2="0" y2="1">
              <stop stopColor="#cbc6ff" /><stop offset="1" stopColor="#fafaff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M4 15Q210 -10 416 15L388 42H32Z" fill="url(#wash)" />
          <path d="M4 15Q210 -10 416 15" stroke="#a59cf8" fill="none" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <span>银幕中央</span>
      </div>
      <div id="seats" role="group" aria-label="选择座位，每次最多四座">
        {order.seats.map(({ id, label, picked, sold, price }) => {
          // 每排两端各有一个排号。第 4、8 座前插入过道，与共用样式里 #seats 的列对应。
          const row = id[0];
          const number = Number(id.slice(1));
          const title = `${id} · ${label} · ${money(price)}`;
          return (
            <Fragment key={id}>
              {number === 1 && <span className="row">{row}</span>}
              {(number === 4 || number === 8) && <span aria-hidden="true" />}
              <button className={`chair ${picked ? 'picked' : sold ? 'sold' : ''}`}
                data-id={id} data-spot={target === id} title={title} aria-label={title}
                aria-pressed={picked} aria-disabled={!editable || sold} onClick={() => order.click(id)}>
                {picked ? (editable ? <Check /> : <LockKeyhole />) : sold ? <X /> : number}
              </button>
              {number === 10 && <span className="row">{row}</span>}
            </Fragment>
          );
        })}
      </div>
      <div className="legend">
        <span><i className="chair" />可选</span>
        <span><i className="chair picked" />{editable ? '已选' : '已锁定'}</span>
        <span><i className="chair sold" />已售</span>
      </div>
    </div>
  );
}

// 第 1 关提供票价，第 6 关决定可用的订单操作。确认出票后通过 reset 开启一张新订单。
function Checkout({ order, target }) {
  const { selected, phase } = order;
  const editable = phase === 'selecting';
  const locked = phase === 'locked';
  return (
    <div className="order">
      <div className="selection">
        <span id="count">已选 <strong>{selected.length}</strong> / 4</span>
        <div id="chips">
          {selected.map(id => (
            <button key={id} disabled={!editable} aria-label={editable ? '取消 ' + id : id}
              onClick={() => order.click(id)}>{id}{editable && <X size={13} />}</button>
          ))}
        </div>
        <button id="clear" disabled={!editable || !selected.length} onClick={order.clear}
          data-spot={target === 'clear'}>清空</button>
      </div>
      <div className="checkout">
        <label className="select" data-spot={target === 'plan'}>
          <select id="plan" aria-label="票种" value={order.plan}
            disabled={!editable} onChange={e => order.choosePlan(e.target.value)}>
            <option value="standard">标准票</option>
            <option value="member">会员票</option>
            <option value="pair">双人票</option>
          </select>
          <i><ChevronDown /></i>
        </label>
        <div className="total" aria-live="polite">合计 <strong id="total">{money(order.total)}</strong></div>
        {editable && (
          <button className="primary" data-event="LOCK" data-spot={target === 'LOCK'}
            disabled={!selected.length} onClick={() => order.send('LOCK')}>锁定座位 <ArrowRight /></button>
        )}
        {locked && (
          <button className="primary" data-event="CONFIRM" data-spot={target === 'CONFIRM'}
            onClick={() => order.send('CONFIRM')}><Ticket />确认出票</button>
        )}
        {phase === 'confirmed' && (
          <button id="again" className="primary" data-spot={target === 'again'}
            onClick={() => order.reset(order.source, '已创建新订单')}>重新选座</button>
        )}
      </div>
      {!editable && (
        <div id="lock-info">
          <span id="phase" role="status">
            {locked ? <><LockKeyhole />座位已锁定</> : <><CircleCheck />模拟出票成功</>}
          </span>
          {locked && <>
            <button data-event="TIMEOUT" data-spot={target === 'TIMEOUT'}
              onClick={() => order.send('TIMEOUT')}>模拟超时</button>
            <button data-event="RELEASE" data-spot={target === 'RELEASE'}
              onClick={() => order.send('RELEASE')}>解锁</button>
          </>}
        </div>
      )}
    </div>
  );
}

// lockChecks 是可勾选的模拟条件，lockReport 是实际执行记录。
// 第 7 关由上方「锁定座位」触发，第 8 关单独调用 lockAsync，还会显示已发请求数。
function Preflight({ order, target }) {
  const { lockChecks, lockReport, setFault } = order;
  const all = lockChecks.every(item => item.active);
  const report = useRef(null);
  useEffect(() => {
    if (lockReport) report.current.scrollIntoView({ block: 'nearest' });
  }, [lockReport]);
  return (
    <section className="preflight" aria-label="锁座预检">
      {order.phase === 'selecting' && (
        <div className="fault-controls">
          <strong>锁座预检</strong>
          <div className="fault-list">
            {lockChecks.map(({ id, fault, active }) => (
              <label key={id} data-spot={target === id}>
                <input type="checkbox" value={id} checked={active}
                  onChange={event => setFault(id, event.target.checked)} />
                {fault}
              </label>
            ))}
          </div>
          <div className="fault-actions">
            <button id="simulate" data-spot={target === 'simulate'} onClick={() => setFault('all', !all)}>
              {all ? '清除全部异常' : '模拟全部异常'}
            </button>
            <button id="async-lock" data-spot={target === 'async-lock'}
              disabled={!order.selected.length} onClick={order.lockAsync}>
              {order.checking ? '检查中…' : '异步锁座'}
            </button>
          </div>
        </div>
      )}
      <div className={lockReport?.reason ? 'check-report rejected' : 'check-report'} role="status" ref={report}>
        {lockReport && <>
          <strong>{lockReport.pending ? '正在预检' : lockReport.reason ?? '预检通过'}</strong>
          {lockReport.sent !== undefined && <small>已发 {lockReport.sent} 个请求</small>}
          {lockReport.trace.map(({ label, status }) => (
            <span key={label} data-status={status}>{label} · {status}</span>
          ))}
        </>}
      </div>
    </section>
  );
}

export default function Cinema({ order, target }) {
  // 等待接口时统一禁用表单内的输入和按钮，页头的「重置场景」仍可用。
  return (
    <fieldset className="card theater" aria-label="模拟影院选座" disabled={order.checking}>
      <div className="poster">
        <div><Film />星河影院 <span>/</span> 1 号厅</div>
        <h1>星海漫游</h1>
        <div>周六 19:30 <b>·</b> 2D 原版 <b>·</b> 120 分钟</div>
      </div>
      <Toolbar order={order} target={target} />
      <SeatMap order={order} target={target} />
      <Checkout order={order} target={target} />
      <Preflight order={order} target={target} />
    </fieldset>
  );
}
