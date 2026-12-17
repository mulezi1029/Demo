import { useEffect, useState } from 'react';
import patterns from '../../src/patterns';
import { createTheater } from '../../src/theater';

const reasons = {
  full: '每次最多选择 4 个座位',
  sold: '该座位已售',
  locked: '该座位已锁定',
  disabled: '当前座位不可操作',
};

// model 是 createTheater 返回的订单实例。调用 model.click 后，闭包里的选座已改变，model 仍是同一个对象。
// snapshot 读取此刻的属性，为每个座位补上 picked 和 label，再返回新对象供 setOrder 触发渲染。
function snapshot(model, source) {
  const { selected, phase, plan, total, canUndo, canRedo } = model;
  const seats = model.seats.map(seat => ({
    ...seat, picked: selected.includes(seat.id), label: model.label(seat.id),
  }));
  const { lockChecks, lockReport, checking } = model;
  return { model, source, seats, selected, phase, plan, total, canUndo, canRedo, lockChecks, lockReport, checking };
}

// 首次进入、重置和换票源需要新的 model。只刷新金额或座位时，沿用原 model 取快照即可。
function newOrder(source) {
  return snapshot(createTheater(patterns, source), source);
}

/**
 * useBooking 把订单模型接到 React。App 将返回值命名为 order，传给 Cinema 展示和操作。
 * 例如点 A1 时，SeatMap 调用 order.click('A1')，run 执行 model.click('A1')，再取新快照。
 * 下一次渲染时，组件从 order.seats 看选中状态，从 order.total 读新总价。
 *
 * @param {(text?: string) => void} notify 由 App 负责显示提示，不传文字时清除提示
 * @returns 当前订单的显示数据、选座记录和操作函数。底层 model 留在 Hook 内部
 */
export function useBooking(notify) {
  const [order, setOrder] = useState(() => newOrder('local'));
  const [count, setCount] = useState(0);
  const [records, setRecords] = useState([]);
  const { model, source, ...view } = order;

  // 两个订阅分别统计变更次数和保存座号列表。换票种只影响快照，记录数保持不变。
  // 依赖项用 model，同一张订单更新快照时沿用原订阅。换单或卸载时分别退订。
  useEffect(() => {
    const stopCount = model.subscribe(() => setCount(n => n + 1));
    const stopRecords = model.subscribe(ids => setRecords(previous => [...previous, ids]));
    return () => {
      stopCount();
      stopRecords();
    };
  }, [model]);

  // 先尝试创建新单，成功后再清空计数和记录。票源转换抛错时保留原订单和操作记录。
  function reset(nextSource = 'local', message = '已恢复初始场景') {
    try {
      setOrder(newOrder(nextSource));
      setCount(0);
      setRecords([]);
      notify(message);
    } catch (error) {
      notify('第 2 关 · ' + error.message);
    }
  }

  // 命令先更新选座并通知订阅者，随后才进入撤销栈。等 action 返回再读取 canUndo，才能看到完整结果。
  // 换票种和锁座也经过 run，即使没有选座通知，组件也会收到新快照。
  function run(action) {
    try {
      const message = action();
      setOrder(snapshot(model, source));
      notify(message);
    } catch (error) {
      notify(error.message);
    }
  }

  // 异步预检会多次调用进度回调。每次都取快照，面板就能依次显示请求发出、返回和最终结果。
  function lockAsync() {
    notify();
    return model.lockAsync(() => {
      const next = snapshot(model, source);
      // 闭包里的 model 属于发起请求时的订单。只在它仍是当前订单时更新，防止旧响应覆盖重置后的界面。
      setOrder(current => current.model === model ? next : current);
    });
  }

  // 组件拿到的是本次渲染的数据和可直接绑定到控件的函数。选择票源会换单，选择票种只更新本单。
  return {
    ...view, source, count, records, reset, lockAsync,
    chooseSource: next => reset(next, '已切换票源，重新开始选座'),
    choosePlan: plan => run(() => model.setPlan(plan)),
    click: id => run(() => reasons[model.click(id)]),
    undo: () => run(() => model.undo()),
    redo: () => run(() => model.redo()),
    clear: () => run(() => model.clear()),
    setFault: (id, active) => run(() => model.setFault(id, active)),
    send: event => run(() => {
      const previous = model.phase;
      const next = model.send(event);
      // 阶段没变可能是预检拦截。已有拦截原因时由面板展示，避免再提示状态机缺少迁移。
      if (next === previous && !model.lockReport?.reason) return '第 6 关 · 请补齐此状态迁移';
      if (event === 'TIMEOUT') return '已模拟超时，原座位已保留';
    }),
  };
}
