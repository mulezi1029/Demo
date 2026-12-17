/*!
 * FoldingReader 把容器内已有的 HTML 标题和正文组织成嵌套章节。
 * 正文里的每个 section 都能独立折叠，目录通过同一个 section 找到对应的条目。
 *
 * const reader = new FoldingReader('#doc', { toc: '#toc', searchInput: '#search' });
 * reader.collapseAll();
 * reader.search('接入'); // 展开命中位置所在的章节，并滚动到第一处匹配
 */
(function (global) {
  'use strict';

  const HEADING = 'h1,h2,h3,h4,h5,h6';
  const HEADING_RE = /^H[1-6]$/;
  const levelOf = (el) => Number(el.tagName.slice(1));

  /** 目录和存储路径都使用标题原文。在副本上移除按钮，保留页面里的事件绑定。 */
  function headingText(heading) {
    const clone = heading.cloneNode(true);
    clone.querySelectorAll('.rf-controls').forEach((node) => node.remove());
    return clone.textContent.replace(/\s+/g, ' ').trim();
  }

  class FoldingReader {
    /**
     * 在原容器中建立章节和目录，再恢复折叠记录。每个实例管理一份正文。
     * @param {string | Element} root 正文容器或其选择器，调用前应已填入 HTML
     * @param {object} [options] 可选的目录、搜索框、标题范围和存储设置
     * @param {string | Element} [options.toc] 接收目录树的容器
     * @param {string | HTMLInputElement} [options.searchInput] 按下 Ctrl+F 或 ⌘F 时聚焦的输入框
     * @param {number} [options.minLevel=1] 参与折叠的最浅标题级别
     * @param {number} [options.maxLevel=3] 参与折叠的最深标题级别
     * @param {boolean} [options.persist=true] 是否保存和恢复折叠记录
     * @param {string} [options.storageKey] 同一页面有多份文档时，用不同的键隔离记录
     */
    constructor(root, options = {}) {
      this.root = typeof root === 'string' ? document.querySelector(root) : root;
      if (!this.root) throw new Error(`FoldingReader: 找不到容器 ${root}`);

      const { toc, searchInput } = options;
      this.tocRoot = typeof toc === 'string' ? document.querySelector(toc) : toc || null;
      this.searchInput = typeof searchInput === 'string' ? document.querySelector(searchInput) : searchInput || null;

      this.storageKey = options.storageKey || `rf:${document.title || location.pathname}`;
      this.persistEnabled = options.persist !== false;
      this.minLevel = options.minLevel || 1;
      this.maxLevel = options.maxLevel || 3;

      this.meta = new WeakMap();      // 由章节元素找回原始标题和级别
      this.sections = [];             // 批量展开或折叠时，按正文顺序遍历章节
      this.tocNodes = new Map();      // 由章节找到目录行、折叠按钮和子列表
      this.activeSection = null;
      this.searchHits = 0;
      this.uid = 0;

      this.build();
      this.renderToc();
      this.restore();
      this.bindShortcuts();
      this.watchScroll();
    }

    /* build 只为指定范围内的标题创建章节。超出范围的标题仍留在正文中。 */

    build() {
      const headings = Array.from(this.root.querySelectorAll(HEADING))
        .filter((heading) => {
          const level = levelOf(heading);
          return level >= this.minLevel && level <= this.maxLevel;
        });

      // 先处理 H3，再处理 H2。这样 H2 收集后续内容时，能把整个 H3 小节一起移入。
      headings
        .slice()
        .sort((a, b) => levelOf(b) - levelOf(a))
        .forEach((heading) => {
          const level = levelOf(heading);

          const section = document.createElement('section');
          section.className = 'rf-section';
          section.dataset.level = String(level);

          const body = document.createElement('div');
          body.className = 'rf-body';
          const inner = document.createElement('div');
          inner.className = 'rf-body-inner';
          body.appendChild(inner);

          heading.replaceWith(section);
          section.appendChild(heading);
          section.appendChild(body);

          // 只移动同一父元素下的兄弟节点。遇到同级或更高级别的标题就结束本节。
          // appendChild 会把节点移走，因此要提前记住下一个兄弟节点。
          let node = section.nextSibling;
          while (node) {
            if (node.nodeType === 1 && HEADING_RE.test(node.tagName) && levelOf(node) <= level) break;
            const next = node.nextSibling;
            inner.appendChild(node);
            node = next;
          }

          if (!heading.id) heading.id = `rf-h${++this.uid}`;
          this.meta.set(section, { heading, level });
          this.sections.push(section);
          this.decorate(section, heading);
        });

      // 刚才按标题深度建树，调用者遍历 sections 时需要的是从上到下的阅读顺序。
      this.sections.sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
      );
    }

    decorate(section, heading) {
      // 把原标题内容移入可换行的 .rf-title，给右侧按钮留出空间。
      // 按钮若伸到标题外面，嵌套章节的 .rf-body-inner 会把它裁掉。
      const title = document.createElement('span');
      title.className = 'rf-title';
      while (heading.firstChild) title.appendChild(heading.firstChild);
      heading.appendChild(title);

      const controls = document.createElement('div');
      controls.className = 'rf-controls';

      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'rf-toggle';
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', '折叠本节');
      toggle.title = '折叠 / 展开';
      toggle.innerHTML =
        '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
        '<path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" ' +
        'stroke-linecap="round" stroke-linejoin="round"/></svg>';

      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'rf-copy';
      copy.title = '复制本节全部内容';
      copy.setAttribute('aria-label', '复制本节');
      copy.innerHTML =
        '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">' +
        '<path d="M6 2.5h6a1 1 0 011 1v6M3.5 5h6a1 1 0 011 1v6a1 1 0 01-1 1h-6a1 1 0 01-1-1V6a1 1 0 011-1z" ' +
        'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';

      controls.append(toggle, copy);
      heading.appendChild(controls);

      toggle.addEventListener('click', (event) => {
        event.stopPropagation();
        this.toggle(section);
      });
      copy.addEventListener('click', (event) => {
        event.stopPropagation();
        this.copySection(section);
      });
      heading.addEventListener('dblclick', () => this.toggle(section));
    }

    /*
     * toggle 同步更新正文、按钮和目录，返回操作后是否折叠。
     * 省略 collapsed 时反转当前状态。批量操作传入 silent，最后只写一次存储。
     */

    toggle(section, collapsed, silent) {
      const next = typeof collapsed === 'boolean'
        ? collapsed
        : !section.classList.contains('is-collapsed');

      section.classList.toggle('is-collapsed', next);

      const button = section.querySelector('.rf-toggle');
      if (button) {
        button.setAttribute('aria-expanded', String(!next));
        button.setAttribute('aria-label', next ? '展开本节' : '折叠本节');
      }

      // 正文的开合会同步到目录。点目录箭头时只调用 collapseTocNode，正文保持原样。
      this.collapseTocNode(section, next, true);

      if (!silent) this.persist();
      return next;
    }

    expandAll() {
      this.sections.forEach((section) => this.toggle(section, false, true));
      this.persist();
    }

    collapseAll() {
      this.sections.forEach((section) => this.toggle(section, true, true));
      this.persist();
    }

    /** 按标题标签的级别展开。传 2 时 H1、H2 展开，H3 的标题可见，节内内容收起。 */
    expandToDepth(depth) {
      this.sections.forEach((section) => {
        this.toggle(section, Number(section.dataset.level) > depth, true);
      });
      this.persist();
    }

    /** 目录跳转、搜索和锚点定位都先调用 reveal。只展开目标和它的祖先，保留其他章节的状态。 */
    reveal(section) {
      let current = section;
      while (current && current !== this.root) {
        if (current.classList && current.classList.contains('rf-section')) {
          this.toggle(current, false, true);
        }
        current = current.parentElement;
      }
      this.persist();
    }

    /* 目录沿用正文的嵌套结构。每遇到一个章节，就为它创建一行和一份子列表。 */

    renderToc() {
      if (!this.tocRoot) return;
      this.tocRoot.textContent = '';
      const list = document.createElement('ul');
      list.className = 'rf-toc-list';
      this.tocRoot.appendChild(list);
      this.walkToc(this.root, list);
    }

    walkToc(host, list) {
      Array.from(host.children).forEach((child) => {
        if (!child.classList || !child.classList.contains('rf-section')) {
          // 普通包装元素也可能包含章节。继续向下找，并沿用当前列表，避免多出一层目录。
          if (child.children && child.children.length) this.walkToc(child, list);
          return;
        }
        const meta = this.meta.get(child);
        if (!meta) return;

        const li = document.createElement('li');
        li.className = 'rf-toc-item';
        li.dataset.level = String(meta.level);

        const row = document.createElement('div');
        row.className = 'rf-toc-row';

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'rf-toc-toggle';
        toggle.setAttribute('aria-expanded', 'true');
        toggle.setAttribute('aria-label', '折叠目录节点');
        toggle.innerHTML =
          '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">' +
          '<path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" ' +
          'stroke-linecap="round" stroke-linejoin="round"/></svg>';

        const link = document.createElement('a');
        link.className = 'rf-toc-link';
        link.href = `#${meta.heading.id}`;
        link.textContent = headingText(meta.heading);

        row.append(toggle, link);
        li.appendChild(row);

        const sublist = document.createElement('ul');
        sublist.className = 'rf-toc-sublist';
        li.appendChild(sublist);

        list.appendChild(li);
        this.tocNodes.set(child, { li, row, toggle, sublist });

        // 箭头只收放子目录，标题链接还会展开正文、定位并更新地址栏。
        toggle.addEventListener('click', (event) => {
          event.stopPropagation();
          this.collapseTocNode(child, !li.classList.contains('is-collapsed'));
        });

        link.addEventListener('click', (event) => {
          event.preventDefault();
          this.reveal(child);
          meta.heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
          history.replaceState(null, '', `#${meta.heading.id}`);
        });

        const inner = child.querySelector(':scope > .rf-body > .rf-body-inner');
        if (inner) this.walkToc(inner, sublist);

        if (sublist.children.length === 0) {
          sublist.remove();
          toggle.classList.add('is-leaf');
        }
      });
    }

    collapseTocNode(section, collapsed, silent) {
      const node = this.tocNodes.get(section);
      if (!node) return;
      node.li.classList.toggle('is-collapsed', collapsed);
      node.sublist.hidden = collapsed;
      node.toggle.setAttribute('aria-expanded', String(!collapsed));
      node.toggle.setAttribute('aria-label', collapsed ? '展开目录节点' : '折叠目录节点');
      if (!silent) this.persist();
    }

    /* 传入搜索框后，快捷键负责聚焦和清空。输入时何时调用 search 由接入页面决定。 */

    bindShortcuts() {
      this.keyHandler = (event) => {
        const mod = event.metaKey || event.ctrlKey;
        if (mod && event.key.toLowerCase() === 'f' && this.searchInput) {
          event.preventDefault();
          this.searchInput.focus();
          this.searchInput.select();
        }
        if (event.key === 'Escape' && document.activeElement === this.searchInput) {
          this.searchInput.value = '';
          this.clearSearch();
        }
      };
      document.addEventListener('keydown', this.keyHandler);
    }

    /** 替换正文前释放滚动观察器和键盘监听。已生成的章节仍在 DOM 中，由调用方替换。 */
    destroy() {
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
      if (this.keyHandler) {
        document.removeEventListener('keydown', this.keyHandler);
        this.keyHandler = null;
      }
      this.tocNodes.clear();
      this.sections = [];
      this.activeSection = null;
    }

    /**
     * 在每个文本节点中标出第一处匹配，忽略大小写，并展开命中所在的章节。
     * @param {string} term 搜索词，传空字符串可清除上次的高亮
     * @returns {number} 成功标记的文本节点数，同一节点中多次出现只计一次
     */
    search(term) {
      this.clearSearch();
      const query = (term || '').trim();
      if (!query) return 0;

      const walker = document.createTreeWalker(this.root, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          if (node.parentElement.closest('.rf-controls')) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });

      // 标记匹配项会拆分文本节点。先收集再修改，避免遍历时重新访问刚生成的节点。
      const batch = [];
      while (walker.nextNode()) batch.push(walker.currentNode);

      const needle = query.toLowerCase();
      let first = null;

      batch.forEach((node) => {
        const index = node.nodeValue.toLowerCase().indexOf(needle);
        if (index === -1) return;

        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + query.length);

        const mark = document.createElement('mark');
        mark.className = 'rf-hit';
        try {
          range.surroundContents(mark);
        } catch (error) {
          return; // 当前范围无法包进 mark 时，继续处理其余节点。
        }

        this.searchHits += 1;
        this.reveal(mark.closest('.rf-section') || this.root);
        if (!first) first = mark;
      });

      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return this.searchHits;
    }

    clearSearch() {
      this.root.querySelectorAll('mark.rf-hit').forEach((mark) => {
        const parent = mark.parentNode;
        if (!parent) return;
        while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
        parent.removeChild(mark);
        // 合并上次高亮拆开的文本，让下一次搜索可以匹配跨过原高亮边界的词。
        parent.normalize();
      });
      this.searchHits = 0;
    }

    /* 在屏幕外展开章节副本并移除按钮，再用 innerText 读取带换行的正文。原页面保留折叠状态。 */

    async copySection(section) {
      const clone = section.cloneNode(true);
      clone.classList.remove('is-collapsed');
      clone.querySelectorAll('.rf-controls').forEach((node) => node.remove());
      clone.style.cssText = 'position:fixed;left:-10000px;top:0;width:60ch;';
      document.body.appendChild(clone);
      const text = (clone.innerText || clone.textContent || '').trim();
      clone.remove();

      try {
        await navigator.clipboard.writeText(text);
        this.toast('已复制本节内容');
      } catch (error) {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.cssText = 'position:fixed;left:-10000px;top:0;';
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
          this.toast('已复制本节内容');
        } catch (fallbackError) {
          this.toast('复制失败，请手动选择');
        }
        area.remove();
      }
    }

    toast(message) {
      let el = document.querySelector('.rf-toast');
      if (!el) {
        el = document.createElement('div');
        el.className = 'rf-toast';
        document.body.appendChild(el);
      }
      el.textContent = message;
      el.classList.add('is-visible');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => el.classList.remove('is-visible'), 1600);
    }

    /* 用“父标题 / 子标题”定位章节。插入其他章节可能改变自动生成的 id，同一路径下重名仍会冲突。 */

    pathOf(section) {
      const names = [];
      let current = section;
      while (current && current !== this.root) {
        if (current.classList && current.classList.contains('rf-section')) {
          const meta = this.meta.get(current);
          if (meta) names.unshift(headingText(meta.heading));
        }
        current = current.parentElement;
      }
      return names.join(' / ');
    }

    persist() {
      if (!this.persistEnabled) return;
      try {
        const collapsed = this.sections
          .filter((section) => section.classList.contains('is-collapsed'))
          .map((section) => this.pathOf(section));

        // 用户可以只收起目录分支，因此正文和目录各存一份折叠路径。
        const tocCollapsed = [];
        this.tocNodes.forEach((node, section) => {
          if (node.li.classList.contains('is-collapsed')) tocCollapsed.push(this.pathOf(section));
        });

        localStorage.setItem(this.storageKey, JSON.stringify({ collapsed, tocCollapsed }));
      } catch (error) {
        /* 浏览器拒绝写入时，本次折叠仍然生效，只是刷新后无法靠这次写入恢复。 */
      }
    }

    restore() {
      if (!this.persistEnabled) return;
      let saved = null;
      try {
        saved = JSON.parse(localStorage.getItem(this.storageKey) || 'null');
      } catch (error) {
        saved = null;
      }
      if (!saved) return;

      // 按当前文档重新建立索引，跳过旧记录中已经删除或改名的章节。
      const byPath = new Map();
      this.sections.forEach((section) => byPath.set(this.pathOf(section), section));

      (saved.collapsed || []).forEach((path) => {
        const section = byPath.get(path);
        if (section) this.toggle(section, true, true);
      });
      (saved.tocCollapsed || []).forEach((path) => {
        const section = byPath.get(path);
        if (section) this.collapseTocNode(section, true, true);
      });
    }

    reset() {
      try {
        localStorage.removeItem(this.storageKey);
      } catch (error) {
        /* 即使存储不可用，下面的 expandAll 仍能重置当前视图。 */
      }
      this.expandAll();
    }

    /* 观察进入视口指定区域的标题，再通过 section 找到要高亮的目录行。 */

    watchScroll() {
      if (!('IntersectionObserver' in window)) return;
      this.observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const section = entry.target.closest('.rf-section');
          if (section) this.setActive(section);
        });
      }, { rootMargin: '-14% 0px -72% 0px', threshold: 0 });

      this.sections.forEach((section) => {
        const meta = this.meta.get(section);
        if (meta) this.observer.observe(meta.heading);
      });
    }

    setActive(section) {
      if (this.activeSection === section) return;

      if (this.activeSection) {
        const previous = this.tocNodes.get(this.activeSection);
        if (previous) previous.row.classList.remove('is-active');
      }
      this.activeSection = section;

      const node = this.tocNodes.get(section);
      if (!node) return;
      node.row.classList.add('is-active');

      // 逐层打开当前条目的父目录，露出高亮行。这次自动展开不会立即写入存储。
      let current = section.parentElement;
      while (current && current !== this.root) {
        if (current.classList && current.classList.contains('rf-section')) {
          this.collapseTocNode(current, false, true);
        }
        current = current.parentElement;
      }
    }
  }

  global.FoldingReader = FoldingReader;
})(window);
