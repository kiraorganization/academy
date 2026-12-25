/* KIRA Academy — استخراج النص من ملفات PDF (pdf.js محلي) وإعادة بناء السطور */
(function (root) {
  'use strict';

  function initWorker() {
    if (root.pdfjsLib && root.pdfjsLib.GlobalWorkerOptions) {
      root.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    }
  }

  function groupItems(items) {
    const rows = [];
    for (const it of items) {
      const str = it.str;
      if (str === undefined || str === null) continue;
      const tr = it.transform || [1, 0, 0, 1, 0, 0];
      const x = tr[4], y = tr[5];
      const h = Math.abs(it.height || tr[3] || 10) || 10;
      if (!String(str).trim() && rows.length) {
        const last = rows[rows.length - 1];
        if (Math.abs(last.y - y) < h * 0.7) { last.items.push({ x, str: ' ' }); continue; }
      }
      const last = rows[rows.length - 1];
      if (last && Math.abs(last.y - y) < Math.max(1.6, h * 0.55)) {
        last.items.push({ x, str });
        last.h = Math.max(last.h, h);
      } else {
        rows.push({ y, h, items: [{ x, str }] });
      }
    }
    rows.sort((a, b) => b.y - a.y);
    return rows.map(r => {
      r.items.sort((a, b) => a.x - b.x);
      let out = '';
      let prevEnd = null;
      for (const it of r.items) {
        const s = String(it.str);
        if (prevEnd !== null && it.x - prevEnd > r.h * 0.9 && !/\s$/.test(out) && !/^\s/.test(s)) out += ' ';
        out += s;
        prevEnd = it.x + s.length * r.h * 0.45;
      }
      return { t: out.replace(/\s+/g, ' ').trim(), h: r.h, y: r.y };
    }).filter(r => r.t);
  }

  function fixRtlLine(line) {
    if (!/[\u0600-\u06FF]/.test(line)) return line;
    return line.split('').reverse().join('').replace(/\s+/g, ' ').trim();
  }

  async function extractPdf(file, opts) {
    const o = opts || {};
    initWorker();
    if (!root.pdfjsLib) throw new Error('pdfjs-missing');
    const buf = await file.arrayBuffer();
    const doc = await root.pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
    let meta = {};
    try { const m = await doc.getMetadata(); meta = (m && m.info) || {}; } catch (e) {}
    const pages = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      let rows = groupItems(tc.items);
      const vp = page.getViewport({ scale: 1 });
      const pageH = vp.height || 800;
      let lines = rows.map(r => ({
        t: o.rtlFix ? fixRtlLine(r.t) : r.t,
        h: Math.round(r.h * 10) / 10,
        y: Math.min(1, Math.max(0, 1 - r.y / pageH))
      }));
      pages.push({ page: p, lines });
      if (o.onProgress) o.onProgress(p, doc.numPages);
      if (page.cleanup) page.cleanup();
    }
    return { numPages: doc.numPages, pages, meta };
  }

  async function readTxt(file, opts) {
    const text = await file.text();
    const pages = root.KAAnalyzer.textToPages(text);
    if (opts && opts.rtlFix) pages.forEach(p => p.lines = p.lines.map(fixRtlLine));
    return { numPages: pages.length, pages, text };
  }

  function pagesFromText(text, opts) {
    const pages = root.KAAnalyzer.textToPages(text);
    if (opts && opts.rtlFix) pages.forEach(p => p.lines = p.lines.map(fixRtlLine));
    return { numPages: pages.length, pages, text };
  }

  root.KAPdf = { extractPdf, readTxt, pagesFromText, groupItems, fixRtlLine, initWorker };
})(typeof window !== 'undefined' ? window : globalThis);
