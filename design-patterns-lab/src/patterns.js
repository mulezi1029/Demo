// patterns 把八个练习函数放进同一个对象。createTheater 用它创建订单，runChecks 用它逐关验收。
// 原生页通过 index.html 中先加载的脚本取得函数，React 和 Node 通过 require 加载同一批文件。
// 测试时可传入 { ...patterns, transition: 替代函数 }，单独观察状态机是否被调用。
const patterns = typeof module === 'undefined'
  ? { createPricing, adaptSeats, createEvents, createHistory, createSeat, transition, createChain, createAsyncChain }
  : {
      createPricing: require('../practice/01-strategy'),
      adaptSeats: require('../practice/02-adapter'),
      createEvents: require('../practice/03-observer'),
      createHistory: require('../practice/04-command'),
      createSeat: require('../practice/05-state'),
      transition: require('../practice/06-fsm'),
      createChain: require('../practice/07-chain'),
      createAsyncChain: require('../practice/08-async-chain'),
    };

if (typeof module !== 'undefined') module.exports = patterns;
