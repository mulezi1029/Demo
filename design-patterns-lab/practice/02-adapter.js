// 02 适配器模式 · node check.js 2
// TODO 接入 partner，保持输入顺序，不修改原始数据。
// [{ line: 'A', seats: [{ number: '01', yuan: '48.50', status: 'OPEN' }] }]
// → [{ id: 'A1', price: 4850, sold: false }]
// OPEN 可选，TAKEN 已售。其他状态必须拒绝，不能默认为可选。

function adaptSeats(source, data) {
  // 校验座位：
  // 1. 编号必须是合法的正整数、正整数字符串，否则抛出 RangeError
  // 2. 状态必须是 OPEN 或 TAKEN，否则抛出 RangeError
  const validateSeat = (seat) => { 
    if(typeof seat.number !== 'number' && typeof seat.number !== 'string') {
      throw new RangeError(`座位编号必须是数字或字符串：${seat.number}`);
    }
    if(Number(seat.number) <= 0) {
      throw new RangeError(`座位编号必须是正整数：${seat.number}`);
    }
    if(seat.status !== 'OPEN' && seat.status !== 'TAKEN') {
      throw new RangeError(`未知座位库存状态：${seat.status}`);
    }
    return true;
  }

  // 供应商适配器：封装不同供应商的座位数据格式转换逻辑
  const adapters = {
    local: (data) => data,
    partner: (data) => {
      const result = [];
      data.forEach(item => {
        item.seats.forEach((seat) => {
          validateSeat(seat);
          result.push({
            id: `${item.line}${Number(seat.number).toString()}`,
            price: Math.round(Number(seat.yuan) * 100),
            sold: seat.status === 'TAKEN',
          });
        });
      });
      // console.log('result', result);
      return result;
    }
  }

  // 未知供应商，抛出 RangeError
  if (!Object.hasOwn(adapters, source)) {
    throw new RangeError(`暂不支持这个座位数据源：${source}`);
  }

  // 返回适配后的座位数据
  return adapters[source](data);
}

if (typeof module !== 'undefined') module.exports = adaptSeats;
