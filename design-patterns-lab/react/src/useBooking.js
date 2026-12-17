import { useEffect, useState } from 'react';
import patterns from '../../src/patterns';
import { createTheater } from '../../src/theater';

const reasons = {
  full: '每次最多选择 4 个座位',
  sold: '该座位已售',
  locked: '该座位已锁定',
  disabled: '当前座位不可操作',
};

// createTheater 把订单保存在闭包中，调用方法后 model 引用不变。
// 读出本次渲染需要的数据并返回新对象，让 React 能感知票价、历史和座位状态的变化。
function snapshot(model, source) {
  const { selected, phase, plan, total, canUndo, canRedo } = model;
  const seats = model.seats.map(seat => ({
    ...seat, picked: selected.includes(seat.id), label: model.label(seat.id),
  }));
  const { lockChecks, lockReport, checking } = model;
  return { model, source, seats, selected, phase, plan, total, canUndo, canRedo, lockChecks, lockReport, checking };
}

function newOrder(source) {
  return snapshot(createTheater(patterns, source), source);
}

/**
 * 将共享订单接入 React。组件读取快照，操作时调用这里返回的方法。
 * @param {(text?: string) => void} notify 向 App 显示操作提示，省略文本时清除提示
 */
export function useBooking(notify) {
  const [order, setOrder] = useState(() => newOrder('local'));
  const [count, setCount] = useState(0);
  const [records, setRecords] = useState([]);
  const { model, source, ...view } = order;

  // 第 3 关。只有已选座号发生变化才计数和记日志，票价和预检进度由快照更新。
  // 依赖 model 可以让同一订单的多次渲染共用订阅，换单或卸载时分别取消。
  useEffect(() => {
    const stopCount = model.subscribe(() => setCount(n => n + 1));
    const stopRecords = model.subscribe(ids => setRecords(previous => [...previous, ids]));
    return () => {
      stopCount();
      stopRecords();
    };
  }, [model]);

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

  // 同步操作全部结束后再读快照。执行命令时先发选座通知，随后才更新撤销栈。
  // 如果在通知回调里读取 canUndo，就可能看不到刚执行的命令。
  function run(action) {
    try {
      const message = action();
      setOrder(snapshot(model, source));
      notify(message);
    } catch (error) {
      notify(error.message);
    }
  }

  // 每个接口发出和返回时都会发布进度，组件可以在整条链结束前显示「请求中」。
  function lockAsync() {
    notify();
    return model.lockAsync(() => {
      const next = snapshot(model, source);
      // 用状态更新函数读取最新订单。等待期间如果重置了场景，就丢弃旧订单的快照。
      setOrder(current => current.model === model ? next : current);
    });
  }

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
      // 预检失败时阶段也保持不变，此时由预检面板展示拦截原因。
      if (next === previous && !model.lockReport?.reason) return '第 6 关 · 请补齐此状态迁移';
      if (event === 'TIMEOUT') return '已模拟超时，原座位已保留';
    }),
  };
}
