import { useEffect, useState } from 'react';
import patterns from '../../src/patterns';
import { createTheater } from '../../src/theater';

const reasons = {
  full: '每次最多选择 4 个座位',
  sold: '该座位已售',
  locked: '该座位已锁定',
  disabled: '当前座位不可操作',
};

// 订单在闭包中变化。每次操作结束后再读一份快照，此时命令栈也已更新。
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

export function useBooking(notify) {
  const [order, setOrder] = useState(() => newOrder('local'));
  const [count, setCount] = useState(0);
  const [records, setRecords] = useState([]);
  const { model, source, ...view } = order;

  // 第 3 关的两个独立订阅。换票源、重置和卸载时解绑旧订单。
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

  function run(action) {
    try {
      const message = action();
      setOrder(snapshot(model, source));
      notify(message);
    } catch (error) {
      notify(error.message);
    }
  }

  function lockAsync() {
    notify();
    return model.lockAsync(() => {
      const next = snapshot(model, source);
      // 重置场景或重启跟练时，旧订单的响应不能替换新订单。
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
      if (next === previous && !model.lockReport?.reason) return '第 6 关 · 请补齐此状态迁移';
      if (event === 'TIMEOUT') return '已模拟超时，原座位已保留';
    }),
  };
}
