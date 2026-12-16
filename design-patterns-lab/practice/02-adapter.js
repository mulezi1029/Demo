// 02 适配器模式 · node check.js 2
// TODO 接入 partner，保持输入顺序，不修改原始数据。
// [{ line: 'A', seats: [{ number: '01', yuan: '48.50', status: 'OPEN' }] }]
// → [{ id: 'A1', price: 4850, sold: false }]
// OPEN 可选，TAKEN 已售。其他状态必须拒绝，不能默认为可选。

function adaptSeats(source, data) {


  // 供应商适配器：封装不同供应商的座位数据格式转换逻辑
  const adapters = {
    local: (data) => data,
    partner: (data) => {
      // 价格解析：将元转换为分，并校验格式
      const parseAmount = (amount) => {
        // 存在性校验
        if (amount === undefined || amount === null) {
          throw new RangeError(`座位价格缺失`);
        }
        // 类型校验
        if (typeof amount !== 'number' && typeof amount !== 'string') {
          throw new RangeError(`座位价格必须是数字或字符串`);
        }
        // 格式校验：最多两位小数
        const value = String(amount);
        if (!/^\d+(\.\d{1,2})?$/.test(value)) {
          throw new RangeError(`非法座位价格：${amount}`);
        }
        // 元转分：使用字符串拼接而不是乘法，避免避免浮点数乘法误差
        const [integer, decimal = ''] = value.split('.');
        const cents = Number(integer + decimal.padEnd(2, '0'));

        // 5. 校验转换结果
        if (!Number.isSafeInteger(cents)) {
          throw new RangeError('票价超出安全范围');
        }

        return cents;
      };

      // 座位状态解析：将状态转换为布尔值
      const parseSeatStatus = (status) => {
        // 再验证状态：必须是 OPEN 或 TAKEN，否则抛出 RangeError
        if (status !== 'OPEN' && status !== 'TAKEN') {
          throw new RangeError(`未知座位库存状态：${status}`);
        }
        return status === 'TAKEN';
      }

      // 座位编号解析：将编号转换为数字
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
