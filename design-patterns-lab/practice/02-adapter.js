// 02 适配器模式 · node check.js 2
/**
 * 把票源的原始库存转换成影院统一使用的座位列表。输入样例见 src/theater.js 的 inventory。
 * @param {'local' | 'partner'} source 票源标识
 * @param {Array} data 自营票源提供座位列表，合作票源按排提供座位
 * @returns {Array<{id: string, price: number, sold: boolean}>} price 的单位是分
 * @example
 * adaptSeats('partner', [{ line: 'A', seats: [{ number: '01', yuan: '48.50', status: 'OPEN' }] }]);
 * // 得到 [{ id: 'A1', price: 4850, sold: false }]
 */
function adaptSeats(source, data) {
  const adapters = {
    // 自营数据已经符合约定，直接返回原数组。后续调用方应将它视为只读库存。
    local: (data) => data,
    partner: (data) => {
      const parseAmount = (amount) => {
        // 0 是合法的免费票。显式检查缺失值，避免用 !amount 把 0 拒绝掉。
        if (amount === undefined || amount === null) {
          throw new RangeError(`座位价格缺失`);
        }
        // 先限制原始类型，防止数组 [48] 经 String 转换后也能通过金额校验。
        if (typeof amount !== 'number' && typeof amount !== 'string') {
          throw new RangeError(`座位价格必须是数字或字符串`);
        }
        // 只接受非负十进制金额，小数部分最多两位，空串、负数和空白都会被拒绝。
        const value = String(amount);
        if (!/^\d+(\.\d{1,2})?$/.test(value)) {
          throw new RangeError(`非法座位价格：${amount}`);
        }
        // 例如 '42.5' 拆成 '42' 和 '5'，补齐角分后得到 '4250'，避免浮点乘法误差。
        const [integer, decimal = ''] = value.split('.');
        const cents = Number(integer + decimal.padEnd(2, '0'));

        // 超过安全整数范围后，相差一分的价格可能被表示成同一个数。
        if (!Number.isSafeInteger(cents)) {
          throw new RangeError('票价超出安全范围');
        }

        return cents;
      };

      // 未知库存状态要报错，避免把供应商新增的不可售状态误判为可选。
      const parseSeatStatus = (status) => {
        if (status !== 'OPEN' && status !== 'TAKEN') {
          throw new RangeError(`未知座位库存状态：${status}`);
        }
        return status === 'TAKEN';
      }

      // 先校验正整数，再去掉前导零。这样合作票源的 A01 和本地的 A1 使用同一座号。
      const parseSeatNumber = (number) => {
        if (
          (typeof number !== 'string' && typeof number !== 'number') ||
          (typeof number === 'string' && !/^\d+$/.test(number)) ||
          !Number.isSafeInteger(Number(number)) ||
          Number(number) <= 0
        ) {
          throw new RangeError(`非法座位编号：${number}`);
        }
        return Number(number);
      }

      // 依次遍历排和座位，保留原来的显示顺序。为每个座位创建新对象，保留原始响应。
      const result = [];
      data.forEach(item => {
        item.seats.forEach((seat) => {
          result.push({
            id: `${item.line}${parseSeatNumber(seat.number)}`,
            price: parseAmount(seat.yuan),
            sold: parseSeatStatus(seat.status),
          });
        });
      });
      return result;
    }
  }

  // 接入新票源时只需注册对应的转换函数。未注册的票源不能套用已有格式。
  if (!Object.hasOwn(adapters, source)) {
    throw new RangeError(`暂不支持这个座位数据源：${source}`);
  }

  return adapters[source](data);
}

if (typeof module !== 'undefined') module.exports = adaptSeats;
