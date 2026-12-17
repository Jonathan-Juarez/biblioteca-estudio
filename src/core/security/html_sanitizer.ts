const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'em', 'b', 'i', 'u', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'a', 'span', 'div', 'hr',
]);
const DROP_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'template', 'svg', 'math', 'noscript']);

function isSafeHref(value: string): boolean {
  if (value.startsWith('#')) return true;
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeNode(node: Node): void {
  if (!(node instanceof Element)) return;
  const tag = node.tagName.toLowerCase();
  if (DROP_TAGS.has(tag)) {
    node.remove();
    return;
  }
  if (!ALLOWED_TAGS.has(tag)) {
    Array.from(node.childNodes).forEach(sanitizeNode);
    node.replaceWith(...Array.from(node.childNodes));
    return;
  }
  for (const attribute of Array.from(node.attributes)) {
    const name = attribute.name.toLowerCase();
    if (name === 'class' || name === 'data-ref') continue;
    if (tag === 'a' && name === 'href' && isSafeHref(attribute.value)) continue;
    node.removeAttribute(attribute.name);
  }
  for (const child of Array.from(node.childNodes)) sanitizeNode(child);
}

export function sanitizeHtml(html: string): string {
  const document = new DOMParser().parseFromString(html, 'text/html');
  for (const child of Array.from(document.body.childNodes)) sanitizeNode(child);
  return document.body.innerHTML;
}
