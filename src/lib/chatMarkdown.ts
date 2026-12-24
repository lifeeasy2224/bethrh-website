// Parses the small subset of Markdown that the AI Coach emits (headings,
// bullet and numbered lists, bold, italic, inline code, links, rules,
// quotes, code fences) into plain data. Rendering happens in
// components/ChatMarkdown.tsx with React elements only: nothing here is
// ever injected as HTML, so model output cannot run script or add markup.
// It runs at display time, so stored conversations render the same way.

export type Inline =
  | { type: 'text'; text: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'em'; children: Inline[] }
  | { type: 'code'; text: string }
  | { type: 'link'; href: string; children: Inline[] };

export interface ListItem {
  ordered: boolean;
  marker: string;
  level: number;
  lines: string[];
}

export type Block =
  | { type: 'paragraph'; lines: string[] }
  | { type: 'heading'; level: number; text: string }
  | { type: 'list'; items: ListItem[] }
  | { type: 'quote'; lines: string[] }
  | { type: 'code'; text: string }
  | { type: 'rule' };

const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const RULE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const BULLET = /^(\s*)[-*+•●▪◦]\s+(.*)$/;
const NUMBERED = /^(\s*)([0-9٠-٩]{1,3})[.)\-]\s+(.*)$/;
const QUOTE = /^\s{0,3}>\s?(.*)$/;
const FENCE = /^\s{0,3}(```|~~~)/;

function indentLevel(ws: string): number {
  const width = ws.replace(/\t/g, '    ').length;
  return Math.min(3, Math.floor(width / 2));
}

export function parseBlocks(source: string): Block[] {
  const lines = (source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let current: Block | null = null;

  const close = () => {
    if (current) blocks.push(current);
    current = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const fence = line.match(FENCE);
    if (fence) {
      close();
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) {
        body.push(lines[i]);
        i++;
      }
      blocks.push({ type: 'code', text: body.join('\n') });
      continue;
    }

    if (!line.trim()) {
      close();
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      close();
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2] });
      continue;
    }

    if (RULE.test(line)) {
      close();
      blocks.push({ type: 'rule' });
      continue;
    }

    const bullet = line.match(BULLET);
    const numbered = bullet ? null : line.match(NUMBERED);
    if (bullet || numbered) {
      const item: ListItem = bullet
        ? { ordered: false, marker: '•', level: indentLevel(bullet[1]), lines: [bullet[2]] }
        : { ordered: true, marker: `${numbered![2]}.`, level: indentLevel(numbered![1]), lines: [numbered![3]] };
      if (current?.type === 'list') {
        current.items.push(item);
      } else {
        close();
        current = { type: 'list', items: [item] };
      }
      continue;
    }

    const quote = line.match(QUOTE);
    if (quote) {
      if (current?.type === 'quote') {
        current.lines.push(quote[1]);
      } else {
        close();
        current = { type: 'quote', lines: [quote[1]] };
      }
      continue;
    }

    // A plain line right under a list item continues that item.
    if (current?.type === 'list') {
      current.items[current.items.length - 1].lines.push(line.trim());
      continue;
    }

    if (current?.type === 'paragraph') {
      current.lines.push(line.trim());
    } else {
      close();
      current = { type: 'paragraph', lines: [line.trim()] };
    }
  }
  close();
  return blocks;
}

// Order matters: code first (its content is literal), then bold-italic,
// links, bold, and italic last, so "**x**" is never read as two italics.
const INLINE =
  /`([^`\n]+)`|\*\*\*(?=\S)([^\n]*?\S)\*\*\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|\*\*(?=\S)([^\n]*?\S)\*\*|__(?=\S)([^\n]*?\S)__|\*(?=[^\s*])([^*\n]*?[^\s*])\*/;

// Leftover markers (an unclosed "**" while a reply is still streaming, or a
// stray pair the model left) are dropped rather than shown.
function cleanText(text: string): string {
  return text.replace(/\*\*+/g, '').replace(/__+/g, '');
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text ?? '';
  while (rest) {
    const m = rest.match(INLINE);
    if (!m || m.index === undefined) {
      out.push({ type: 'text', text: cleanText(rest) });
      break;
    }
    if (m.index > 0) out.push({ type: 'text', text: cleanText(rest.slice(0, m.index)) });
    if (m[1] !== undefined) out.push({ type: 'code', text: m[1] });
    else if (m[2] !== undefined) out.push({ type: 'strong', children: [{ type: 'em', children: parseInline(m[2]) }] });
    else if (m[3] !== undefined) out.push({ type: 'link', href: m[4], children: parseInline(m[3]) });
    else if (m[5] !== undefined) out.push({ type: 'strong', children: parseInline(m[5]) });
    else if (m[6] !== undefined) out.push({ type: 'strong', children: parseInline(m[6]) });
    else if (m[7] !== undefined) out.push({ type: 'em', children: parseInline(m[7]) });
    rest = rest.slice(m.index + m[0].length);
  }
  return out.filter(n => n.type !== 'text' || n.text !== '');
}
