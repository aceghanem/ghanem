// Minimal progressive-enhancement helper (zero dependencies, zero runtime overhead)
document.addEventListener('click', (event) => {
  const btn = event.target instanceof Element ? event.target.closest('[data-copy]') : null;
  if (!btn) return;

  const text = btn.getAttribute('data-copy');
  if (!text) return;

  const original = btn.textContent || 'Copy';
  const markCopied = () => {
    btn.textContent = 'Copied';
    btn.classList.add('is-copied');
    window.setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove('is-copied');
    }, 1800);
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
