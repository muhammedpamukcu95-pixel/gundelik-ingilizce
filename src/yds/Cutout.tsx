import { useEffect, useRef, useState } from 'preact/hooks';
import type { Store } from '../storage/db';
import { useApp } from '../app/AppContext';
import type { Area } from './pdf/lines';
import type { PDFPageProxy } from 'pdfjs-dist';
import { openPdf } from './pdf/read';

type Doc = Awaited<ReturnType<typeof openPdf>>;
let open: { fileId: string; doc: Promise<Doc> } | null = null;

/** Keeps the last document open, so going from question to question is quick. */
function docOf(store: Store, fileId: string): Promise<Doc> {
  if (open?.fileId === fileId) return open.doc;
  void open?.doc.then((d) => d.loadingTask.destroy()).catch(() => {});
  const doc = store.getFile(fileId).then((f) => { if (!f) throw new Error('missing file'); return openPdf(f); });
  open = { fileId, doc };
  doc.catch(() => { if (open?.doc === doc) open = null; });
  return doc;
}

/** Finds the printed part of a scanned area; null when it is empty. The outer strip is ignored, the column rule runs there. */
async function trim(page: PDFPageProxy, a: Area): Promise<Area | null> {
  const canvas = document.createElement('canvas');
  const w = (canvas.width = Math.round(a.x1 - a.x0));
  const h = (canvas.height = Math.round(a.y1 - a.y0));
  await page.render({ canvas, viewport: page.getViewport({ scale: 1, offsetX: -a.x0, offsetY: -a.y0 }) }).promise;
  const px = canvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  let [left, right, top, bottom] = [w, 0, h, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 6; x < w - 6; x++) {
      const i = (y * w + x) * 4;
      if (px[i + 3] < 128 || px[i] + px[i + 1] + px[i + 2] > 420) continue;
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  if (right <= left || bottom - top < 4) return null;
  return { ...a, x0: a.x0 + Math.max(0, left - 6), x1: a.x0 + Math.min(w, Math.max(right + 8, left + 200)), y0: a.y0 + Math.max(0, top - 4), y1: a.y0 + Math.min(h, bottom + 6) };
}

function One({ fileId, area, label }: { fileId: string; area: Area; label: string }) {
  const { store } = useApp();
  const ref = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState(false);
  const [box, setBox] = useState<Area | null>(area.scan ? null : area);
  useEffect(() => {
    let alive = true;
    (async () => {
      const page = await (await docOf(store, fileId)).getPage(area.page + 1);
      const canvas = ref.current;
      if (!alive || !canvas) return;
      const cut = area.scan ? await trim(page, area) : area;
      if (!alive) return;
      setBox(cut);
      if (!cut) return;
      const w = cut.x1 - cut.x0;
      const h = cut.y1 - cut.y0;
      const scale = Math.min(4, (Math.max(320, canvas.parentElement?.clientWidth ?? 360) * (window.devicePixelRatio || 1)) / w);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      await page.render({ canvas, viewport: page.getViewport({ scale, offsetX: -cut.x0 * scale, offsetY: -cut.y0 * scale }) }).promise;
    })().catch((e) => { if (alive && e?.name !== 'RenderingCancelledException') setError(true); });
    return () => { alive = false; };
  }, [fileId, area]);
  if (error) return <p class="card warn">Görüntü açılamadı. Belgeyi yeniden ekle.</p>;
  return <canvas ref={ref} role="img" aria-label={label} hidden={!box} style={box ? `aspect-ratio:${box.x1 - box.x0}/${box.y1 - box.y0}` : undefined} />;
}

/** The question as it is printed in the booklet, cut out of its page. */
export function Cutout({ fileId, areas, label }: { fileId: string; areas: Area[]; label: string }) {
  return <figure class="cutout">{areas.map((a, i) => <One fileId={fileId} area={a} label={label} key={`${a.page}-${a.x0}-${a.y0}-${i}`} />)}</figure>;
}
