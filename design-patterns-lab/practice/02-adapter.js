// 02 适配器模式 · node check.js 2
// TODO 接入 partner，保持输入顺序，不修改原始数据。
// [{ line: 'A', seats: [{ number: '01', yuan: '48.50', status: 'OPEN' }] }]
// → [{ id: 'A1', price: 4850, sold: false }]
// OPEN 可选，TAKEN 已售。其他状态必须拒绝，不能默认为可选。
function adaptSeats(source, data) {
  if (source === 'local') return data;
  throw new RangeError('暂不支持这个座位数据源');
}

if (typeof module !== 'undefined') module.exports = adaptSeats;
