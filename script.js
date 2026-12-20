// Minimal progressive-enhancement helper (zero dependencies, zero runtime overhead)
const copyTimers = new WeakMap();

document.addEventListener('click', (event) => {
  const btn = event.target instanceof Element ? event.target.closest('[data-copy], [data-copy-user]') : null;
  if (!btn) return;

  let text = btn.getAttribute('data-copy');
  if (!text) {
    const user = btn.getAttribute('data-copy-user');
    const domain = btn.getAttribute('data-copy-domain');
    if (user && domain) {
      text = `${user}@${domain}`;
    }
  }
  if (!text) return;

  const labelEl = btn.querySelector('.btn-copy__label') || btn;
  if (!btn.dataset.originalLabel) {
    btn.dataset.originalLabel = labelEl.textContent || 'Copy';
  }
  const original = btn.dataset.originalLabel;

  const markCopied = () => {
    const prevTimer = copyTimers.get(btn);
    if (prevTimer) {
      window.clearTimeout(prevTimer);
    }

    labelEl.textContent = 'Copied';
    btn.classList.add('is-copied');

    const timer = window.setTimeout(() => {
      labelEl.textContent = original;
      btn.classList.remove('is-copied');
      copyTimers.delete(btn);
    }, 1800);
    copyTimers.set(btn, timer);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(markCopied).catch(() => {});
  } else {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'absolute';
    temp.style.left = '-9999px';
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand('copy');
      markCopied();
    } catch {
      // Ignore fallback copy failure
    }
    document.body.removeChild(temp);
  }
});
