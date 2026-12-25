import type { PdfPage } from './lines';
import type { ParsedExam } from './parse';
import type { StoredExam } from '../types';

// Loaded only when a PDF is opened; the worker is served from our own address.
async function pdfjs() {
  const [lib, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.mjs?url'),
  ]);
  lib.GlobalWorkerOptions.workerSrc = worker.default;
  return lib;
}

export class NotPdfError extends Error { name = 'NotPdfError'; }

export async function openPdf(file: Blob) {
  const data = new Uint8Array(await file.arrayBuffer());
  if (!new TextDecoder('latin1').decode(data.subarray(0, 1024)).includes('%PDF-')) throw new NotPdfError('not a pdf');
  return (await pdfjs()).getDocument({ data, verbosity: 0 }).promise;
}

export async function readPages(file: Blob, onProgress: (done: number, total: number) => void): Promise<PdfPage[]> {
  const doc = await openPdf(file);
  const pages: PdfPage[] = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const { width: w, height: h } = page.getViewport({ scale: 1 });
      const text = await page.getTextContent();
      const items = text.items.flatMap((t) =>
        'str' in t && t.str.trim() ? [{ s: t.str, x: t.transform[4], y: h - t.transform[5], w: t.width, h: t.height }] : [],
      );
      pages.push({ w, h, items });
      page.cleanup();
      onProgress(i, doc.numPages);
    }
  } finally {
    await doc.loadingTask.destroy();
  }
  return pages;
}

export const hash = (s: string) => {
  let h = 0xcbf29ce484222325n;
  for (const c of s) h = ((h ^ BigInt(c.codePointAt(0)!)) * 0x100000001b3n) & 0xffffffffffffffffn;
  return h.toString(36);
};

/** Same exam → same id, so adding a file twice keeps the answers given before. */
/** Raised when the parser learns something new; older sets are then read again from the stored file. */
export const FORMAT = 2;

export function toStored(exams: ParsedExam[], file: { name: string; size: number }, now: Date): StoredExam[] {
  const fileId = hash(`${file.name}|${file.size}`);
  return exams.map((e) => ({
    ...e,
    title: e.kind === 'list' ? (exams.length === 1 ? file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ') : e.title) : e.title,
    id: hash(e.questions.map((q) => `${q.no}${q.answer}${q.options.join('')}`).join('|')),
    format: FORMAT, fileId, fileName: file.name, addedAt: now.toISOString(),
  }));
}
