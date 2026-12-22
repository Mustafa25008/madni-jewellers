type Part = { text: string; href?: string };

// Keep the original text in storage. Only render links on explicit web addresses.
const address = /(?<![\p{L}\p{N}_@./:])(?:https?:\/\/|www\.)[^\s<>"“”‘’]+/giu;

export function messageParts(message: string): Part[] {
  const parts: Part[] = [];
  let cursor = 0;
  for (const match of message.matchAll(address)) {
    let text = match[0].replace(/[.,!?;:'،۔؟…]+$/u, "");
    // Keep balanced brackets in paths, but leave surrounding punctuation outside.
    for (const [open, close] of [["(", ")"], ["[", "]"], ["{", "}"]]) {
      let extra = text.split(close).length - text.split(open).length;
      while (extra-- > 0 && text.endsWith(close)) text = text.slice(0, -1);
    }
    if (/[\\\u202a-\u202e\u2066-\u2069]/u.test(text)) continue;
    let url: URL;
    try {
      url = new URL(/^www\./i.test(text) ? "https://" + text : text);
    } catch {
      continue;
    }
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) continue;
    if (match.index > cursor) parts.push({ text: message.slice(cursor, match.index) });
    parts.push({ text, href: url.href });
    cursor = match.index + text.length;
  }
  if (cursor < message.length) parts.push({ text: message.slice(cursor) });
  return parts;
}
