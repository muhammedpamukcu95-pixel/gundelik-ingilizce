/** One piece of text on a PDF page; y grows downwards. */
export interface PdfItem { s: string; x: number; y: number; w: number; h: number }
export interface PdfPage {
  w: number; h: number; items: PdfItem[];
  /** Line distance, when it is known (pasted text). */
  step?: number;
}
export interface PdfLine {
  page: number; col: 0 | 1; x: number; right: number; y: number; h: number; text: string;
  /** Left and right edge of the column the line is printed in. */
  edges: [number, number];
}
/** A rectangle of a page, cut out like a screenshot. `scan`: the exact edges are unknown, empty borders are trimmed when shown. */
export interface Area { page: number; x0: number; x1: number; y0: number; y1: number; scan?: boolean }

function join(items: PdfItem[]): string {
  let out = '';
  let end = -Infinity;
  for (const it of [...items].sort((a, b) => a.x - b.x)) {
    if (out && it.x - end > 1 && !out.endsWith(' ') && !it.s.startsWith(' ')) out += ' ';
    out += it.s;
    end = it.x + it.w;
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function rows(items: PdfItem[]): PdfItem[][] {
  const out: { y: number; items: PdfItem[] }[] = [];
  for (const it of [...items].sort((a, b) => a.y - b.y)) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.y - it.y) <= 3) last.items.push(it);
    else out.push({ y: it.y, items: [it] });
  }
  return out.map((r) => r.items);
}

/** Texts of a table row, split where the gap between two pieces is wide. */
export function cells(row: PdfItem[]): { x: number; text: string }[] {
  const out: PdfItem[][] = [];
  let end = -Infinity;
  for (const it of [...row].sort((a, b) => a.x - b.x)) {
    if (it.x - end > 10) out.push([]);
    out[out.length - 1].push(it);
    end = Math.max(end, it.x + it.w);
  }
  return out.map((c) => ({ x: Math.min(...c.map((i) => i.x)), text: join(c) })).filter((c) => c.text);
}

/** x position of the empty gutter between two columns, or null for a one-column page. */
export function findGutter(page: PdfPage): number | null {
  const body = page.items.filter((i) => i.y > page.h * 0.07 && i.y < page.h * 0.94);
  if (body.length < 6) return null;
  let best: { x: number; hits: number } | null = null;
  for (let x = page.w * 0.4; x <= page.w * 0.6; x += 2) {
    const hits = body.filter((i) => i.x < x - 1 && i.x + i.w > x + 1).length;
    if (!best || hits < best.hits || (hits === best.hits && Math.abs(x - page.w / 2) < Math.abs(best.x - page.w / 2))) best = { x, hits };
  }
  if (!best || best.hits > body.length * 0.06) return null;
  const right = body.filter((i) => i.x >= best!.x).length;
  return right >= 3 && right < body.length ? best.x : null;
}

/** Text lines in reading order: left column, then right column, page after page. */
export function toLines(pages: PdfPage[], ignoreColumns = false): PdfLine[] {
  const out: PdfLine[] = [];
  pages.forEach((page, p) => {
    const g = ignoreColumns ? null : findGutter(page);
    const cols = g === null ? [page.items] : [page.items.filter((i) => i.x < g - 1), page.items.filter((i) => i.x >= g - 1)];
    cols.forEach((items, c) => {
      for (const r of rows(items)) {
        const text = join(r);
        if (text) out.push({ page: p, col: c as 0 | 1, x: Math.min(...r.map((i) => i.x)), right: Math.max(...r.map((i) => i.x + i.w)), y: r[0].y, h: Math.max(...r.map((i) => i.h)), text, edges: g === null ? [0, page.w] : c ? [g, page.w] : [0, g] });
      }
    });
  });
  return out;
}

/** The rectangles that hold the given lines, one per page column, in reading order. */
export function areasOf(lines: PdfLine[]): Area[] {
  const out: (Area & { col: number })[] = [];
  for (const l of lines) {
    const last = out[out.length - 1];
    const top = Math.max(0, l.y - l.h - 1);
    const bottom = l.y + l.h * 0.35;
    if (last && last.page === l.page && last.col === l.col) {
      last.y0 = Math.min(last.y0, top);
      last.y1 = Math.max(last.y1, bottom);
      last.x0 = Math.min(last.x0, Math.max(l.edges[0], l.x - 6));
      last.x1 = Math.max(last.x1, Math.min(l.edges[1], l.right + 6));
    } else out.push({ page: l.page, col: l.col, x0: Math.max(l.edges[0], l.x - 6), x1: Math.min(l.edges[1], l.right + 6), y0: top, y1: bottom });
  }
  // Very narrow cut-outs would be blown up on the screen; keep them at least 200 points wide.
  return out.map(({ col: _c, ...a }) => ({ ...a, x1: Math.max(a.x1, a.x0 + 200) }));
}
