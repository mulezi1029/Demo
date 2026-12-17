const $ = id => document.getElementById(id);
const modes = { start: '操作位置', before: '练习前', after: '完成后' };
let chapterIndex, stepIndex;

function makeButtons(id, labels, select) {
  const buttons = labels.map((label, i) => {
    const button = document.createElement('button');
    const number = document.createElement('span');
    number.textContent = id === 'tabs' ? String(i + 1).padStart(2, '0') : i + 1;
    button.append(number, label);
    button.onclick = () => select(i);
    return button;
  });
  $(id).replaceChildren(...buttons);
}

function markActive(id, index) {
  Array.from($(id).children).forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === index));
  });
}

// 选座页通过 #8 这样的地址片段直达关卡，内部数组从 0 开始。无有效编号时默认打开命令模式。
function loadChapter() {
  const number = Number(location.hash.slice(1));
  chapterIndex = Number.isInteger(number) && chapters[number - 1] ? number - 1 : 3;
  const chapter = chapters[chapterIndex];
  markActive('tabs', chapterIndex);
  $('chapter').textContent = chapter.file.slice(0, 2) + ' / ' + chapter.name;
  $('path').textContent = 'practice/' + chapter.file + '.js';
  $('topic').textContent = chapter.title;
  $('goal').textContent = chapter.goal;
  makeButtons('steps', chapter.steps.map(step => step.action), showStep);
  showStep(0);
}

function showStep(index) {
  stepIndex = index;
  const { steps } = chapters[chapterIndex];
  const step = steps[index];
  markActive('steps', index);
  $('prev').disabled = index === 0;
  $('next').textContent = index < steps.length - 1
    ? '下一步 →'
    : chapterIndex === chapters.length - 1 ? '回到第 1 关' : '下一关 →';
  $('count').textContent = `步骤 ${index + 1} / ${steps.length}`;
  $('before').querySelector('span').textContent = step.before;
  $('after').querySelector('span').textContent = step.after;
  $('hot').setAttribute('aria-label', step.action + '，查看完成后效果');
  // 位置和尺寸都相对截图计算，四周再留出一点可点击的空间，缩放页面后橙框仍对齐控件。
  const [x, y, w, h] = step.rect;
  Object.assign($('hot').style, {
    left: (x - .62) + '%', top: (y - .88) + '%',
    width: (w + 1.24) + '%', height: (h + 1.76) + '%',
  });
  showView('start');
}

// 只切换本地截图与说明。点击橙框不会向选座页发送操作，也不会改变验收进度。
function showView(mode) {
  const { steps, name } = chapters[chapterIndex];
  const step = steps[stepIndex];
  let image = step.images[mode];
  let note = mode === 'start' ? step.action + '。图中用完成版标出位置。' : step[mode];

  // 起步版无法执行后续步骤时，沿用最后能到达的画面。
  if (mode === 'before' && !image) {
    image = steps.slice(0, stepIndex).reverse().find(s => s.images.before).images.before;
    note = '这一步在起步版中不可用，图中保留最后可用的画面。';
  }
  $('scene').src = 'guide/screens/' + image;
  $('scene').alt = name + ' · ' + note;
  $('hot').hidden = mode !== 'start';
  $('kind').textContent = modes[mode];
  $('note').textContent = note;
  document.querySelectorAll('[data-view]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.view === mode));
  });
}

document.querySelectorAll('[data-view]').forEach(button => {
  button.onclick = () => showView(button.dataset.view);
});
$('hot').onclick = () => showView('after');
$('prev').onclick = () => showStep(stepIndex - 1);
$('next').onclick = () => {
  if (stepIndex + 1 < chapters[chapterIndex].steps.length) {
    showStep(stepIndex + 1);
  } else {
    location.hash = (chapterIndex + 1) % chapters.length + 1;
  }
};

makeButtons('tabs', chapters.map(chapter => chapter.name), index => {
  if (index === chapterIndex) showStep(0);
  else location.hash = index + 1;
});
window.addEventListener('hashchange', loadChapter);
loadChapter();
