// 浏览器用普通脚本直接打开，Node 通过 CommonJS 加载相同的练习。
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
