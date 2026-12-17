/* 示例页先把 HTML 放入 #doc，再创建 FoldingReader。工具栏、搜索和锚点都操作同一实例。 */
(function () {
  'use strict';

  const UI_KEY = 'rf:ui:toc-hidden';

  /** 默认读取页面模板。通过 HTTP 打开并指定 ?src= 时，取外部文档 body 内的 HTML，仅使用可信来源。 */
  async function loadSource() {
    const src = new URLSearchParams(location.search).get('src');
    if (!src) {
      return document.getElementById('doc-source').innerHTML;
    }
    const response = await fetch(src);
    if (!response.ok) throw new Error(`加载 ${src} 失败：HTTP ${response.status}`);
    const parsed = new DOMParser().parseFromString(await response.text(), 'text/html');
    return parsed.body.innerHTML;
  }

  // 章节的折叠状态归 reader 管理。侧栏是否可见是页面偏好，单独保存在 UI_KEY 下。
  function bindToolbar(reader) {
    document.querySelectorAll('.presets button').forEach((button) => {
      button.addEventListener('click', () => {
        const action = button.dataset.action;
        if (action === 'expand-all') reader.expandAll();
        else if (action === 'collapse-all') reader.collapseAll();
        else if (action === 'expand-depth') reader.expandToDepth(Number(button.dataset.depth || 2));
      });
    });

    const tocButton = document.getElementById('toggle-toc');
    tocButton.addEventListener('click', () => {
      const hidden = document.body.classList.toggle('rf-toc-hidden');
      try {
        localStorage.setItem(UI_KEY, hidden ? '1' : '0');
      } catch (error) {
        /* 侧栏已经切换成功。存储不可用只影响下次打开时能否记住选择。 */
      }
    });
  }

  // 输入停顿 160 毫秒后再搜索，避免每次按键都重建高亮并触发滚动。
  function bindSearch(reader) {
    const input = document.getElementById('search');
    const placeholder = input.placeholder;
    let timer = 0;

    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const term = input.value.trim();
        if (!term) {
          reader.clearSearch();
          input.placeholder = placeholder;
          return;
        }
        const hits = reader.search(term);
        input.placeholder = hits > 0 ? `命中 ${hits} 处` : '没有匹配内容';
      }, 160);
    });

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        input.value = '';
        reader.clearSearch();
        input.placeholder = placeholder;
        input.blur();
      }
    });
  }

  // 可滚动距离等于文档高度减去视口高度。短文档没有滚动距离，进度从零开始。
  function bindProgress() {
    const bar = document.getElementById('progress');
    const update = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
      bar.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // 锚点可能位于上次收起的章节中。先展开父级，再在下一帧定位标题。
  function openHash(reader) {
    if (!location.hash) return;
    const heading = document.getElementById(location.hash.slice(1));
    if (!heading) return;
    const section = heading.closest('.rf-section');
    if (section) reader.reveal(section);
    requestAnimationFrame(() => heading.scrollIntoView({ block: 'start' }));
  }

  async function main() {
    const container = document.getElementById('doc');
    try {
      container.innerHTML = await loadSource();
    } catch (error) {
      container.innerHTML =
        '<h1>源文件加载失败</h1><p>' + String(error.message || error) +
        '</p><p>直接用 <code>?src=</code> 加载需要 http 环境，例如 ' +
        '<code>python3 -m http.server</code>。</p>';
      return;
    }

    let stored = null;
    try {
      stored = localStorage.getItem(UI_KEY);
    } catch (error) {
      stored = null;
    }
    // 优先采用上次的侧栏选择。首次在窄屏打开时收起抽屉，给正文留出空间。
    const narrow = window.matchMedia('(max-width: 880px)').matches;
    if (stored === '1' || (stored === null && narrow)) {
      document.body.classList.add('rf-toc-hidden');
    }

    const reader = new window.FoldingReader('#doc', {
      toc: '#toc',
      searchInput: '#search',
      storageKey: 'rf:demo:collapsible-doc-reader',
      maxLevel: 3,
    });

    window.reader = reader; // 可在控制台调用 reader.expandToDepth(2) 观察层级变化。
    bindToolbar(reader);
    if (narrow) {
      document.getElementById('search').placeholder = '搜索';
      // 只有点到章节链接才收起抽屉，点箭头时仍能继续浏览子目录。
      document.getElementById('toc').addEventListener('click', (event) => {
        if (event.target.closest('.rf-toc-link')) document.body.classList.add('rf-toc-hidden');
      });
    }
    bindSearch(reader);
    bindProgress();
    openHash(reader);

    // 打印前展开全部章节，避免漏印折叠内容。expandAll 也会保存展开状态。
    window.addEventListener('beforeprint', () => reader.expandAll());
  }

  main();
})();
