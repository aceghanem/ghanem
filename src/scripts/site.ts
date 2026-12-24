/**
 * Lightweight progressive-enhancement script for:
 * 1. Responsive single-nav popover measurement (Modern Web Guidance navbar)
 * 2. Light/Dark <meta name="color-scheme"> toggle + cross-tab sync
 * 3. One-click Copy Email / BibTeX / Code + floating status toast
 * 4. Client-side filter pills for Parametric Table, Publications, and Notes
 * 5. Native <dialog closedby="any"> Pagefind command palette (Cmd/Ctrl+K)
 *    with automatic static /search-index.json fallback
 * 6. Technical Note code block headers, TOC scroll-spy, and on-demand Mermaid rendering
 */

// Conditionally polyfill Popover API only when native support is absent
if (typeof HTMLElement !== 'undefined' && !Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('@oddbird/popover-polyfill');
}

/* --------------------------------------------------------------------------
   1. Toast & Clipboard Helpers
   -------------------------------------------------------------------------- */
let toastEl: HTMLDivElement | null = null;
let toastTimer: number | null = null;
const copyResetTimers = new WeakMap<Element, number>();

function showToast(message: string) {
  if (!toastEl || !toastEl.isConnected) {
    toastEl = document.createElement('div');
    toastEl.className = 'copy-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = message;
  if (toastTimer) window.clearTimeout(toastTimer);
  void toastEl.offsetWidth;
  toastEl.classList.add('is-visible');
  toastTimer = window.setTimeout(() => {
    toastEl?.classList.remove('is-visible');
    toastTimer = null;
  }, 2100);
}

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  ta.style.insetInlineStart = '-9999px';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

document.addEventListener('click', async (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;

  const btn = target.closest<HTMLElement>('[data-copy], [data-copy-user]');
  if (!btn) return;

  let payload = btn.getAttribute('data-copy') ?? '';
  const isEmail = !payload && btn.hasAttribute('data-copy-user');
  if (!payload && isEmail) {
    const user = btn.getAttribute('data-copy-user');
    const domain = btn.getAttribute('data-copy-domain');
    if (user && domain) payload = `${user}@${domain}`;
  }
  if (!payload) return;

  const ok = await copyText(payload);
  if (!ok) return;

  const labelEl = btn.querySelector<HTMLElement>('[data-copy-label]') ?? btn;
  if (!btn.dataset.originalLabel) {
    btn.dataset.originalLabel = labelEl.textContent ?? 'Copy';
  }

  const prev = copyResetTimers.get(btn);
  if (prev) window.clearTimeout(prev);

  labelEl.textContent = 'Copied';
  btn.classList.add('is-copied');
  showToast(btn.getAttribute('data-copy-toast') || 'Copied to clipboard');

  const timer = window.setTimeout(() => {
    labelEl.textContent = btn.dataset.originalLabel || 'Copy';
    btn.classList.remove('is-copied');
    copyResetTimers.delete(btn);
  }, 1700);
  copyResetTimers.set(btn, timer);
});

/* --------------------------------------------------------------------------
   2. Color Scheme Toggle (<meta name="color-scheme"> + localStorage sync)
   -------------------------------------------------------------------------- */
const THEME_KEY = 'color-scheme';

function getThemeMeta(): HTMLMetaElement | null {
  return document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
}

function getEffectiveScheme(): 'light' | 'dark' {
  const meta = getThemeMeta();
  const content = meta?.content;
  if (content === 'dark') return 'dark';
  if (content === 'light') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyScheme(scheme: 'light' | 'dark') {
  const meta = getThemeMeta();
  if (meta) {
    meta.content = scheme;
  }
  try {
    window.localStorage.setItem(THEME_KEY, scheme);
  } catch {
    // Ignore restricted storage errors
  }
  window.dispatchEvent(new CustomEvent('themechange', { detail: { scheme } }));
}

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target?.closest('[data-theme-toggle]')) return;
  const current = getEffectiveScheme();
  applyScheme(current === 'dark' ? 'light' : 'dark');
});

window.addEventListener('storage', (event) => {
  if (event.key !== THEME_KEY) return;
  const meta = getThemeMeta();
  if (!meta) return;
  const val = event.newValue === 'dark' || event.newValue === 'light' ? event.newValue : 'light';
  meta.content = val;
  window.dispatchEvent(new CustomEvent('themechange', { detail: { scheme: val } }));
});

/* --------------------------------------------------------------------------
   3. Responsive Single-Landmark Header Measurement (Modern Web Guidance)
   -------------------------------------------------------------------------- */
function initResponsiveHeader() {
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  const inner = document.querySelector<HTMLElement>('[data-header-inner]');
  const menu = document.querySelector<HTMLElement>('[data-site-menu]');
  if (!header || !inner || !menu) return;

  let lastCollapsedWidth = 0;

  const measure = () => {
    const wasOpen =
      menu.hasAttribute('popover') &&
      (menu.matches(':popover-open') || menu.classList.contains(':popover-open'));

    header.classList.add('is-measuring');
    header.classList.add('is-wide');
    menu.removeAttribute('popover');

    const fits = inner.scrollWidth <= inner.clientWidth + 1;

    if (!fits) {
      header.classList.remove('is-wide');
      menu.setAttribute('popover', 'auto');
      lastCollapsedWidth = header.clientWidth;
      if (wasOpen && typeof menu.showPopover === 'function') {
        try {
          menu.showPopover();
        } catch {
          // Ignore if already open
        }
      }
    }

    window.requestAnimationFrame(() => {
      header.classList.remove('is-measuring');
    });
  };

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => {
      const isWide = header.classList.contains('is-wide');
      if (isWide || header.clientWidth > lastCollapsedWidth) {
        measure();
      }
    });
    ro.observe(header);
    ro.observe(menu);
  }

  measure();
  if (document.fonts?.ready) {
    document.fonts.ready.then(measure);
  }
}

initResponsiveHeader();

/* --------------------------------------------------------------------------
   4. Generic Filter Pills ([data-filter-scope])
   -------------------------------------------------------------------------- */
document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const btn = target?.closest<HTMLButtonElement>('[data-filter-btn]');
  if (!btn) return;

  const scope = btn.closest<HTMLElement>('[data-filter-scope]');
  if (!scope) return;

  const filter = (btn.getAttribute('data-filter-btn') || 'all').toLowerCase();

  scope.querySelectorAll<HTMLButtonElement>('[data-filter-btn]').forEach((b) => {
    const active = b === btn;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });

  scope.querySelectorAll<HTMLElement>('[data-filter-item]').forEach((item) => {
    const raw = (item.getAttribute('data-filter-item') || '').toLowerCase();
    const tokens = raw.split(/[\s,]+/).filter(Boolean);
    const match = filter === 'all' || tokens.includes(filter);
    item.hidden = !match;
  });
});

/* --------------------------------------------------------------------------
   5. Technical Note Enhancements (Code Block Copy Bars, TOC Spy, On-Demand Mermaid)
   -------------------------------------------------------------------------- */
function initNoteEnhancements() {
  const prose = document.querySelector<HTMLElement>('[data-note-prose]');
  if (!prose) return;

  // Wrap Shiki code blocks with language badge + one-click Copy button
  const langNames: Record<string, string> = {
    veriloga: 'VERILOG-A',
    'verilog-a': 'VERILOG-A',
    'system-verilog': 'SYSTEMVERILOG',
    systemverilog: 'SYSTEMVERILOG',
    scheme: 'SKILL / OCEAN',
    ocean: 'OCEAN / SKILL',
    skill: 'SKILL',
    spice: 'SPICE',
    python: 'PYTHON',
  };

  prose.querySelectorAll<HTMLElement>('pre.astro-code').forEach((pre) => {
    if (pre.parentElement?.classList.contains('code-shell')) return;
    const rawLang = (pre.getAttribute('data-language') || 'code').toLowerCase();
    const langLabel = langNames[rawLang] || rawLang.toUpperCase();
    const codeText = pre.textContent || '';

    const shell = document.createElement('div');
    shell.className = 'code-shell';

    const bar = document.createElement('div');
    bar.className = 'code-shell__bar';

    const langSpan = document.createElement('span');
    langSpan.textContent = langLabel;

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'chip-action';
    copyBtn.setAttribute('data-copy', codeText);
    copyBtn.setAttribute('data-copy-toast', `${langLabel} snippet copied`);
    const label = document.createElement('span');
    label.setAttribute('data-copy-label', '');
    label.textContent = 'Copy';
    copyBtn.appendChild(label);

    bar.appendChild(langSpan);
    bar.appendChild(copyBtn);

    pre.parentNode?.insertBefore(shell, pre);
    shell.appendChild(bar);
    shell.appendChild(pre);
  });

  // Scroll-spy active heading in sticky desktop TOC
  const tocLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[data-toc-list] a')
  );
  const headingEls = tocLinks
    .map((a) => document.getElementById(a.getAttribute('href')?.slice(1) || ''))
    .filter((el): el is HTMLElement => Boolean(el));

  if (tocLinks.length > 0 && headingEls.length > 0 && 'IntersectionObserver' in window) {
    const setActive = (id: string) => {
      tocLinks.forEach((a) => {
        a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) {
          setActive(visible.target.id);
        }
      },
      { rootMargin: '-12% 0px -75% 0px', threshold: 0 }
    );

    headingEls.forEach((el) => observer.observe(el));
    setActive(headingEls[0].id);
  }

  // Dynamically load Mermaid ONLY if this note actually contains ```mermaid diagrams
  const mermaidNodes = Array.from(
    prose.querySelectorAll<HTMLElement>('[data-mermaid-source]')
  );
  if (mermaidNodes.length > 0) {
    const renderMermaid = async () => {
      const { default: mermaid } = await import('mermaid');
      const isDark = getEffectiveScheme() === 'dark';

      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        flowchart: {
          useMaxWidth: true,
          htmlLabels: true,
          curve: 'basis',
          nodeSpacing: 28,
          rankSpacing: 38,
          padding: 12,
        },
        themeVariables: isDark
          ? {
              darkMode: true,
              background: '#1a1a18',
              primaryColor: '#22221f',
              primaryTextColor: '#f2f1ed',
              primaryBorderColor: '#45433c',
              lineColor: '#ff6b35',
              secondaryColor: '#1a1a18',
              tertiaryColor: '#22221f',
              fontFamily: 'IBM Plex Mono, monospace',
              fontSize: '13px',
            }
          : {
              darkMode: false,
              background: '#fdfdfb',
              primaryColor: '#f1efe8',
              primaryTextColor: '#1a1917',
              primaryBorderColor: '#c8c3b8',
              lineColor: '#d73f09',
              secondaryColor: '#fdfdfb',
              tertiaryColor: '#f7f6f2',
              fontFamily: 'IBM Plex Mono, monospace',
              fontSize: '13px',
            },
      });

      for (let i = 0; i < mermaidNodes.length; i++) {
        const node = mermaidNodes[i];
        const src = node.getAttribute('data-mermaid-source') || '';
        try {
          const { svg } = await mermaid.render(`mermaid-diag-${Date.now()}-${i}`, src);
          const stage = node.parentElement;
          if (stage) {
            stage.querySelectorAll(':scope > .mermaid-svg').forEach((el) => el.remove());
            const holder = document.createElement('div');
            holder.className = 'mermaid-svg';
            holder.innerHTML = svg;
            const svgEl = holder.querySelector('svg');
            if (svgEl) {
              svgEl.removeAttribute('height');
              svgEl.style.maxWidth = '520px';
              svgEl.style.width = '100%';
            }
            node.style.display = 'none';
            stage.appendChild(holder);
          }
        } catch {
          node.style.display = 'block';
        }
      }
    };

    void renderMermaid();
    window.addEventListener('themechange', () => {
      void renderMermaid();
    });
  }
}

initNoteEnhancements();

/* --------------------------------------------------------------------------
   6. Native <dialog closedby="any"> Pagefind Command Palette (Cmd/Ctrl+K)
      with resilient static /search-index.json fallback
   -------------------------------------------------------------------------- */
interface PagefindHitData {
  url: string;
  excerpt: string;
  meta?: { title?: string };
}

interface PagefindModule {
  init?: () => Promise<void>;
  search: (query: string) => Promise<{
    results: Array<{ data: () => Promise<PagefindHitData> }>;
  }>;
}

interface StaticSearchDoc {
  url: string;
  title: string;
  section: string;
  excerpt: string;
  searchText: string;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function initSearchDialog() {
  const dialog = document.getElementById('search-dialog') as HTMLDialogElement | null;
  const input = document.getElementById('search-dialog-input') as HTMLInputElement | null;
  const status = document.getElementById('search-dialog-status');
  const resultsList = document.getElementById('search-dialog-results');
  if (!dialog || !input || !status || !resultsList) return;

  let pagefind: PagefindModule | null = null;
  let pagefindTried = false;
  let staticDocs: StaticSearchDoc[] | null = null;
  let debounceTimer: number | null = null;
  let activeQueryId = 0;

  // Fallback for browsers without native <dialog closedby="any"> (Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e)) dialog.close();
    });
  }

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });

  async function ensurePagefind(): Promise<PagefindModule | null> {
    if (pagefind) return pagefind;
    if (pagefindTried) return null;
    pagefindTried = true;
    try {
      const url = `${window.location.origin}/pagefind/pagefind.js`;
      const mod = (await import(/* @vite-ignore */ url)) as PagefindModule;
      if (typeof mod.init === 'function') {
        await mod.init();
      }
      pagefind = mod;
      return mod;
    } catch {
      return null;
    }
  }

  async function ensureStaticIndex(): Promise<StaticSearchDoc[]> {
    if (staticDocs) return staticDocs;
    try {
      const res = await fetch('/search-index.json');
      if (!res.ok) return [];
      staticDocs = (await res.json()) as StaticSearchDoc[];
      return staticDocs;
    } catch {
      return [];
    }
  }

  function openSearch() {
    if (dialog.open) return;
    dialog.showModal();
    input.focus();
    input.select();
    void ensurePagefind();
  }

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('[data-open-search]')) {
      openSearch();
    }
  });

  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) {
        dialog.close();
      } else {
        openSearch();
      }
    }
  });

  function renderHighlightedText(container: HTMLElement, text: string, terms: string[]) {
    if (terms.length === 0) {
      container.textContent = text;
      return;
    }
    const regex = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
    const parts = text.split(regex);
    for (const part of parts) {
      if (!part) continue;
      if (terms.some((t) => part.toLowerCase() === t)) {
        const mark = document.createElement('mark');
        mark.textContent = part;
        container.appendChild(mark);
      } else {
        container.appendChild(document.createTextNode(part));
      }
    }
  }

  async function runSearch(query: string) {
    const q = query.trim();
    resultsList.textContent = '';

    if (!q) {
      status.textContent = 'Type to search across technical notes, publications, and IC designs.';
      return;
    }

    const qId = ++activeQueryId;
    status.textContent = 'Searching...';

    const pf = await ensurePagefind();
    if (qId !== activeQueryId) return;

    if (pf) {
      const search = await pf.search(q);
      if (qId !== activeQueryId) return;

      const top = search.results.slice(0, 8);
      if (top.length === 0) {
        status.textContent = `No matches found for "${q}".`;
        return;
      }

      const items = await Promise.all(top.map((r) => r.data()));
      if (qId !== activeQueryId) return;

      status.textContent = `${search.results.length} result${search.results.length === 1 ? '' : 's'}`;

      for (const item of items) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.className = 'search-result__link';
        a.href = item.url;
        a.addEventListener('click', () => dialog.close());

        const title = document.createElement('span');
        title.className = 'search-result__title';
        title.textContent = item.meta?.title || item.url;

        const excerpt = document.createElement('span');
        excerpt.className = 'search-result__excerpt';
        excerpt.innerHTML = item.excerpt;

        a.appendChild(title);
        a.appendChild(excerpt);
        li.appendChild(a);
        resultsList.appendChild(li);
      }
      return;
    }

    // Resilient fallback using static /search-index.json
    const docs = await ensureStaticIndex();
    if (qId !== activeQueryId) return;

    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = docs.filter((doc) => terms.every((t) => doc.searchText.includes(t)));

    if (hits.length === 0) {
      status.textContent = `No matches found for "${q}".`;
      return;
    }

    status.textContent = `${hits.length} result${hits.length === 1 ? '' : 's'}`;

    for (const hit of hits.slice(0, 8)) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'search-result__link';
      a.href = hit.url;
      a.addEventListener('click', () => dialog.close());

      const title = document.createElement('span');
      title.className = 'search-result__title';
      title.textContent = `${hit.title} (${hit.section})`;

      const excerpt = document.createElement('span');
      excerpt.className = 'search-result__excerpt';
      renderHighlightedText(excerpt, hit.excerpt, terms);

      a.appendChild(title);
      a.appendChild(excerpt);
      li.appendChild(a);
      resultsList.appendChild(li);
    }
  }

  input.addEventListener('input', () => {
    if (debounceTimer) window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      void runSearch(input.value);
    }, 120);
  });
}

initSearchDialog();
