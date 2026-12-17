// 原生版入口。页面底部的 load('local') 创建第一张订单，按钮事件通过 theater 操作这张订单。
// 想跟读一次选座，可以从 buildSeats 的点击回调跳到 src/theater.js 的 click，再回到 render。
const $ = selector => document.querySelector(selector);
// 只在界面把分换成元，保持计价和验收使用的金额都是整数。
const money = cents => '¥' + (cents / 100).toFixed(2).replace(/\.00$/, '');
const icons = {
  reset: 'M3 4v6h6M4 10a9 9 0 1 1 1 7',
  book: 'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
  film: 'M3 3h18v18H3zM7 3v18M17 3v18M3 8h4m10 0h4M3 16h4m10 0h4M7 12h10',
  undo: 'm9 5-6 6 6 6M3 11h11q7 0 7 8',
  redo: 'm15 5 6 6-6 6m6-6H10q-7 0-7 8',
  database: 'M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
  down: 'm6 9 6 6 6-6',
  right: 'm9 6 6 6-6 6',
  next: 'M4 12h16m-6-6 6 6-6 6',
  play: 'M6 4v16l14-8Z',
  x: 'm6 6 12 12M6 18 18 6',
  check: 'm5 12 5 5L20 7',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3',
  pulse: 'M2 12h5l3-9 4 18 3-9h5',
  bulb: 'M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm1 4h4',
  code: 'm7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
};
function icon(name) {
  return `<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg></i>`;
}
document.querySelectorAll('[data-icon]').forEach(el => {
  el.outerHTML = icon(el.dataset.icon);
});

// 任务、tests/cases.js 的验收组和 guide/chapters.js 的图解按相同的关卡顺序排列。
const tasks = [
  {
    en: 'Strategy', file: 'strategy',
    goal: '增加双人票策略，每两张减 12 元。让调用方也能传入新的计价规则。',
    tip: '先选双人票，观察缺少策略时的提示。把票种映射到函数，分别计算原价和优惠。D5、D6 应合计 84 元。',
  },
  {
    en: 'Adapter', file: 'adapter',
    goal: '接入合作票源，把按排嵌套的数据转换为统一的座位列表。',
    tip: '查看 src/theater.js 里的 inventory。逐排展开，注意 “01” 的前导零和元转分的舍入。切换票源后两座共 85 元。',
  },
  {
    en: 'Observer', file: 'observer',
    goal: '让变更计数和选座记录同时收到通知，并支持独立取消订阅。',
    tip: '点一次座位，再打开选座记录。起步版中后注册的监听器会覆盖前一个。为每次订阅保存独立条目，通知时遍历一份快照。',
  },
  {
    en: 'Command', file: 'command',
    goal: '支持连续撤销与重做。清空多个座位也只算一次操作。',
    tip: '尝试维护两个栈。命令已经知道如何执行和撤销，历史管理器只需确定该取出哪条命令、放回哪里。',
  },
  {
    en: 'State', file: 'state',
    goal: '将座位文案和点击行为交给状态对象。锁座后，已选席应提示“已锁定”。',
    tip: '让上下文把 label 和 click(full) 委托给当前对象。切换状态只更换对象，新增状态不需要修改点击处理函数。',
  },
  {
    en: 'FSM', file: 'fsm',
    goal: '补齐确认出票和超时解锁，阻止跳步出票与无效数量的锁座。',
    tip: '先写出 README 中的状态迁移表。用当前状态和事件查找下一状态，单独判断数量条件。锁座后可点击“模拟超时”。',
  },
  {
    en: 'Chain of Responsibility', file: 'chain',
    goal: '点「模拟全部异常」再锁座。按登录、场次、座位的顺序检查，遇到第一个问题就停止。',
    tip: '观察哪些处理器真正执行了。只取第一条错误消息，能保证后面的处理器没有被调用吗？',
  },
  {
    en: 'Async Chain', file: 'async-chain',
    goal: '点「模拟全部异常」，再点「异步锁座」。登录失败时只能发出 1 个请求，后两项显示「未发出」。',
    tip: '注意调用 handler 和等待它返回的区别。创建一组 Promise 时，已经发出了几个请求？',
  },
];

let notice;
function toast(text) {
  clearTimeout(notice);
  $('#toast').textContent = text;
  $('#toast').hidden = false;
  notice = setTimeout(() => { $('#toast').hidden = true; }, 3500);
}

function showDialog(title) {
  $('#dialog-title').textContent = title;
  $('#content').replaceChildren();
  $('#dialog').showModal();
  return $('#content');
}

$('#close').onclick = () => $('#dialog').close();
$('#help').onclick = () => {
  const current = tasks.findIndex((_, i) => $('#task-' + i).open);
  const number = (current < 0 ? firstPending : current) + 1;
  showDialog('练习指南').innerHTML = `
    <p><strong>1　先看操作图解</strong><br>打开<a href="pattern-lab-guide.html#${number}" target="_blank" rel="noopener">第 ${number} 关图解 ↗</a>，跟着橙框找到操作位置，对比起步版和完成后的画面。</p>
    <p><strong>2　回到选座页试一次</strong><br>点「重置场景」，确认已选 D5、D6，合计 ¥96。按图解操作，观察哪些地方与预期不同。</p>
    <p><strong>3　改代码并验证</strong><br>修改本关标出的 <code>practice/</code> 文件，保存并刷新页面，再点「验证本关」。也可以在项目目录运行 <code>node check.js ${number}</code>。</p>
    <p>“重置场景”只重建模拟订单。练习进度根据当前源码的验收结果计算。</p>`;
};

function resultsFor(group) {
  const box = document.createElement('div');
  box.className = 'results';
  for (const result of group.results) {
    const line = document.createElement('div');
    line.className = 'case' + (result.ok ? ' ok' : '');
    line.textContent = (result.ok ? '✓ ' : '○ ') + result.name;
    if (!result.ok) {
      const error = document.createElement('small');
      error.textContent = result.message;
      line.append(error);
    }
    box.append(line);
  }
  return box;
}

// 完成度来自当前源码的验收结果，和影院订单分开保存。重置场景不会清掉验收结果。
let checks = [];
let firstPending = 0;
function progress() {
  let passed = 0;
  checks.forEach((group, index) => {
    const badge = $('#task-' + index + ' .num');
    const done = group.results.every(result => result.ok);
    if (done) passed++;
    badge.classList.toggle('pass', done);
    badge.innerHTML = done ? icon('check') : '0' + (index + 1);
    badge.setAttribute('aria-label', `第 ${index + 1} 关，${done ? '已通过' : '待完成'}`);
  });
  $('#progress').textContent = `${passed} / ${tasks.length} 已完成`;
}

function buildTask(task, index) {
  const item = document.createElement('details');
  item.name = 'task';
  item.id = 'task-' + index;
  item.open = index === firstPending;
  item.innerHTML = `
    <summary><span class="num"></span><strong>${checks[index].name}</strong><small>${task.en}</small>${icon('down')}</summary>
    <div class="body">
      <p>${task.goal}</p>
      <div class="path">${icon('code')}<code>practice/0${index + 1}-${task.file}.js</code></div>
      <div class="actions">
        <button class="primary">${icon('play')}验证本关</button>
        <a href="pattern-lab-guide.html#${index + 1}" target="_blank" rel="noopener">操作图解 ↗</a>
        <button class="hint" aria-expanded="false">${icon('bulb')}提示</button>
      </div>
      <p class="tip" hidden>${task.tip}</p>
      <div class="feedback" aria-live="polite"></div>
    </div>`;
  const hint = item.querySelector('.hint');
  const tip = item.querySelector('.tip');
  hint.onclick = () => {
    tip.hidden = !tip.hidden;
    hint.setAttribute('aria-expanded', String(!tip.hidden));
  };
  const verify = item.querySelector('.primary');
  verify.onclick = async () => {
    verify.disabled = true;
    // 命令行和图解用从 1 开始的关卡号，结果数组从 0 开始。单关验收只替换对应项。
    checks[index] = (await runChecks(patterns, index + 1))[index];
    item.querySelector('.feedback').replaceChildren(resultsFor(checks[index]));
    progress();
    verify.disabled = false;
  };
  $('#list').append(item);
}

$('#verify-all').disabled = true;
$('#progress').textContent = '验收中…';
// 等第 8 关的异步用例完成，再展开首个未通过的任务。全部通过时默认展开第一关。
runChecks(patterns).then(groups => {
  checks = groups;
  firstPending = Math.max(0, checks.findIndex(group => group.results.some(result => !result.ok)));
  tasks.forEach(buildTask);
  progress();
  $('#verify-all').disabled = false;
});

$('#verify-all').onclick = async () => {
  $('#verify-all').disabled = true;
  checks = await runChecks(patterns);
  $('#verify-all').disabled = false;
  progress();
  const content = showDialog('全部验收 · ' + $('#progress').textContent);
  for (const group of checks) {
    const title = document.createElement('h3');
    title.textContent = group.name;
    content.append(title, resultsFor(group));
  }
};

let theater;
let records;
let changes;
// 切换票源和重置场景都从这里开始。普通重绘只调用 render，避免为同一订单重复订阅。
function load(source) {
  theater = createTheater(patterns, source);
  records = [];
  changes = 0;
  // 第 3 关的两个独立订阅者。一次变更同时更新次数和记录，换票种不会触发它们。
  theater.subscribe(() => { $('#counter').textContent = `变更 ${++changes} 次`; });
  theater.subscribe(ids => records.push(ids.join('、') || '已清空'));
  $('#counter').textContent = '变更 0 次';
  $('#source').value = source;
  $('#price').textContent = money(theater.seats[0].price) + ' / 座';
  buildFaults();
  buildSeats();
  render();
}

// 复选框只设置模拟条件。点击锁座按钮后，责任链才会读取这些条件。
function buildFaults() {
  const list = $('.fault-list');
  list.replaceChildren();
  for (const { id, fault } of theater.lockChecks) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = id;
    input.onchange = () => {
      theater.setFault(id, input.checked);
      render();
    };
    label.append(input, fault);
    list.append(label);
  }
}

function renderPreflight() {
  const checks = theater.lockChecks;
  const all = checks.every(item => item.active);
  // 异步请求期间禁用整个选座表单。外面的「重置场景」仍能创建新订单。
  $('.theater').disabled = theater.checking;
  $('#async-lock').disabled = theater.selected.length === 0;
  $('#async-lock').textContent = theater.checking ? '检查中…' : '异步锁座';
  $('.fault-controls').hidden = theater.phase !== 'selecting';
  for (const { id, active } of checks) {
    $(`.fault-list input[value="${id}"]`).checked = active;
  }
  $('#simulate').textContent = all ? '清除全部异常' : '模拟全部异常';
  $('#simulate').onclick = () => {
    theater.setFault('all', !all);
    render();
  };

  // 两条链都返回执行记录。只有异步链有 pending 和 sent，0 也代表有效的请求数。
  const report = theater.lockReport;
  const row = $('.check-report');
  row.replaceChildren();
  if (!report) return;
  const message = document.createElement('strong');
  message.textContent = report.pending ? '正在预检' : report.reason ?? '预检通过';
  row.classList.toggle('rejected', report.reason !== null);
  row.append(message);
  if (report.sent !== undefined) {
    const count = document.createElement('small');
    count.textContent = '已发 ' + report.sent + ' 个请求';
    row.append(count);
  }
  for (const { label, status } of report.trace) {
    const step = document.createElement('span');
    step.dataset.status = status;
    step.textContent = label + ' · ' + status;
    row.append(step);
  }
}

function buildSeats() {
  const grid = $('#seats');
  grid.replaceChildren();
  function rowLabel(text) {
    const label = document.createElement('span');
    label.className = 'row';
    label.textContent = text;
    grid.append(label);
  }
  for (const { id } of theater.seats) {
    const number = Number(id.slice(1));
    if (number === 1) rowLabel(id[0]);
    if (number === 4 || number === 8) rowLabel('');
    const seat = document.createElement('button');
    seat.dataset.id = id;
    // 第 5 关的状态对象返回点击意图，界面把不能选座的原因翻译成提示。
    seat.onclick = () => {
      const intent = theater.click(id);
      const reasons = {
        full: '每次最多选择 4 个座位', sold: '该座位已售',
        locked: '该座位已锁定', disabled: '当前座位不可操作',
      };
      if (reasons[intent]) toast(reasons[intent]);
      render();
    };
    grid.append(seat);
    if (number === 10) rowLabel(id[0]);
  }
}

// buildSeats 只在创建订单时生成按钮，之后按相同的库存顺序更新它们。
function render() {
  const { selected, phase } = theater;
  const editable = phase === 'selecting';
  const locked = phase === 'locked';
  const buttons = $('#seats').querySelectorAll('button');
  theater.seats.forEach(({ id, sold, price }, i) => {
    const seat = buttons[i];
    const picked = selected.includes(id);
    seat.className = 'chair' + (picked ? ' picked' : sold ? ' sold' : '');
    seat.title = `${id} · ${theater.label(id)} · ${money(price)}`;
    seat.setAttribute('aria-label', seat.title);
    seat.setAttribute('aria-pressed', String(picked));
    // 保留已售席和锁定席的点击回调，用户可以点它们查看原因。模型负责阻止非法改动。
    seat.setAttribute('aria-disabled', String(!editable || sold));
    if (picked) seat.innerHTML = icon(editable ? 'check' : 'lock');
    else if (sold) seat.innerHTML = icon('x');
    else seat.textContent = id.slice(1);
  });
  $('#count').innerHTML = `已选 <strong>${selected.length}</strong> / 4`;
  $('#chips').replaceChildren();
  for (const id of selected) {
    const chip = document.createElement('button');
    chip.textContent = id;
    chip.disabled = !editable;
    if (editable) {
      chip.insertAdjacentHTML('beforeend', icon('x'));
      chip.setAttribute('aria-label', '取消 ' + id);
      chip.onclick = () => { theater.click(id); render(); };
    }
    $('#chips').append(chip);
  }
  $('#source').disabled = $('#plan').disabled = !editable;
  $('#plan').value = theater.plan;
  $('#total').textContent = money(theater.total);
  $('#clear').disabled = !editable || !selected.length;
  $('#undo').disabled = !theater.canUndo;
  $('#redo').disabled = !theater.canRedo;
  $('[data-event="LOCK"]').hidden = !editable;
  $('[data-event="LOCK"]').disabled = !selected.length;
  $('#lock-info').hidden = editable;
  $('#phase').textContent = locked ? '座位已锁定' : '模拟出票成功';
  for (const event of ['CONFIRM', 'RELEASE', 'TIMEOUT']) {
    $(`[data-event="${event}"]`).hidden = !locked;
  }
  $('#again').hidden = phase !== 'confirmed';
  renderPreflight();
}

$('#activity').onclick = () => {
  const content = showDialog('选座记录 · ' + $('#counter').textContent);
  content.textContent = '第 3 关中，计数和记录应同时更新。每行显示变更后的已选座位。';
  if (!records.length) content.append('暂时没有变更。');
  records.forEach((text, i) => {
    const row = document.createElement('div');
    row.textContent = `${i + 1}.　${text}`;
    content.append(row);
  });
};

// 清空会生成一条新命令。撤销和重做只移动已有命令，三者都通过 apply 触发选座通知。
for (const action of ['undo', 'redo', 'clear']) {
  $('#' + action).onclick = () => { theater[action](); render(); };
}
// data-event 对应第 6 关的订单事件。同步锁座还会先经过第 7 关的预检。
document.querySelectorAll('[data-event]').forEach(button => {
  button.onclick = () => {
    const previous = theater.phase;
    const next = theater.send(button.dataset.event);
    render();
    if (button.dataset.event === 'LOCK' && theater.lockReport) {
      $('#toast').hidden = true;
      $('.check-report').scrollIntoView({ block: 'nearest' });
    } else if (next === previous) {
      toast('第 6 关 · 请补齐此状态迁移');
    }
  };
});
// 异步锁座通过多次回调展示中间进度，整轮结束后再更新座位图和订单按钮。
$('#async-lock').onclick = () => {
  $('#toast').hidden = true;
  const current = theater;
  current.lockAsync(() => {
    if (theater !== current) return; // 重置后忽略旧订单的响应。
    if (current.checking) renderPreflight();
    else render();
    $('.check-report').scrollIntoView({ block: 'nearest' });
  });
};
$('#source').onchange = event => {
  const source = event.target.value;
  try {
    load(source);
    toast('已切换票源，重新开始选座');
  } catch (error) {
    event.target.value = source === 'local' ? 'partner' : 'local';
    toast('第 2 关 · ' + error.message);
  }
};
$('#plan').onchange = event => {
  try { theater.setPlan(event.target.value); }
  catch (error) { toast('第 1 关 · ' + error.message); }
  render();
};
$('#reset').onclick = () => { load('local'); toast('已恢复初始场景'); };
$('#again').onclick = () => load($('#source').value);
load('local');
