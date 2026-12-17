import chapters from '../../guide/chapters';

// 按 chapter.file 为共享图解补充英文名、提示和操作目标。steps[i] 说明做什么，targets[i] 指向要操作的控件。
// 例如第 8 关先点 simulate 模拟异常，再点 async-lock 检查请求。修改步骤时同步调整目标顺序。
const details = {
  '01-strategy': {
    en: 'Strategy', targets: ['plan', 'A1', 'A2'],
    tip: '把票种映射到计价函数。选择双人票时，D5、D6 应从 96 元变为 84 元。',
  },
  '02-adapter': {
    en: 'Adapter', targets: ['source', 'A2'],
    tip: '看 src/theater.js 的 inventory。展开每一排，将座号去掉前导零，再把元转换为整数分。',
  },
  '03-observer': {
    en: 'Observer', targets: ['A1', 'A1', 'activity'],
    tip: '为每次订阅保存独立条目，通知时遍历快照。useBooking.js 中有两个独立订阅，切换订单时会一起解绑。',
  },
  '04-command': {
    en: 'Command', targets: ['clear', 'undo', 'redo', 'undo', 'A1'],
    tip: '试试两个栈。执行新命令后要清空重做栈，一次清空四张票也只产生一条命令。',
  },
  '05-state': {
    en: 'State', targets: ['LOCK', 'D5', 'RELEASE', 'D5'],
    tip: '让座位把 label 和 click(full) 委托给同一个状态对象，切换时先校验再赋值。',
  },
  '06-fsm': {
    en: 'FSM', targets: ['LOCK', 'TIMEOUT', 'LOCK', 'CONFIRM', 'again'],
    tip: '用订单阶段和事件查迁移表，单独检查锁座数量。收到未知事件时要保持原阶段。',
  },
  '07-chain': {
    en: 'Chain of Responsibility',
    targets: ['simulate', 'LOCK', 'login', 'LOCK', 'sale', 'LOCK', 'seat', 'LOCK'],
    tip: '观察哪些处理器真正执行了。只取第一条错误消息，能保证后面的处理器没有被调用吗？',
  },
  '08-async-chain': {
    en: 'Async Chain',
    targets: ['simulate', 'async-lock', 'login', 'async-lock', 'sale', 'async-lock', 'seat', 'async-lock'],
    tip: '注意调用 handler 和等待它返回的区别。创建一组 Promise 时，已经发出了几个请求？',
  },
};

export const lessons = chapters.map(chapter => ({ ...chapter, ...details[chapter.file] }));
