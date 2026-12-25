/* KIRA Academy — تحليل النصوص: تقطيع لدروس، ملخصات، مصطلحات، أسئلة، بحث داخل الدرس.
   كل الحسابات محلية داخل المتصفح: لا خدمات خارجية ولا مفاتيح API. */
(function (root) {
  'use strict';

  /* ------------------------------ نصوص وترميز ------------------------------ */
  const AR_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

  function stripDiacritics(s) { return s.replace(AR_DIACRITICS, ''); }

  // توحيد الحروف للمطابقة فقط (العرض يبقى كما هو)
  function norm(s) {
    return stripDiacritics(String(s))
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ة/g, 'ه')
      .toLowerCase();
  }

  const AR_STOP = ('من في على الى إلى عن ان أن إن كان كانت يكون تكون هذا هذه هذة ذلك تلك الذي التي اللذان اللتان الذين اللاتي مع كما قد لا ما هو هي هم هن لكن لكنه ثم او أو و بعد قبل بين كل بعض غير حيث عند منذ خلال دون ضد حول ضمن نحو حتى اذا إذا الا إلا اي أي ايضا أيضا كذلك هناك هنالك وهو وهي وقد ولا وما ومن وفي عليه عليها عليهما منه منها فيه فيها له لها به بها انه إنه انها إنها نحن انت أنت انا أنا كانوا لان لأن لانه لأنه مثل افضل أفضل اكثر أكثر اقل أقل جدا فقط ايضا ذات ذو ذاتا مما فيها بهم لهم كانا كنت اصبح أصبح اصبحت أصبحت ليس ليست ولم ولمن فيه فيهم عنه عنها اليها إليها فيهما وكان وكانت وهذا وهذه وذلك والتي والذي والتي وذلك اذ إذ بينما حينما كلما سوى عدا خلافا وفقا طبقا بناء وفق خلالها خلاله حولها ضدها نفسه نفسها أنفسهم بعضهم جميعا جميع كلا كلتا احد أحد اخرى أخرى اخر آخر عدة بضع نحو حوالي تقريبا ربما لعل لعله كي لكي سوف سوفت حين وقت عندما بينما ايضاً')
    .split(/\s+/).filter(Boolean);
  const EN_STOP = ('the and of to in a an is are was were be been being for on with as by at from that this these those it its their they we you he she his her or but not have has had will would can could should which who what when where how all more than then there also such using used use one two may might into over under about each other some any only most out up down does do did these them our your my me i us if so no nor too very s t').split(/\s+/);

  const QUERY_WORDS = 'ايه إيه يعني معنى المقصود اشرح اشرحلي اشرحلى لماذا ليه كيف ازاي إزاي متى امتى فين مين هل كام ليش what who how why when where does did explain meaning define about tell'.split(/\s+/);
  const STOP = new Set(AR_STOP.concat(EN_STOP));
  const QSTOP = new Set(AR_STOP.concat(EN_STOP).concat(QUERY_WORDS));

  function isStop(w) {
    const n = norm(w);
    return STOP.has(n) || STOP.has(w) || n.length < 2;
  }

  function tokens(text) {
    const m = String(text).match(/[\p{L}\p{N}\p{M}]+/gu);
    return m ? m.map(w => w.replace(/[\u0640]/g, '')) : [];
  }

  function words(text) {
    return tokens(text).filter(w => /[\p{L}]/u.test(w));
  }

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  const LIG = { '\ufb00': 'ff', '\ufb01': 'fi', '\ufb02': 'fl', '\ufb03': 'ffi', '\ufb04': 'ffl', '\ufb05': 'st', '\ufb06': 'st' };
  function cleanText(s) {
    return String(s).replace(/[\ufb00-\ufb06]/g, c => LIG[c] || c)
      .replace(/\u2019|\u2018/g, "'").replace(/\u201c|\u201d/g, '"')
      .replace(/\u00a0/g, ' ')
      .replace(/اهلل/g, 'الله')
      .replace(/arXiv:\d{4}\.\d{4,5}v\d+\s*\[[^\]]*\]\s*\d{1,2}\s+\w+\s+\d{4}/gi, '')
      .replace(/-{3,}/g, '—');
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ------------------------------ جمل وفقرات ------------------------------ */
  function splitSentences(text) {
    const clean = String(text).replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const raw = clean.split(/(?<=[.!?؟…])\s+|(?<=[۔])\s+/);
    const out = [];
    for (const r of raw) {
      const s = r.trim();
      if (!s) continue;
      if (s.length < 2) continue;
      const wc = words(s).length;
      if (out.length && (wc < 3 || s.length < 18)) {
        out[out.length - 1] = (out[out.length - 1] + ' ' + s).trim();
      } else {
        out.push(s);
      }
    }
    return out.filter(s => words(s).length >= 2);
  }

  function normalizePasted(raw) {
    return String(raw)
      .replace(/\r\n?/g, '\n')
      .replace(/\u00ad/g, '')
      .replace(/[ \t]+/g, ' ')
      .replace(/ ?\n ?/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // تحويل نص خام إلى "صفحات" فيها سطور (للنص الملصوق أو TXT)
  function textToPages(raw, wordsPerPage) {
    const text = normalizePasted(raw);
    const paras = text.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
    const pages = [];
    let cur = [];
    let count = 0;
    const limit = wordsPerPage || 320;
    for (const p of paras) {
      const w = words(p).length;
      if (count + w > limit && cur.length) {
        pages.push({ page: pages.length + 1, lines: cur });
        cur = []; count = 0;
      }
      p.split('\n').forEach(l => cur.push(l.trim()));
      cur.push('');
      count += w;
    }
    if (cur.length) pages.push({ page: pages.length + 1, lines: cur });
    return pages;
  }

  /* ------------------------------ اكتشاف العناوين ------------------------------ */
  const ORDINALS = 'الاول|الأول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|الحادي عشر|الثاني عشر';
  const HEAD_PATTERNS = [
    new RegExp('^(?:الفصل|الباب|القسم|الجزء|الوحدة|الدرس|المبحث|التمهيد|الخاتمة|المقدمة)\\s*[:\\-–]?\\s*(?:[\\d٠-٩]+|' + ORDINALS + ')', 'i'),
    /^(?:chapter|part|section|unit|lesson|appendix|introduction|conclusion|preface)\b\s*[:\-–]?\s*(?:[\divxlc]+|one|two|three|four|five|six|seven|eight|nine|ten)\b/i,
    /^\s*[\d٠-٩]{1,3}\s*[.)\-–]\s+\S{2,}/,
    /^\s*[\d٠-٩]{1,2}\s+\S{3,}\s*$/,
    /^\s*(?:[IVXLC]{1,6})\s*[.)\-–]\s+\S/
  ];

  function looksLikeTitle(t) {
    const wc = words(t).length;
    if (!wc || wc > 9 || t.length > 72) return false;
    if (/[.!?؟]$/.test(t)) return false;
    if (/^(?:[A-Z][a-z]+|[A-Z]{2,})(?:\s+(?:[A-Z][a-z]+|of|the|and|in|to|[A-Z]{2,}))*$/.test(t)) return true;
    const arabic = (t.match(/[\u0600-\u06FF]/g) || []).length;
    if (arabic > t.length * 0.5) return !/[,،;؛]/.test(t);
    return false;
  }

  function linePageTop(lines, i) {
    let k = i - 1;
    while (k >= 0 && lines[k].page === lines[i].page) k--;
    return i - k - 1;   // ترتيب السطر داخل صفحته
  }

  function scoreHeadingLine(lines, i, medianH) {
    const t = cleanText(String(lines[i].t || '').trim());
    if (!t || t.length > 90) return 0;
    if (/^\d+$/.test(t)) return 0;
    if (/^(?:page|copyright|©|all rights)/i.test(t)) return 0;
    if (typeof lines[i].y === 'number' && lines[i].y > 0.9) return 0;      // تذييل الصفحة
    const bigFont = medianH > 0 && lines[i].h > medianH * 1.12;
    if (/^[٠-٩\d]{1,3}\s*[)\]]/.test(t) && !bigFont) return 0;             // رقم حاشية
    if (/^[.,،؛:!?؟)\]»"'\-–]/.test(t)) return 0;      // سطر مكمّل للجملة اللي قبله
    if (/[،؛,;]$/.test(t)) return 0;
    const wc = words(t).length;
    if (wc < 1) return 0;
    const pattern = HEAD_PATTERNS.some(re => re.test(t));
    const topIdx = linePageTop(lines, i);
    const prevT = i > 0 ? cleanText(String(lines[i - 1].t || '').trim()) : '';
    const nextT = i + 1 < lines.length ? cleanText(String(lines[i + 1].t || '').trim()) : '';
    const prevBlank = !prevT;
    const nextLong = nextT.length > 50;
    const pageTop = topIdx <= 2;
    let s = 0;
    if (bigFont) s += 4;
    if (pattern) s += 3;
    if (looksLikeTitle(t)) s += 1;
    if (/^[A-Z][A-Z\s\-–:&']{3,50}$/.test(t) && wc <= 6) s += 2;
    const standalone = wc <= 7 && t.length <= 56 && !/[.!?؟]$/.test(t);
    if (standalone && (prevBlank || pageTop) && nextLong) s += 3;
    if (pageTop) s += 1;
    if (prevBlank) s += 1;
    if (wc > 12) s -= 3;
    if (wc === 1 && !bigFont && !pattern) s -= 2;
    // عناوين الأبواب/الفصول العربية بدون رقم
    if (/^(?:باب|فصل|مبحث|تمهيد|خاتمة|مقدمة)\s+\S/.test(t) && wc <= 8) s += 2;
    return s;
  }

  function findHeadings(lines, medianH) {
    const hasFonts = medianH > 0 && lines.some(l => l.h > 0);
    let cands = [];

    if (hasFonts) {
      for (let i = 0; i < lines.length; i++) {
        const t = cleanText(String(lines[i].t || '').trim());
        const h = lines[i].h || 0;
        if (!t || h < medianH * 1.15) continue;
        if (t.length > 90 || words(t).length > 12) continue;
        if (/^\d+$/.test(t)) continue;
        if (typeof lines[i].y === 'number' && lines[i].y > 0.9) continue;
        cands.push({ i, score: 10 + h / medianH });
      }
    }
    // لو مفيش معلومات حجم خط (نص ملصوق) أو مفيش عناوين بخط أكبر: نرجع لقواعد النص
    if (cands.length < 2) {
      cands = [];
      for (let i = 0; i < lines.length; i++) {
        const sc = scoreHeadingLine(lines, i, hasFonts ? medianH : 0);
        if (sc >= 4) cands.push({ i, score: sc });
      }
    }
    // استبعاد العناوين المكررة كأعمدة/ترويسات متكررة في كل صفحة
    const freq = Object.create(null);
    for (const c of cands) {
      const k = norm(lines[c.i].t);
      freq[k] = (freq[k] || 0) + 1;
    }
    const filtered = cands.filter(c => freq[norm(lines[c.i].t)] <= 2);
    // دمج العناوين المتلاصقة (عنوان + سطر فرعي)
    const merged = [];
    for (const c of filtered) {
      const last = merged[merged.length - 1];
      if (last && c.i - last.to <= 2) { last.to = c.i; last.parts.push(cleanText(lines[c.i].t.trim())); }
      else merged.push({ from: c.i, to: c.i, score: c.score, parts: [cleanText(lines[c.i].t.trim())] });
    }
    return merged;
  }

  function linesToParagraphs(lines) {
    const paras = [];
    let buf = [];
    const flush = () => {
      const t = buf.join(' ').replace(/\s+/g, ' ').trim();
      if (t) paras.push(t);
      buf = [];
    };
    for (const l of lines) {
      const t = cleanText(String(l.t || '').trim());
      if (!t) { flush(); continue; }
      const prev = buf.length ? buf[buf.length - 1] : '';
      if (prev && /[A-Za-z]-$/.test(prev) && /^[a-z]/.test(t)) {
        buf[buf.length - 1] = prev.slice(0, -1) + t;
      } else if (prev && /^[.,،؛:!?؟)\]»"'\-–]/.test(t)) {
        buf[buf.length - 1] = prev + t;               // علامة ترقيم انفصلت في أول السطر
      } else if (prev && /[،؛:–-]$/.test(prev) && /^[\u0600-\u06FFA-Za-z]/.test(t)) {
        buf[buf.length - 1] = prev + ' ' + t;
      } else {
        buf.push(t);
      }
    }
    flush();
    return paras;
  }

  function sliceLines(lines, from, to) {
    return lines.slice(from, to);
  }

  function countWords(lines) { return words(lines.map(l => l.t).join(' ')).length; }

  /* ------------------------------ بناء الدروس ------------------------------ */
  function makeLesson(raw, idx, total) {
    const paras = linesToParagraphs(raw.lines).filter(p => words(p).length > 0);
    const text = paras.join('\n\n');
    const wc = words(text).length;
    return {
      id: 'l' + (idx + 1),
      n: idx + 1,
      title: (raw.title || ('الدرس ' + (idx + 1))).replace(/\s+/g, ' ').trim(),
      text,
      paragraphs: paras,
      pageFrom: raw.pageFrom,
      pageTo: raw.pageTo,
      words: wc,
      minutes: Math.max(1, Math.round(wc / 180))
    };
  }

  function splitLongLessons(lessons, maxWords) {
    const out = [];
    for (const l of lessons) {
      if (l.words <= maxWords || l.paragraphs.length < 6) { out.push(l); continue; }
      const parts = Math.ceil(l.words / maxWords);
      const target = Math.ceil(l.words / parts);
      let bucket = [];
      let bucketWords = 0;
      let part = 0;
      const push = () => {
        if (!bucket.length) return;
        part++;
        const text = bucket.join('\n\n');
        out.push({
          id: l.id + '-' + part,
          n: 0,
          title: l.title + (parts > 1 ? ' — الجزء ' + part : ''),
          text,
          paragraphs: bucket.slice(),
          pageFrom: l.pageFrom,
          pageTo: l.pageTo,
          words: words(text).length,
          minutes: Math.max(1, Math.round(words(text).length / 180))
        });
        bucket = []; bucketWords = 0;
      };
      for (const p of l.paragraphs) {
        const w = words(p).length;
        if (bucketWords + w > target && bucket.length >= 2) push();
        bucket.push(p); bucketWords += w;
      }
      push();
    }
    out.forEach((l, i) => { l.n = i + 1; if (!l.id) l.id = 'l' + (i + 1); });
    return out;
  }

  function buildSections(lines, pageCount, medianH) {
    const heads = findHeadings(lines, medianH);
    const sections = [];
    if (heads.length >= 2) {
      // محتوى قبل أول عنوان
      if (heads[0].from > 0) {
        const pre = sliceLines(lines, 0, heads[0].from);
        if (countWords(pre) > 250) sections.push({ title: 'المقدمة', lines: pre });
      }
      heads.forEach((h, i) => {
        const end = i + 1 < heads.length ? heads[i + 1].from : lines.length;
        const body = sliceLines(lines, h.to + 1, end);
        if (countWords(body) < 120) return;
        const pA = lines[h.from].page;
        const pB = lines[Math.max(h.from, end - 1)].page;
        sections.push({
          title: h.parts.join(' — '),
          lines: body,
          pageFrom: Math.min(pA, pB),
          pageTo: Math.max(pA, pB)
        });
      });
    }
    // دمج الأجزاء الصغيرة في اللي قبلها
    const merged = [];
    for (const sec of sections) {
      const w = countWords(sec.lines);
      if (merged.length && w < 220) {
        const prev = merged[merged.length - 1];
        prev.lines = prev.lines.concat([{ t: '', page: prev.lines.length ? prev.lines[prev.lines.length - 1].page : 1 }], sec.lines);
        prev.pageTo = sec.pageTo || prev.pageTo;
      } else {
        merged.push(sec);
      }
    }
    const totalWords = countWords(lines);
    const avg = merged.length ? totalWords / merged.length : 0;
    if (merged.length >= 2 && avg > 180) return merged;

    // تقسيم احتياطي متوازن على عدد الكلمات
    const target = 1200;
    const n = Math.max(2, Math.min(24, Math.round(totalWords / target) || 2));
    const per = Math.ceil(totalWords / n) || 1;
    const out = [];
    let cur = [];
    let curWords = 0;
    const pushChunk = chunk => {
      const para = linesToParagraphs(chunk.slice(0, 14))[0] || '';
      const head = para.split(/\s+/).slice(0, 6).join(' ').replace(/[.,;:!?]$/, '');
      const title = 'الجزء ' + (out.length + 1) + (head && head.length > 12 ? ' — ' + (head.length > 46 ? head.slice(0, 46) + '…' : head) : '');
      out.push({ title, lines: chunk, pageFrom: chunk[0].page, pageTo: chunk[chunk.length - 1].page });
    };
    for (const l of lines) {
      cur.push(l);
      curWords += words(String(l.t || '')).length;
      if (curWords >= per && cur.length > 4) {
        pushChunk(cur);
        cur = []; curWords = 0;
      }
    }
    if (cur.length && countWords(cur) > 60) pushChunk(cur);
    return out;
  }

  /* ------------------------------ ملخص ------------------------------ */
  function wordFreq(text) {
    const f = Object.create(null);
    for (const w of tokens(text)) {
      const n = norm(w);
      if (isStop(n) || n.length < 3 || /^\d+$/.test(n)) continue;
      f[n] = (f[n] || 0) + 1;
    }
    return f;
  }

  function summarize(paragraphs, k) {
    const sents = [];
    paragraphs.forEach((p, pi) => splitSentences(p).forEach((s, si) => sents.push({ s, pi, si, i: sents.length })));
    if (!sents.length) return [];
    const freq = wordFreq(sents.map(x => x.s).join(' '));
    const max = Math.max(1, ...Object.values(freq));
    const scored = sents.map(x => {
      const ws = tokens(x.s).map(norm).filter(w => !isStop(w) && w.length > 2);
      if (ws.length < 5) return { ...x, score: 0 };
      let sc = ws.reduce((a, w) => a + (freq[w] || 0) / max, 0) / Math.sqrt(ws.length);
      if (x.si === 0) sc *= 1.2;
      if (x.i < sents.length * 0.12) sc *= 1.08;
      if (ws.length > 46) sc *= 0.86;
      return { ...x, score: sc };
    });
    const kk = Math.max(2, k || Math.min(6, Math.max(3, Math.round(words(paragraphs.join(' ')).length / 140))));
    return scored.filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, kk)
      .sort((a, b) => a.i - b.i).map(x => x.s);
  }

  /* ------------------------------ مصطلحات ------------------------------ */
  function termScore(tf, idf, len) {
    return tf * (idf || 1) * (len > 12 ? 1.1 : 1);
  }

  function findClue(sentences, term) {
    const nt = norm(term);
    let best = null, bestScore = -1;
    for (const s of sentences) {
      if (!norm(s).includes(nt)) continue;
      const ws = words(s).length;
      const score = 1 / (1 + Math.abs(ws - 18) / 12);
      if (score > bestScore) { bestScore = score; best = s; }
    }
    return best;
  }

  function dfTable(lessons) {
    const df = Object.create(null);
    const N = Math.max(1, lessons.length);
    for (const l of lessons) {
      const seen = new Set(tokens(l.text).map(norm).filter(w => !isStop(w) && w.length > 2));
      for (const w of seen) df[w] = (df[w] || 0) + 1;
    }
    return { df, N };
  }

  function keyTerms(lessonText, idf, limit, dfInfo) {
    const sents = splitSentences(lessonText);
    const toks = tokens(lessonText);
    const tf = Object.create(null);
    const surf = Object.create(null);
    const surfCount = Object.create(null);
    for (const w of toks) {
      const n = norm(w);
      const latin = /^[a-z][a-z'\-]*$/i.test(w);
      const minLen = latin ? 4 : 3;
      if (isStop(n) || n.length < minLen || /\d/.test(n)) continue;
      tf[n] = (tf[n] || 0) + 1;
      surfCount[n] = surfCount[n] || Object.create(null);
      surfCount[n][w] = (surfCount[n][w] || 0) + 1;
    }
    for (const n of Object.keys(surfCount)) {
      let best = n, bc = 0;
      for (const [s, c] of Object.entries(surfCount[n])) if (c > bc) { bc = c; best = s; }
      surf[n] = best;
    }
    // ثنائيات الكلمات
    const bigr = Object.create(null);
    const bigrSurf = Object.create(null);
    for (let i = 0; i < toks.length - 1; i++) {
      const a = norm(toks[i]), b = norm(toks[i + 1]);
      if (isStop(a) || isStop(b)) continue;
      if (a.length < 3 || b.length < 3) continue;
      if (/^\d+$/.test(a) || /^\d+$/.test(b)) continue;
      const key = a + ' ' + b;
      bigr[key] = (bigr[key] || 0) + 1;
      bigrSurf[key] = (surf[a] || toks[i]) + ' ' + (surf[b] || toks[i + 1]);
    }
    const cands = [];
    const tooCommon = w => {
      if (!dfInfo || dfInfo.N < 5) return false;
      const d = dfInfo.df[w] || 1;
      return d / dfInfo.N > 0.55;
    };
    for (const [w, c] of Object.entries(tf)) {
      if (c < 2) continue;
      if (tooCommon(w)) continue;
      cands.push({ term: w, display: surf[w] || w, count: c, score: termScore(c, idf[w], w.length) });
    }
    for (const [w, c] of Object.entries(bigr)) {
      if (c < 2) continue;
      cands.push({ term: w, display: bigrSurf[w] || w, count: c, score: termScore(c, (idf[w.split(' ')[0]] || 1) * 1.15, w.length) });
    }
    cands.sort((a, b) => b.score - a.score || b.count - a.count);
    const picked = [];
    for (const c of cands) {
      if (picked.some(p => p.term === c.term)) continue;
      if (picked.some(p => p.term.includes(c.term) || c.term.includes(p.term))) continue;
      const clue = findClue(sents, c.term);
      if (!clue) continue;
      picked.push({ term: c.term, display: c.display || c.term, count: c.count, clue });
      if (picked.length >= (limit || 8)) break;
    }
    return picked;
  }

  function idfTable(lessons) {
    const df = Object.create(null);
    const N = Math.max(1, lessons.length);
    for (const l of lessons) {
      const seen = new Set(tokens(l.text).map(norm).filter(w => !isStop(w) && w.length > 2));
      for (const w of seen) df[w] = (df[w] || 0) + 1;
    }
    const idf = Object.create(null);
    for (const [w, d] of Object.entries(df)) idf[w] = Math.log(1 + N / (1 + d)) + 0.35;
    return idf;
  }

  /* ------------------------------ أسئلة ------------------------------ */
  function shuffle(arr, rnd) {
    const a = arr.slice();
    const r = rnd || Math.random;
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildQuiz(lesson, pool, opts) {
    const o = opts || {};
    const max = o.count || 6;
    const sents = splitSentences(lesson.text).filter(s => {
      const w = words(s).length;
      return w >= 9 && w <= 48 && s.length <= 320;
    });
    const terms = (lesson.terms || []).filter(t => t && t.display);
    const qs = [];
    const used = new Set();
    for (const s of sents) {
      if (qs.length >= max) break;
      if (used.has(s)) continue;
      for (const t of terms) {
        if (t.term.includes(' ') || t.display.length < 4) continue;
        const re = new RegExp(escapeRe(t.display), 'gi');
        const hits = s.match(re);
        if (!hits || hits.length !== 1) continue;
        const blanked = s.replace(re, '⟦…⟧');
        const distractors = shuffle((pool || []).filter(p =>
          p && p.display && p.term !== t.term && p.display.length >= 4 &&
          !p.display.includes(' ') && !p.term.includes(' ') &&
          Math.abs(p.display.length - t.display.length) <= Math.max(5, t.display.length * 0.7) &&
          !norm(s).includes(p.term)
        )).slice(0, 3);
        if (distractors.length < 3) continue;
        const options = shuffle([t.display, ...distractors.map(d => d.display)]);
        qs.push({
          q: blanked,
          options,
          answer: options.indexOf(t.display),
          term: t.display,
          source: s
        });
        used.add(s);
        break;
      }
    }
    return qs;
  }

  /* ------------------------------ بحث داخل الدرس ------------------------------ */
  function vec(txt, idf) {
    const v = Object.create(null);
    for (const w of tokens(txt)) {
      const n = norm(w);
      if (isStop(n) || n.length < 2) continue;
      v[n] = (v[n] || 0) + 1;
    }
    let norm2 = 0;
    for (const k in v) {
      v[k] = (1 + Math.log(v[k])) * (idf[k] || 1);
      norm2 += v[k] * v[k];
    }
    norm2 = Math.sqrt(norm2) || 1;
    for (const k in v) v[k] /= norm2;
    return v;
  }

  function cosine(a, b) {
    let s = 0;
    for (const k in a) if (b[k]) s += a[k] * b[k];
    return s;
  }

  function search(lesson, query, idf) {
    const q = String(query || '').trim();
    if (!q) return { ok: false, reason: 'empty' };
    const qTerms = Array.from(new Set(tokens(q).map(norm).filter(w => !QSTOP.has(w) && !isStop(w) && w.length > 2)));
    if (!qTerms.length) return { ok: false, reason: 'empty' };
    const qv = vec(q, idf);
    const sents = splitSentences(lesson.text);
    if (!sents.length) return { ok: false, reason: 'empty' };
    const scored = sents.map((s, i) => {
      const ns = norm(s);
      const overlap = qTerms.filter(t => ns.includes(t)).length;
      return { s, i, overlap, score: cosine(qv, vec(s, idf)) };
    });
    // لازم يكون فيه تطابق حقيقي في كلمات السؤال، مش مجرد تشابه ضعيف
    const need = qTerms.length <= 2 ? 1 : Math.max(1, Math.ceil(qTerms.length * 0.4));
    const withOverlap = scored.filter(x => x.overlap >= need);
    const pool = withOverlap.length ? withOverlap : [];
    pool.sort((a, b) => (b.overlap * 1.2 + b.score) - (a.overlap * 1.2 + a.score));
    const best = pool[0];
    if (!best || (best.overlap < 1) || best.score < 0.04) {
      const closest = scored.slice().sort((a, b) => b.score - a.score)[0];
      return { ok: false, reason: 'no-match', closest: closest ? closest.s : null };
    }
    // نوسّع المقطع: الجملة ومعاها الجمل اللي حواليها لو قصيرة
    const idxs = new Set([best.i]);
    if (words(best.s).length < 14) {
      if (best.i > 0) idxs.add(best.i - 1);
      if (best.i + 1 < sents.length) idxs.add(best.i + 1);
    }
    scored.filter(x => x.overlap > 0).sort((a, b) => (b.overlap + b.score) - (a.overlap + a.score))
      .slice(0, 2).forEach(x => idxs.add(x.i));
    const ordered = [...idxs].sort((a, b) => a - b).slice(0, 4);
    return {
      ok: true,
      score: best.score,
      overlap: best.overlap,
      answer: ordered.map(i => sents[i]).join(' '),
      source: lesson.title
    };
  }

  function highlight(text, query) {
    const wordsQ = tokens(query).map(w => norm(w)).filter(w => !isStop(w) && w.length > 2);
    let out = esc(text);
    const uniq = Array.from(new Set(wordsQ)).slice(0, 6);
    for (const w of uniq) {
      const re = new RegExp('(' + escapeRe(stripDiacritics(w)) + ')', 'gi');
      out = out.replace(re, '<mark>$1</mark>');
    }
    return out;
  }

  /* ------------------------------ الواجهة العامة ------------------------------ */
  function stripRunningLines(pages) {
    if (!pages || pages.length < 4) return pages;
    const counts = new Map();
    for (const p of pages) {
      const seen = new Set();
      for (const l of p.lines) {
        const raw = typeof l === 'string' ? l : (l && (l.t || l.text)) || '';
        const k = norm(raw).replace(/\s+/g, ' ').trim();
        if (!k || k.length > 90) continue;
        if (seen.has(k)) continue;
        seen.add(k);
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    }
    const threshold = Math.max(3, Math.ceil(pages.length * 0.35));
    return pages.map(p => ({
      page: p.page,
      lines: p.lines.filter(l => {
        const raw = String(typeof l === 'string' ? l : (l && (l.t || l.text)) || '').trim();
        if (!raw) return true;
        if (/^[\d\s\-–—.()٠-٩]+$/.test(raw)) return false;
        const k = norm(raw).replace(/\s+/g, ' ').trim();
        if (k.length <= 90 && (counts.get(k) || 0) >= threshold) return false;
        return true;
      })
    }));
  }

  function analyzeBook(input) {
    // input: {title, author, pages:[{page, lines:[]}], source}
    input = Object.assign({}, input, { pages: stripRunningLines(input.pages) });
    const lines = [];
    for (const p of input.pages) {
      for (const l of p.lines) {
        if (typeof l === 'string') lines.push({ t: l, page: p.page });
        else lines.push({ t: l.t || l.text || '', h: l.h || 0, y: typeof l.y === 'number' ? l.y : null, page: p.page });
      }
      lines.push({ t: '', page: p.page });
    }
    const hs = lines.filter(l => l.h > 0 && l.t).map(l => l.h).sort((a, b) => a - b);
    const medianH = hs.length ? hs[Math.floor(hs.length / 2)] : 0;
    input = Object.assign({}, input, { medianH });
    const sections = buildSections(lines, input.pages.length, medianH);
    let lessons = sections.map((s, i) => makeLesson(s, i, sections.length));
    lessons = splitLongLessons(lessons, 2200);
    lessons.forEach((l, i) => { l.n = i + 1; l.id = 'l' + (i + 1); });

    const idf = idfTable(lessons);
    const dfInfo = dfTable(lessons);
    const pool = [];
    const seenTerm = new Set();
    for (const l of lessons) {
      l.summary = summarize(l.paragraphs, 0);
      l.terms = keyTerms(l.text, idf, 8, dfInfo);
      for (const t of l.terms) {
        if (t.term.includes(' ') || t.display.length < 4 || seenTerm.has(t.term)) continue;
        seenTerm.add(t.term);
        pool.push({ term: t.term, display: t.display });
      }
    }
    const book = {
      id: input.id || ('b' + Date.now().toString(36)),
      title: input.title || 'كتاب بدون عنوان',
      author: input.author || '',
      source: input.source || 'pdf',
      pages: input.pages.length,
      createdAt: new Date().toISOString(),
      lessons,
      termPool: pool.slice(0, 400),
      words: lessons.reduce((a, l) => a + l.words, 0),
      progress: {},
      plan: null,
      settings: { rtlFix: !!input.rtlFix }
    };
    return book;
  }

  const api = {
    norm, isStop, tokens, words, splitSentences, normalizePasted, textToPages,
    analyzeBook, stripRunningLines, summarize, keyTerms, idfTable, dfTable, buildQuiz, search, highlight, esc, shuffle, cleanText
  };
  root.KAAnalyzer = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
