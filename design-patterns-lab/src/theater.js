// 两家模拟票源都使用 6 排 × 10 座。供应商返回的行结构和金额单位不同。
function inventory(source) {
  const rows = ['A', 'B', 'C', 'D', 'E', 'F'];
  const sold = source === 'local'
    ? ['A3', 'A4', 'A8', 'B6', 'B7', 'C2', 'C5', 'C6', 'D8', 'D9', 'E3', 'E4', 'F7']
    : ['A2', 'B4', 'B5', 'C9', 'D3', 'E6', 'E7', 'F8', 'F9'];
  const columns = Array.from({ length: 10 }, (_, i) => i + 1);
  if (source === 'local') {
    return rows.flatMap(row => columns.map(n => ({
      id: row + n, price: 4800, sold: sold.includes(row + n),
    })));
  }
  return rows.map(line => ({
    line,
    seats: columns.map(n => ({
      number: String(n).padStart(2, '0'),
      yuan: '42.50',
      status: sold.includes(line + n) ? 'TAKEN' : 'OPEN',
    })),
  }));
}

function createTheater(api, source = 'local') {
  const seats = api.adaptSeats(source, inventory(source));
  if (!Array.isArray(seats) || seats.length !== 60 ||
      seats.some(s => typeof s.id !== 'string' || !Number.isInteger(s.price) || typeof s.sold !== 'boolean')) {
    throw new TypeError('请检查座位列表的长度和 id、price、sold 字段');
  }
  const quote = api.createPricing();
  const history = api.createHistory();
  const changes = api.createEvents();
  const states = new Map(seats.map(seat => [seat.id, api.createSeat('available')]));
  let selected = ['D5', 'D6'];
  let phase = 'selecting';
  let plan = 'standard';

  function syncStates() {
    for (const seat of seats) {
      const picked = selected.includes(seat.id);
      const status = picked && phase !== 'selecting' ? 'locked' : 'selected';
      states.get(seat.id).setState(seat.sold ? 'sold' : picked ? status : 'available');
    }
  }
  syncStates();

  function apply(ids) {
    selected = ids;
    syncStates();
    changes.emit([...ids]);
  }

  function change(next) {
    const previous = selected;
    const command = {
      execute: () => apply(next),
      undo: () => apply(previous),
    };
    history.execute(command);
    changes.emit([...next]);
  }

  function total(ticket) {
    const prices = seats.filter(seat => selected.includes(seat.id)).map(seat => seat.price);
    return quote(ticket, prices);
  }

  return {
    seats,
    get selected() { return [...selected]; },
    get phase() { return phase; },
    get plan() { return plan; },
    get total() { return total(plan); },
    get canUndo() { return phase === 'selecting' && history.canUndo; },
    get canRedo() { return phase === 'selecting' && history.canRedo; },
    subscribe: fn => changes.subscribe(fn),
    label: id => states.get(id).label,
    setPlan(ticket) {
      if (phase !== 'selecting') return;
      total(ticket); // 确认新策略可用，再切换票种。
      plan = ticket;
    },
    click(id) {
      const intent = states.get(id).click(selected.length >= 4);
      if (phase !== 'selecting') {
        return selected.includes(id) ? intent : 'disabled';
      }
      if (intent === 'select') change([...selected, id]);
      if (intent === 'remove') change(selected.filter(item => item !== id));
      return intent;
    },
    clear() {
      if (phase === 'selecting' && selected.length) change([]);
    },
    undo() { if (this.canUndo) history.undo(); },
    redo() { if (this.canRedo) history.redo(); },
    send(event) {
      phase = api.transition(phase, event, selected.length);
      syncStates();
      return phase;
    },
  };
}

if (typeof module !== 'undefined') module.exports = { createTheater, inventory };
