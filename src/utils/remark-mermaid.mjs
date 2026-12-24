/**
 * Lightweight remark plugin that converts ```mermaid fenced code blocks into
 * semantic HTML containers before Shiki runs. Pages without Mermaid fences
 * ship zero Mermaid JavaScript.
 */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function visit(node) {
  if (!node || !Array.isArray(node.children)) return;
  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (child && child.type === 'code' && child.lang === 'mermaid') {
      const source = child.value || '';
      const captionMatch = (child.meta || '').match(/caption="([^"]+)"/);
      const caption = captionMatch ? captionMatch[1] : '';
      const encoded = escapeHtml(source);
      const captionHtml = caption
        ? `<figcaption class="figure-caption">${escapeHtml(caption)}</figcaption>`
        : '';

      node.children[i] = {
        type: 'html',
        value:
          `<figure class="diagram-figure" data-mermaid-figure>` +
          `<div class="diagram-figure__stage">` +
          `<pre class="mermaid" data-mermaid-source="${encoded}">${encoded}</pre>` +
          `</div>` +
          `${captionHtml}` +
          `</figure>`,
      };
    } else {
      visit(child);
    }
  }
}

export function remarkMermaid() {
  return (tree) => {
    visit(tree);
  };
}
