import { AttributeFieldType } from '../enums/attribute';

export function formatCell(val: unknown, type?: AttributeFieldType): string {
  if (val === null || val === undefined) {
    return '';
  }

  // Handle array values (e.g., MULTI_SELECT)
  if (Array.isArray(val)) {
    return val.map(v => String(v)).join(', ');
  }

  // Handle object values (e.g., MEASURE with value/unit)
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if ('value' in obj || 'unit' in obj) {
      const v = obj.value ?? '';
      const u = obj.unit ?? '';
      return String(v) + (u ? ` ${String(u)}` : '');
    }
    try {
      return JSON.stringify(val);
    } catch {
      return String(val as unknown as string);
    }
  }

  const strVal = String(val);

  // Type-specific formatting
  if (type) {
    switch (type) {
      case AttributeFieldType.DATE:
        try {
          // Handle both numeric timestamps and string dates
          const date = typeof val === 'number' ? new Date(val) : new Date(strVal);
          if (isNaN(date.getTime())) {
            return strVal;
          }
          return date.toISOString().split('T')[0]; // YYYY-MM-DD
        } catch {
          return strVal;
        }

      case AttributeFieldType.DATETIME:
        try {
          // Handle both numeric timestamps and string dates
          const date = typeof val === 'number' ? new Date(val) : new Date(strVal);
          if (isNaN(date.getTime())) {
            return strVal;
          }
          return date.toISOString().replace(/[TZ]/g, ' '); // YYYY-MM-DD HH:mm:ss.sss
        } catch {
          return strVal;
        }

      case AttributeFieldType.NUMBER:
        const num = parseFloat(strVal);
        return isNaN(num) ? strVal : num.toLocaleString();

      case AttributeFieldType.PRICE:
        const price = parseFloat(strVal);
        return isNaN(price)
          ? strVal
          : new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
            }).format(price);

      case AttributeFieldType.URL:
        // Return as-is, will be handled in the table component
        return strVal;

      case AttributeFieldType.LONG_TEXT:
        // Truncate long text for table display
        return strVal.length > 100 ? strVal.substring(0, 100) + '...' : strVal;

      default:
        return strVal;
    }
  }

  return strVal;
}

// Very small allowlist-based HTML sanitizer for rendering user-provided rich text safely
export function sanitizeHtml(input: string): string {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(input, 'text/html');

    // Remove outright dangerous elements
    doc
      .querySelectorAll('script, style, iframe, object, embed, link, meta')
      .forEach(el => el.remove());

    const allowedTags = new Set([
      // Basic formatting
      'b',
      'i',
      'em',
      'strong',
      'u',
      's',
      'sub',
      'sup',
      'small',
      'mark',
      // Structure
      'br',
      'p',
      'div',
      'span',
      'blockquote',
      'hr',
      // Headers
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
      // Lists
      'ul',
      'ol',
      'li',
      'dl',
      'dt',
      'dd',
      // Tables
      'table',
      'thead',
      'tbody',
      'tfoot',
      'tr',
      'td',
      'th',
      'caption',
      // Links and media
      'a',
      'img',
      // Code
      'code',
      'pre',
      'kbd',
      'samp',
    ]);
    const allowedAttrs: Record<string, Set<string>> = {
      a: new Set(['href', 'title', 'target', 'rel']),
      img: new Set(['src', 'alt', 'title', 'width', 'height']),
      table: new Set(['class']),
      td: new Set(['colspan', 'rowspan']),
      th: new Set(['colspan', 'rowspan', 'scope']),
    };

    doc.body.querySelectorAll('*').forEach(el => {
      const tag = el.tagName.toLowerCase();
      if (!allowedTags.has(tag)) {
        const text = doc.createTextNode(el.textContent || '');
        el.replaceWith(text);
        return;
      }
      // strip disallowed attributes
      for (const attr of Array.from(el.attributes)) {
        const isAllowed = allowedAttrs[tag]?.has(attr.name) ?? false;
        if (!isAllowed) {
          el.removeAttribute(attr.name);
          continue;
        }

        // Sanitize href attributes
        if (tag === 'a' && attr.name === 'href') {
          try {
            const url = new URL(attr.value, window.location.origin);
            const proto = url.protocol.toLowerCase();
            if (proto !== 'http:' && proto !== 'https:') {
              el.removeAttribute('href');
            }
          } catch {
            el.removeAttribute('href');
          }
        }

        // Sanitize target attributes for links
        if (tag === 'a' && attr.name === 'target') {
          if (attr.value === '_blank') {
            el.setAttribute('rel', 'noopener noreferrer');
          } else if (attr.value !== '_self') {
            el.removeAttribute('target');
          }
        }

        // Sanitize image src attributes
        if (tag === 'img' && attr.name === 'src') {
          try {
            const url = new URL(attr.value, window.location.origin);
            const proto = url.protocol.toLowerCase();
            if (proto !== 'http:' && proto !== 'https:' && proto !== 'data:') {
              el.removeAttribute('src');
            }
            // Add max dimensions for images in tables
            el.setAttribute('style', 'max-width: 200px; max-height: 100px; height: auto;');
          } catch {
            el.removeAttribute('src');
          }
        }
      }
    });

    return doc.body.innerHTML;
  } catch {
    // If anything goes wrong, fall back to plain text
    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML;
  }
}

export { AttributeFieldType };
