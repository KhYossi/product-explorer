import { AttributeFieldType } from "../enums/attribute";

export function formatCell(val: unknown): string {
  if (val == null) return "";
  if (Array.isArray(val)) return val.map((v) => String(v)).join(", ");
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if ("value" in obj || "unit" in obj) {
      const v = obj.value ?? "";
      const u = obj.unit ?? "";
      return String(v) + (u ? ` ${String(u)}` : "");
    }
    try {
      return JSON.stringify(val);
    } catch {
      return String(val as unknown as string);
    }
  }
  return String(val);
}

// Very small allowlist-based HTML sanitizer for rendering user-provided rich text safely
export function sanitizeHtml(input: string): string {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(input, "text/html");

    // Remove outright dangerous elements
    doc
      .querySelectorAll("script, style, iframe, object, embed, link, meta")
      .forEach((el) => el.remove());

    const allowedTags = new Set(["b", "i", "em", "strong", "u", "br", "p", "ul", "ol", "li", "a", "span", "div"]);
    const allowedAttrs: Record<string, Set<string>> = {
      a: new Set(["href", "title", "target", "rel"]),
    };

    doc.body.querySelectorAll("*").forEach((el) => {
      const tag = el.tagName.toLowerCase();
      if (!allowedTags.has(tag)) {
        const text = doc.createTextNode(el.textContent || "");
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
        if (tag === "a" && attr.name === "href") {
          try {
            const url = new URL(attr.value, window.location.origin);
            const proto = url.protocol.toLowerCase();
            if (proto !== "http:" && proto !== "https:") {
              el.removeAttribute("href");
            }
          } catch {
            el.removeAttribute("href");
          }
        }
        if (tag === "a" && attr.name === "target") {
          if (attr.value === "_blank") {
            el.setAttribute("rel", "noopener noreferrer");
          } else if (attr.value !== "_self") {
            el.removeAttribute("target");
          }
        }
      }
    });

    return doc.body.innerHTML;
  } catch {
    // If anything goes wrong, fall back to plain text
    const div = document.createElement("div");
    div.textContent = input;
    return div.innerHTML;
  }
}

export { AttributeFieldType };
