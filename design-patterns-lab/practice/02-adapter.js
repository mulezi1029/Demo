// 第 2 关 · 适配器模式。运行 node check.js 2 检查两种票源能否使用相同的座位格式。
/**
 * adaptSeats 位于票源和订单之间。createTheater 先取 inventory 的原始数据，再调用这里统一格式。
 * 转换后，选座用 id 查找座位，计价用 price 累加金额，座位状态用 sold 判断是否已售。
 *
 * @param {'local' | 'partner'} source 决定使用哪一个适配器
 * @param {Array} data 自营库存是平铺列表，合作库存按排分组
 * @returns {Array<{id: string, price: number, sold: boolean}>} 按票源顺序排列的座位，价格单位为分
 * @throws {RangeError} 票源未注册，或合作方传入的金额、状态、座号无效
 * @example
 * const rows = [{ line: 'A', seats: [{ number: '01', yuan: '42.50', status: 'OPEN' }] }];
 * adaptSeats('partner', rows); // [{ id: 'A1', price: 4250, sold: false }]
 */
function adaptSeats(source, data) {
  const adapters = {
    // 自营票源已使用订单格式，返回值和输入指向同一数组。选座变化单独保存在订单里。
    local: (data) => data,
    partner: (data) => {
      const parseAmount = (amount) => {
        // 免费票的金额可以是 0，只有 null 和 undefined 在这里算缺失。
        if (amount === undefined || amount === null) {
          throw new RangeError(`座位价格缺失`);
        }
        // 先检查值的类型，再转成字符串。否则数组 [48] 也会被读成合法的 48 元。
        if (typeof amount !== 'number' && typeof amount !== 'string') {
          throw new RangeError(`座位价格必须是数字或字符串`);
        }
        // 只匹配整数或带一到两位小数的非负金额，拒绝空白、负号和多余的小数位。
        const value = String(amount);
        if (!/^\d+(\.\d{1,2})?$/.test(value)) {
          throw new RangeError(`非法座位价格：${amount}`);
        }
        // 把字符串 42.5 的小数部分补成 50，再拼成 4250 分。这样 0.29 元也能精确转成 29 分。
        const [integer, decimal = ''] = value.split('.');
        const cents = Number(integer + decimal.padEnd(2, '0'));

        // 分是最小计价单位。超出安全整数范围后，JavaScript 可能无法区分相差一分的两笔金额。
        if (!Number.isSafeInteger(cents)) {
          throw new RangeError('票价超出安全范围');
        }

        return cents;
      };

      // 只有 OPEN 表示可以出售。遇到陌生的状态值就报错，避免把不可售的座位开放给用户。
      const parseSeatStatus = (status) => {
        if (status !== 'OPEN' && status !== 'TAKEN') {
          throw new RangeError(`未知座位库存状态：${status}`);
        }
        return status === 'TAKEN';
      }

      // 先确认编号是正的安全整数，再用 Number 把 01 归一为 1，方便两种票源都用 A1 查座位。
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

      // 先遍历排，再遍历排内座位。把新对象依次放入同一数组，既保留座位顺序，也保留原始响应。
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

  // 只有注册过的票源才能进入转换函数。缺少适配器时，调用方会收到明确的票源错误。
  if (!Object.hasOwn(adapters, source)) {
    throw new RangeError(`暂不支持这个座位数据源：${source}`);
  }

  return adapters[source](data);
}

if (typeof module !== 'undefined') module.exports = adaptSeats;
