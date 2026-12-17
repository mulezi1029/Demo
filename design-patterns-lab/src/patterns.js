// 原生页先用普通脚本加载 practice/，这里可以直接引用各关的函数名。
// Node 验收和 React 打包通过 CommonJS 加载同一份实现。
// createTheater 和 runChecks 都接收这个对象，测试时可以单独替换某一关的函数。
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
