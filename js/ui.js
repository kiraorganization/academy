/* KIRA Academy — الواجهة */
(function (root) {
  'use strict';
  const A = root.KAAnalyzer, P = root.KAPlan, St = root.KAStore;
  const doc = document;

  const S = {
    db: null,
    idfCache: new Map(),
    quiz: null,
    ask: null,
    busy: false
  };

  const ICON = {
    plus: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z" stroke="currentColor" stroke-width="1.6"/><path d="M8 3v18" stroke="currentColor" stroke-width="1.6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    quiz: '<svg viewBox="0 0 24 24" fill="none"><path d="M9.2 9a2.8 2.8 0 1 1 4.3 2.4c-.9.6-1.5 1.1-1.5 2.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="17.5" r="1.2" fill="currentColor"/><rect x="3.5" y="3.5" width="17" height="17" rx="4" stroke="currentColor" stroke-width="1.6"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none"><rect x="3.5" y="5" width="17" height="15.5" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 10h17M8 3.5V6M16 3.5V6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 7h14M10 7V5h4v2M6.5 7l.8 12h9.4l.8-12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3.2" stroke="currentColor" stroke-width="1.6"/><path d="M12 3.5v2M12 18.5v2M4.6 7.8l1.7 1M17.7 15.2l1.7 1M4.6 16.2l1.7-1M17.7 8.8l1.7-1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  const $ = (sel, el) => (el || doc).querySelector(sel);
  const esc = A.esc;

  function toast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), ms || 2600);
  }

  function fmtDate(d) {
    try {
      return new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
    } catch (e) { return String(d); }
  }
  function fmtNum(n) { return Number(n || 0).toLocaleString('ar-EG'); }

  function idf(book) {
    if (!S.idfCache.has(book.id)) S.idfCache.set(book.id, A.idfTable(book.lessons));
    return S.idfCache.get(book.id);
  }

  /* ------------------------------ الراوتر ------------------------------ */
  function parseHash() {
    const h = (location.hash || '#/').replace(/^#/, '');
    const parts = h.split('/').filter(Boolean);
    if (!parts.length) return { view: 'library' };
    if (parts[0] === 'b' && parts[1]) {
      if (parts[2] === 'plan') return { view: 'plan', bookId: parts[1] };
      if (parts[2] === 'l' && parts[3]) return { view: 'lesson', bookId: parts[1], lessonId: parts[3] };
      return { view: 'lesson', bookId: parts[1], lessonId: null };
    }
    return { view: 'library' };
  }

  /* ------------------------------ المكتبة ------------------------------ */
  function renderStats(db) {
    const s = St.stats(db);
    const mins = s.minutes;
    const timeTxt = mins >= 60 ? Math.round(mins / 60) + ' ساعة' : mins + ' دقيقة';
    return '<div class="stats">' +
      '<div class="stat"><div class="v">' + fmtNum(s.books) + '</div><div class="k">كتاب في مكتبتك</div></div>' +
      '<div class="stat"><div class="v">' + fmtNum(s.lessons) + '</div><div class="k">درس مقسّم تلقائيًا</div></div>' +
      '<div class="stat"><div class="v">' + fmtNum(s.read) + ' <small>من ' + fmtNum(s.lessons) + '</small></div><div class="k">درس خلصته</div></div>' +
      '<div class="stat"><div class="v">' + (s.quizAvg ? fmtNum(s.quizAvg) + '<small>%</small>' : '—') + '</div><div class="k">متوسط الاختبارات · ' + timeTxt + ' محتوى</div></div>' +
      '</div>';
  }

  function renderBookCard(b) {
    const p = St.bookProgress(b);
    const mins = b.lessons.reduce((a, l) => a + l.minutes, 0);
    return '<article class="book-card">' +
      '<span class="spine"></span>' +
      '<h3>' + esc(b.title) + '</h3>' +
      '<div class="book-meta">' +
        '<span>' + (b.source === 'pdf' ? 'PDF' : b.source === 'txt' ? 'TXT' : 'نص') + ' · ' + fmtNum(b.pages) + ' صفحة</span>' +
        '<span>' + fmtNum(b.lessons.length) + ' درس</span>' +
        '<span>~' + (mins >= 60 ? Math.round(mins / 60) + ' ساعة' : mins + ' دقيقة') + '</span>' +
      '</div>' +
      '<div class="bar"><i style="width:' + p.pct + '%"></i></div>' +
      '<div class="book-foot">' +
        '<span class="tiny muted">' + p.pct + '% مكتمل · ' + fmtNum(p.read) + '/' + fmtNum(p.total) + ' درس</span>' +
        '<div style="display:flex;gap:6px">' +
          '<button class="btn sm ghost icon" data-act="del-book" data-id="' + b.id + '" title="حذف">' + ICON.trash + '</button>' +
          '<a class="btn sm primary" href="#/b/' + b.id + '">افتح</a>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderLibrary() {
    const db = S.db;
    const books = db.books;
    return '' +
    '<section class="hero">' +
      '<div class="hero-copy">' +
        '<span class="kicker">' + ICON.book + ' منصة تعلّم شخصية</span>' +
        '<h1>حوّل أي كتاب إلى <em>دروس واختبارات</em> وخطة مذاكرة</h1>' +
        '<p>ارفع كتاب PDF أو الصق نص، والمنصة تقطّعه لدروس، وتطلع لك ملخص ومصطلحات كل درس، وتولّد اختبار حقيقي من نص الكتاب، وتبني خطة مذاكرة على قد وقتك.</p>' +
        '<div class="hero-steps">' +
          '<div class="step"><b>1</b> ارفع الكتاب</div>' +
          '<div class="step"><b>2</b> اقرأ وافهم</div>' +
          '<div class="step"><b>3</b> اختبر نفسك</div>' +
          '<div class="step"><b>4</b> امشِ على الخطة</div>' +
        '</div>' +
      '</div>' +
      '<div class="dropzone" id="dropzone" data-act="pick-file">' +
        '<div class="dz-icon">' + ICON.upload + '</div>' +
        '<h3>ارفع كتابك (PDF)</h3>' +
        '<p>اسحب الملف هنا أو اضغط للاختيار. كل التحليل بيحصل على جهازك، والملف مش بيترفع لأي سيرفر.</p>' +
        '<div class="dz-actions">' +
          '<button class="btn primary sm" data-act="pick-file">اختار ملف</button>' +
          '<button class="btn sm" data-act="paste-open">الصق نص بدل كده</button>' +
        '</div>' +
        '<input type="file" id="fileInput" accept="application/pdf,.pdf,text/plain,.txt" hidden>' +
      '</div>' +
    '</section>' +
    renderStats(db) +
    '<h2 class="section-title"><span class="dot"></span> مكتبتك</h2>' +
    (books.length
      ? '<div class="books">' + books.map(renderBookCard).join('') + '</div>'
      : '<div class="empty">مكتبتك فاضية لسه. ارفع أول كتاب وابدأ.</div>');

  }

  /* ------------------------------ درس ------------------------------ */
  function lessonNav(book, activeId) {
    return '<aside class="panel side">' +
      '<div class="book-head">' +
        '<div class="cover">' + esc((book.title || 'ك').trim().charAt(0)) + '</div>' +
        '<div><h2>' + esc(book.title) + '</h2><div class="sub">' + fmtNum(book.lessons.length) + ' درس · ' + fmtNum(book.pages) + ' صفحة</div></div>' +
      '</div>' +
      '<div class="progress-line"><i style="width:' + St.bookProgress(book).pct + '%"></i></div>' +
      '<div class="tiny muted" style="margin:7px 0 4px">' + St.bookProgress(book).pct + '% مكتمل</div>' +
      '<div class="lesson-list">' +
        book.lessons.map(l => {
          const pr = book.progress[l.id] || {};
          return '<a class="lesson-item' + (l.id === activeId ? ' active' : '') + (pr.read ? ' done' : '') + '" href="#/b/' + book.id + '/l/' + l.id + '">' +
            '<span class="n">' + (pr.read ? '✓' : l.n) + '</span>' +
            '<span class="t">' + esc(l.title) + '</span>' +
          '</a>';
        }).join('') +
      '</div>' +
      '<div class="side-foot">' +
        '<a class="btn sm" href="#/b/' + book.id + '/plan">' + ICON.calendar + ' خطة المذاكرة</a>' +
        '<a class="btn sm ghost" href="#/">المكتبة</a>' +
      '</div>' +
    '</aside>';
  }

  function renderAside(book, lesson) {
    const terms = (lesson.terms || []).slice(0, 5);
    const suggests = terms.slice(0, 3).map(t => 'إيه المقصود بـ ' + t.display + '؟');
    return '<div class="aside">' +
      '<section class="panel">' +
        '<h2 class="section-title"><span class="dot"></span> اسأل الدرس</h2>' +
        '<form class="ask" id="askForm"><input id="askInput" type="text" placeholder="اكتب سؤالك من الدرس…" autocomplete="off"><button class="btn sm primary" type="submit">اسأل</button></form>' +
        '<div class="suggest" id="askSuggest">' + suggests.map(q => '<button type="button" data-act="ask-chip" data-q="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>' +
        '<div id="askAnswer"></div>' +
      '</section>' +
      '<section class="panel">' +
        '<h2 class="section-title"><span class="dot"></span> ملخص الدرس</h2>' +
        (lesson.summary && lesson.summary.length
          ? '<ul class="summary-list">' + lesson.summary.slice(0, 4).map(s => '<li>' + esc(s) + '</li>').join('') + '</ul>'
          : '<p class="tiny muted">الدرس قصير، مفيش ملخص كفاية.</p>') +
      '</section>' +
      '<section class="panel">' +
        '<h2 class="section-title"><span class="dot"></span> المصطلحات المهمة</h2>' +
        (terms.length
          ? terms.map(t => '<div class="term"><b>' + esc(t.display) + '</b><span>' + esc(t.clue || '') + '</span></div>').join('')
          : '<p class="tiny muted">مفيش مصطلحات متكررة كفاية في الدرس ده.</p>') +
      '</section>' +
    '</div>';
  }

  function renderLessonBody(lesson) {
    const paras = lesson.paragraphs || [];
    return '<div class="prose fs-' + (S.db.settings.fontSize || 2) + '" id="prose">' +
      paras.map((p, i) => '<p' + (i === 0 ? ' class="lead"' : '') + '>' + esc(p) + '</p>').join('') +
    '</div>';
  }

  function renderQuizArea(book, lesson) {
    const q = S.quiz;
    if (!q || q.lessonId !== lesson.id) {
      const pool = book.termPool || [];
      return '<div class="quiz">' +
        '<div class="q-head"><span class="q-count">اختبار مولّد من نص الدرس · ' + fmtNum((lesson.terms || []).length) + ' مصطلح</span></div>' +
        '<h2 style="margin:0 0 10px;font-size:20px">جاهز تختبر نفسك في «' + esc(lesson.title) + '»؟</h2>' +
        '<p class="muted" style="font-size:13.5px;max-width:60ch">الأسئلة بتتولّد من جمل الدرس نفسه: بنشيل مصطلح مهم ونسيب مكانه فراغ، وبتختار الكلمة الصح من ٤ اختيارات. كل سؤال بيوريك الجملة الأصلية بعد الإجابة.</p>' +
        '<div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">' +
          '<button class="btn primary" data-act="quiz-start" data-lesson="' + lesson.id + '">' + ICON.quiz + ' ابدأ الاختبار</button>' +
          (book.progress[lesson.id] && book.progress[lesson.id].quizBest
            ? '<span class="chip accent">أفضل نتيجة: ' + book.progress[lesson.id].quizBest + ' من ' + (book.progress[lesson.id].quizTotal || 0) + '</span>'
            : '') +
        '</div>' +
      '</div>';
    }
    if (q.done) {
      const pct = Math.round((q.score / q.questions.length) * 100);
      const circ = 2 * Math.PI * 58;
      return '<div class="result">' +
        '<div class="ring"><svg width="132" height="132" viewBox="0 0 132 132">' +
          '<circle cx="66" cy="66" r="58" fill="none" stroke="#131924" stroke-width="10"/>' +
          '<circle cx="66" cy="66" r="58" fill="none" stroke="url(#g1)" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + circ + '" stroke-dashoffset="' + (circ * (1 - pct / 100)) + '"/>' +
          '<defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b06bff"/><stop offset="1" stop-color="#7c4dff"/></linearGradient></defs>' +
        '</svg><div class="val">' + pct + '%<small>' + q.score + ' من ' + q.questions.length + '</small></div></div>' +
        '<h2 style="margin:0 0 6px;font-size:20px">' + (pct >= 80 ? 'ممتاز! الدرس ثابت' : pct >= 50 ? 'كويس، محتاج مراجعة بسيطة' : 'ارجع للدرس واقرأه تاني') + '</h2>' +
        '<p class="muted tiny" style="max-width:52ch;margin:0 auto 18px">النتيجة اتحفظت في تقدّمك. تقدر تعيد الاختبار في أي وقت بأسئلة جديدة من نفس الدرس.</p>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
          '<button class="btn primary" data-act="quiz-start" data-lesson="' + lesson.id + '">أعد المحاولة</button>' +
          '<button class="btn" data-act="quiz-review">راجع الإجابات</button>' +
          '<button class="btn ghost" data-act="tab" data-tab="lesson">ارجع للشرح</button>' +
        '</div>' +
        '<div id="quizReview" class="hidden" style="text-align:start;margin-top:18px">' +
          q.questions.map((qq, i) => {
            const ok = q.answers[i] === qq.answer;
            return '<div class="feedback ' + (ok ? 'ok' : 'bad') + '" style="margin-bottom:8px">' +
              '<b>' + (i + 1) + '. ' + (ok ? 'صح' : 'غلط — الصح: ' + esc(qq.options[qq.answer])) + '</b><br>' +
              '<span class="muted">' + esc(qq.source) + '</span></div>';
          }).join('') +
        '</div>' +
      '</div>';
    }
    const cur = q.questions[q.idx];
    const answered = q.selected !== null && q.selected !== undefined;
    return '<div class="quiz">' +
      '<div class="q-head"><span class="q-count">سؤال ' + fmtNum(q.idx + 1) + ' من ' + fmtNum(q.questions.length) + '</span>' +
        '<span class="chip blue">' + esc(lesson.title) + '</span></div>' +
      '<div class="progress-line" style="margin-bottom:16px"><i style="width:' + Math.round((q.idx / q.questions.length) * 100) + '%"></i></div>' +
      '<p class="q-text">' + esc(cur.q).replace('⟦…⟧', '<span class="blank">؟</span>') + '</p>' +
      '<div class="opts">' +
        cur.options.map((o, i) => {
          let cls = 'opt';
          if (answered) {
            if (i === cur.answer) cls += ' ok';
            else if (i === q.selected) cls += ' bad';
          }
          return '<button class="' + cls + '" data-act="quiz-pick" data-i="' + i + '"' + (answered ? ' disabled' : '') + '>' +
            '<span class="k">' + 'أبجد'.charAt(i) + '</span><span>' + esc(o) + '</span></button>';
        }).join('') +
      '</div>' +
      (answered
        ? '<div class="feedback ' + (q.selected === cur.answer ? 'ok' : 'bad') + '">' +
            (q.selected === cur.answer ? 'صح ✔' : 'الإجابة الصح: ' + esc(cur.options[cur.answer])) +
            '<div class="muted" style="margin-top:4px">من الدرس: ' + esc(cur.source) + '</div>' +
          '</div>' +
          '<div style="margin-top:14px"><button class="btn primary" data-act="quiz-next">' +
            (q.idx + 1 >= q.questions.length ? 'شوف النتيجة' : 'السؤال التالي') + '</button></div>'
        : '') +
    '</div>';
  }

  function renderLesson(book, lessonId) {
    const lesson = book.lessons.find(l => l.id === lessonId) || book.lessons[0];
    if (!lesson) return '<div class="empty">الكتاب ده مفيهوش دروس.</div>';
    const pr = book.progress[lesson.id] || {};
    const tab = S.tab === 'quiz' ? 'quiz' : 'lesson';
    return '<div class="workspace">' +
      lessonNav(book, lesson.id) +
      '<section class="panel reader">' +
        '<div class="lesson-kicker">' +
          '<span class="chip accent">الدرس ' + fmtNum(lesson.n) + ' من ' + fmtNum(book.lessons.length) + '</span>' +
          (lesson.pageFrom ? '<span>صفحة <span dir="ltr">' + fmtNum(lesson.pageFrom) + (lesson.pageTo && lesson.pageTo !== lesson.pageFrom ? '–' + fmtNum(lesson.pageTo) : '') + '</span></span>' : '') +
          '<span>' + fmtNum(lesson.words) + ' كلمة</span>' +
          '<span>~' + fmtNum(lesson.minutes) + ' دقيقة قراءة</span>' +
        '</div>' +
        '<h1>' + esc(lesson.title) + '</h1>' +
        '<div class="tabs">' +
          '<button class="tab' + (tab === 'lesson' ? ' active' : '') + '" data-act="tab" data-tab="lesson">الشرح</button>' +
          '<button class="tab' + (tab === 'quiz' ? ' active' : '') + '" data-act="tab" data-tab="quiz">الاختبار</button>' +
        '</div>' +
        (tab === 'quiz' ? renderQuizArea(book, lesson) : renderLessonBody(lesson)) +
        (tab === 'lesson'
          ? '<div class="reader-foot">' +
              '<button class="btn ' + (pr.read ? '' : 'primary') + '" data-act="toggle-read" data-lesson="' + lesson.id + '">' +
                ICON.check + (pr.read ? 'تم القراءة' : 'علّم كدرس مقروء') + '</button>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                '<button class="btn ghost sm icon" data-act="font-down" title="تصغير الخط">أ−</button>' +
                '<button class="btn ghost sm icon" data-act="font-up" title="تكبير الخط">أ+</button>' +
                '<button class="btn sm" data-act="tab" data-tab="quiz">' + ICON.quiz + ' اختبرني</button>' +
              '</div>' +
            '</div>'
          : '') +
      '</section>' +
      renderAside(book, lesson) +
    '</div>';
  }

  /* ------------------------------ الخطة ------------------------------ */
  function taskLabel(book, t) {
    const l = book.lessons.find(x => x.id === t.lessonId);
    const name = l ? l.title : 'درس محذوف';
    if (t.type === 'read') return 'اقرأ: ' + name;
    if (t.type === 'quiz') return 'اختبار: ' + name;
    return 'مراجعة سريعة: ' + name;
  }

  function defaultExam() {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return P.dayKey(d);
  }

  function renderPlan(book) {
    const plan = book.plan;
    const today = P.dayKey(new Date());
    const form = '<section class="panel" style="padding:18px">' +
      '<h2 class="section-title"><span class="dot"></span> إعدادات الخطة</h2>' +
      '<div class="form-row"><label>تاريخ الاختبار / آخر يوم للمذاكرة</label>' +
        '<input type="date" id="planExam" value="' + (plan ? plan.examDate : defaultExam()) + '">' +
        '<div class="tiny muted" id="planExamHint">' + esc(fmtDate(P.parseDate(plan ? plan.examDate : defaultExam()) || new Date())) + '</div></div>' +
      '<div class="form-row"><label>دقايق المذاكرة في اليوم</label>' +
        '<select id="planMinutes">' +
          [15, 25, 40, 60, 90, 120].map(m => '<option value="' + m + '"' + (plan && plan.minutesPerDay === m ? ' selected' : (m === 25 && !plan ? ' selected' : '')) + '>' + m + ' دقيقة</option>').join('') +
        '</select></div>' +
      '<button class="btn primary" style="width:100%;justify-content:center" data-act="plan-build">' +
        (plan ? 'حدّث الخطة' : 'ابنِ الخطة') + '</button>' +
      (plan ? '<div class="tiny muted" style="margin-top:12px;line-height:1.9">الخطة بتوزّع ' + fmtNum(book.lessons.length) + ' درس على ' + fmtNum(plan.days.length) + ' يوم، وبتحط مراجعة بعد يومين وخمسة أيام من كل درس.</div>' : '') +
    '</section>';

    let body = '<div class="empty">لسه مفيش خطة. حدّد تاريخ الاختبار وقد إيه دقايق معاك في اليوم، والخطة هتتوزع على الأيام.</div>';
    if (plan) {
      const pr = P.planProgress(plan);
      const left = P.diffDays(P.parseDate(plan.examDate), new Date());
      body = '<section class="panel" style="padding:18px;margin-bottom:14px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
          '<div><b style="font-size:15px">' + fmtNum(plan.days.length) + ' يوم مذاكرة</b>' +
          '<div class="tiny muted">باقي ' + (left > 0 ? fmtNum(left) + ' يوم' : 'الموعد وصل') + ' · ' + fmtNum(plan.minutesPerDay) + ' دقيقة/يوم · ' + fmtNum(plan.totalMinutes) + ' دقيقة إجمالي</div></div>' +
          '<span class="chip accent">' + pr.pct + '% خلصت</span>' +
        '</div>' +
        '<div class="progress-line" style="margin-top:12px"><i style="width:' + pr.pct + '%"></i></div>' +
        (plan.overloaded ? '<div class="feedback bad" style="margin-top:12px">الوقت مش كافي لكل الدروس قبل الموعد. الخطة بتحشر الدروس في آخر يوم؛ زوّد الدقايق اليومية أو أخّر الموعد.</div>' : '') +
      '</section>' +
      '<div class="days">' + plan.days.map((d, di) => {
        const doneCount = d.tasks.filter(t => t.done).length;
        return '<div class="day' + (d.date === today ? ' today' : '') + '">' +
          '<div class="day-head"><b>' + fmtDate(P.parseDate(d.date)) + (d.date === today ? ' · النهارده' : '') + '</b>' +
            '<span>' + doneCount + '/' + d.tasks.length + ' · ' + d.tasks.reduce((a, t) => a + t.minutes, 0) + ' دقيقة</span></div>' +
          (d.tasks.length ? d.tasks.map((t, ti) =>
            '<label class="task' + (t.done ? ' done' : '') + '">' +
              '<input type="checkbox" data-act="plan-task" data-day="' + di + '" data-task="' + ti + '"' + (t.done ? ' checked' : '') + '>' +
              '<span class="tt">' + esc(taskLabel(book, t)) + '</span>' +
              '<span class="tag ' + t.type + '">' + (t.type === 'read' ? 'قراءة' : t.type === 'quiz' ? 'اختبار' : 'مراجعة') + '</span>' +
              '<span class="tiny muted">' + t.minutes + 'د</span>' +
            '</label>').join('')
          : '<div class="tiny muted">يوم راحة</div>') +
        '</div>';
      }).join('') + '</div>';
    }

    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;flex-wrap:wrap">' +
        '<div><h1 style="margin:0;font-size:24px">خطة مذاكرة: ' + esc(book.title) + '</h1>' +
        '<div class="tiny muted">مبنية على عدد دروس الكتاب ووقتك اليومي</div></div>' +
        '<a class="btn" href="#/b/' + book.id + '">' + ICON.arrow + ' ارجع للدروس</a>' +
      '</div>' +
      '<div class="plan-grid">' + form + '<div>' + body + '</div></div>';
  }

  /* ------------------------------ الرسم ------------------------------ */
  function renderCrumbs(route, book) {
    const el = $('#crumbs');
    if (route.view === 'library') { el.innerHTML = '<span class="crumb current">المكتبة</span>'; return; }
    if (!book) { el.innerHTML = ''; return; }
    let html = '<a class="crumb" href="#/">المكتبة</a><span class="sep">/</span>' +
      '<a class="crumb" href="#/b/' + book.id + '">' + esc(book.title) + '</a>';
    if (route.view === 'plan') html += '<span class="sep">/</span><span class="crumb current">خطة المذاكرة</span>';
    if (route.view === 'lesson') {
      const l = book.lessons.find(x => x.id === (route.lessonId || (book.lessons[0] || {}).id));
      if (l) html += '<span class="sep">/</span><span class="crumb current">' + esc(l.title) + '</span>';
    }
    el.innerHTML = html;
  }

  function renderTopActions(route, book) {
    const el = $('#topActions');
    const btns = [];
    btns.push('<button class="btn sm" data-act="pick-file">' + ICON.plus + ' <span>أضف كتاب</span></button>');
    if (route.view === 'lesson' && book) btns.push('<a class="btn sm ghost" href="#/b/' + book.id + '/plan">' + ICON.calendar + ' <span>الخطة</span></a>');
    btns.push('<button class="btn sm ghost icon" data-act="settings" title="إعدادات">' + ICON.gear + '</button>');
    el.innerHTML = btns.join('');
  }

  function render() {
    const route = parseHash();
    const book = route.bookId ? St.getBook(S.db, route.bookId) : null;
    renderCrumbs(route, book);
    renderTopActions(route, book);
    const view = $('#view');
    if (route.view === 'library') view.innerHTML = renderLibrary();
    else if (!book) view.innerHTML = '<div class="empty">الكتاب ده مش موجود. <a href="#/" style="color:var(--accent)">ارجع للمكتبة</a></div>';
    else if (route.view === 'plan') view.innerHTML = renderPlan(book);
    else view.innerHTML = renderLesson(book, route.lessonId || (book.lessons[0] || {}).id);
    if (route.view === 'library') bindFileInput();
  }

  function bindFileInput() {
    const input = $('#fileInput');
    if (input && !input._bound) {
      input._bound = true;
      input.addEventListener('change', e => {
        const f = e.target.files && e.target.files[0];
        if (f) importFile(f);
        e.target.value = '';
      });
    }
  }

  /* ------------------------------ الاستيراد ------------------------------ */
  function showBusy(text) {
    const el = $('#busyOverlay');
    if (el) { $('#busyText').textContent = text; el.classList.remove('hidden'); }
  }
  function hideBusy() {
    const el = $('#busyOverlay');
    if (el) el.classList.add('hidden');
  }

  function ensureOverlay() {
    if ($('#busyOverlay')) return;
    const div = doc.createElement('div');
    div.className = 'modal-back hidden';
    div.id = 'busyOverlay';
    div.innerHTML = '<div class="modal" style="max-width:420px;text-align:center"><div class="spinner" style="margin:0 auto 14px"></div>' +
      '<h3 id="busyText">جاري التحليل…</h3><p class="sub" id="busySub">بنقرا الكتاب ونقطّعه لدروس.</p></div>';
    doc.body.appendChild(div);
  }

  async function importFile(file) {
    if (S.busy) return;
    S.busy = true;
    ensureOverlay();
    showBusy('بنقرا الملف…');
    try {
      const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
      let extracted;
      const t0 = performance.now();
      if (isPdf) {
        extracted = await root.KAPdf.extractPdf(file, {
          onProgress: (p, total) => {
            const sub = $('#busySub');
            if (sub) sub.textContent = 'صفحة ' + p + ' من ' + total;
            showBusy('بنستخرج النص…');
          }
        });
      } else {
        extracted = await root.KAPdf.readTxt(file);
      }
      const tExtract = Math.round(performance.now() - t0);
      const totalChars = extracted.pages.reduce((a, p) => a + p.lines.map(l => (typeof l === 'string' ? l : l.t)).join(' ').length, 0);
      if (totalChars < 400) throw new Error('no-text');
      showBusy('بنقسّم لدروس ونحلل…');
      const metaTitle = extracted.meta && extracted.meta.Title ? String(extracted.meta.Title).trim() : '';
      const fileTitle = file.name.replace(/\.(pdf|txt)$/i, '').replace(/[_-]+/g, ' ').trim()
        .replace(/\b([a-z])([a-z]*)/g, (m, a, b) => a.toUpperCase() + b);
      const title = (metaTitle && metaTitle.length > 2 && !/^(untitled|document|book\d*)$/i.test(metaTitle)) ? metaTitle : fileTitle;
      const book = A.analyzeBook({
        title: title || 'كتاب بدون عنوان',
        pages: extracted.pages,
        source: isPdf ? 'pdf' : 'txt'
      });
      console.info('[ka] extract ' + tExtract + 'ms, analyze ' + Math.round(performance.now() - t0 - tExtract) + 'ms, lessons ' + book.lessons.length);
      S.db = St.addBook(S.db, book);
      const res = St.save(S.db);
      S.idfCache.delete(book.id);
      hideBusy();
      if (!res.ok) toast(res.error === 'quota' ? 'الكتاب كبير على التخزين المحلي — ممكن تمسح كتب قديمة' : 'مشكلة في الحفظ', 4000);
      else toast('تم: ' + book.lessons.length + ' درس جاهز');
      location.hash = '#/b/' + book.id;
      render();
    } catch (err) {
      hideBusy();
      console.error(err);
      if (String(err && err.message) === 'no-text') toast('الملف ده مفيهوش نص قابل للقراءة (يمكن يكون صور ممسوحة)', 4200);
      else toast('مش عارف أقرا الملف ده: ' + (err && err.message ? err.message : 'خطأ'), 4200);
    } finally {
      S.busy = false;
    }
  }

  async function importText(text, title) {
    if (S.busy) return;
    S.busy = true;
    ensureOverlay();
    showBusy('بنحلل النص…');
    try {
      const pages = root.KAPdf.pagesFromText(text);
      if (pages.pages.reduce((a, p) => a + p.lines.join(' ').length, 0) < 300) throw new Error('short');
      const book = A.analyzeBook({ title: title || 'نص ملصوق', pages: pages.pages, source: 'text' });
      S.db = St.addBook(S.db, book);
      St.save(S.db);
      hideBusy();
      closeModal();
      toast('تم: ' + book.lessons.length + ' درس جاهز');
      location.hash = '#/b/' + book.id;
      render();
    } catch (e) {
      hideBusy();
      toast('النص قصير جدًا أو مش مفهوم', 3200);
    } finally {
      S.busy = false;
    }
  }

  /* ------------------------------ المودالات ------------------------------ */
  function openModal(html) {
    closeModal();
    const div = doc.createElement('div');
    div.className = 'modal-back';
    div.id = 'modal';
    div.innerHTML = '<div class="modal">' + html + '</div>';
    div.addEventListener('click', e => { if (e.target === div) closeModal(); });
    doc.body.appendChild(div);
    const ta = $('#pasteText', div);
    if (ta) ta.focus();
  }
  function closeModal() {
    const m = $('#modal');
    if (m) m.remove();
  }

  function pasteModal() {
    openModal(
      '<h3>الصق نص الكتاب</h3>' +
      '<p class="sub">لو معاك نص جاهز (منسوخ من كتاب أو مقال)، الصقه هنا والمنصة هتقسّمه لدروس.</p>' +
      '<input id="pasteTitle" type="text" placeholder="عنوان الكتاب (اختياري)" style="width:100%;height:40px;border-radius:10px;background:#0b0f15;border:1px solid var(--line);padding:0 12px;margin-bottom:10px">' +
      '<textarea id="pasteText" placeholder="النص…"></textarea>' +
      '<div class="modal-actions"><button class="btn primary" data-act="paste-do">حلّل النص</button>' +
      '<button class="btn ghost" data-act="modal-close">إلغاء</button></div>'
    );
  }

  function settingsModal() {
    const s = S.db.settings;
    const size = St.usage(S.db);
    openModal(
      '<h3>إعدادات</h3>' +
      '<p class="sub">البيانات كلها محفوظة في متصفحك (localStorage) — مفيش سيرفر ولا حساب.</p>' +
      '<div class="form-row"><label>حجم خط القراءة</label>' +
        '<select id="setFont">' +
          [[1, 'صغير'], [2, 'متوسط'], [3, 'كبير']].map(([v, n]) => '<option value="' + v + '"' + (s.fontSize === v ? ' selected' : '') + '>' + n + '</option>').join('') +
        '</select></div>' +
      '<div class="tiny muted" style="margin:10px 0 16px">حجم البيانات المحفوظة: ' + Math.round(size / 1024) + ' كيلوبايت</div>' +
      '<div class="modal-actions" style="flex-wrap:wrap">' +
        '<button class="btn" data-act="export">صدّر المكتبة (JSON)</button>' +
        '<button class="btn ghost" data-act="modal-close">إغلاق</button>' +
      '</div>'
    );
  }

  /* ------------------------------ الأحداث ------------------------------ */
  function pickFile() {
    const input = $('#fileInput');
    if (input) { input.click(); return; }
    const tmp = doc.createElement('input');
    tmp.type = 'file';
    tmp.accept = 'application/pdf,.pdf,.txt';
    tmp.onchange = () => { const f = tmp.files && tmp.files[0]; if (f) importFile(f); };
    tmp.click();
  }

  function currentBook() {
    const r = parseHash();
    return r.bookId ? St.getBook(S.db, r.bookId) : null;
  }
  function currentLesson() {
    const r = parseHash();
    const b = currentBook();
    if (!b) return null;
    return b.lessons.find(l => l.id === r.lessonId) || b.lessons[0];
  }

  function startQuiz(lessonId) {
    const book = currentBook();
    const lesson = book.lessons.find(l => l.id === lessonId);
    const qs = A.buildQuiz(lesson, book.termPool || [], { count: 6 });
    if (!qs.length) { toast('الدرس ده قصير، مش قادر أولّد أسئلة كفاية', 3200); return; }
    S.quiz = { lessonId, questions: qs, idx: 0, selected: null, answers: [], score: 0, done: false };
    S.tab = 'quiz';
    render();
  }

  function bindEvents() {
    doc.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      const act = el.getAttribute('data-act');
      const book = currentBook();
      const lesson = currentLesson();

      if (act === 'pick-file') { e.preventDefault(); pickFile(); }
      else if (act === 'paste-open') { e.preventDefault(); pasteModal(); }
      else if (act === 'paste-do') {
        const text = ($('#pasteText') || {}).value || '';
        const title = ($('#pasteTitle') || {}).value || '';
        if (text.trim().length < 400) { toast('النص قصير جدًا'); return; }
        importText(text, title.trim());
      }
      else if (act === 'modal-close') closeModal();
      else if (act === 'settings') settingsModal();
      else if (act === 'export') {
        const blob = new Blob([JSON.stringify(S.db, null, 2)], { type: 'application/json' });
        const a = doc.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'kira-academy-library.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      }
      else if (act === 'tab') { S.tab = el.getAttribute('data-tab'); render(); }
      else if (act === 'font-up' || act === 'font-down') {
        const cur = S.db.settings.fontSize || 2;
        S.db.settings.fontSize = Math.max(1, Math.min(3, cur + (act === 'font-up' ? 1 : -1)));
        St.save(S.db); render();
      }
      else if (act === 'toggle-read') {
        const lid = el.getAttribute('data-lesson');
        const p = (book.progress[lid] || {});
        St.markRead(S.db, book.id, lid, !p.read);
        St.save(S.db); render();
        toast(p.read ? 'شيلنا علامة القراءة' : 'تم تعليم الدرس كمقروء');
      }
      else if (act === 'quiz-start') { startQuiz(el.getAttribute('data-lesson')); }
      else if (act === 'quiz-pick') {
        const q = S.quiz; if (!q || q.selected !== null) return;
        const i = Number(el.getAttribute('data-i'));
        q.selected = i;
        q.answers[q.idx] = i;
        if (i === q.questions[q.idx].answer) q.score++;
        render();
      }
      else if (act === 'quiz-next') {
        const q = S.quiz;
        q.idx++;
        q.selected = null;
        if (q.idx >= q.questions.length) {
          q.done = true;
          St.saveQuiz(S.db, book.id, q.lessonId, q.score, q.questions.length);
          St.save(S.db);
        }
        render();
      }
      else if (act === 'quiz-review') {
        const r = $('#quizReview'); if (r) r.classList.toggle('hidden');
      }
      else if (act === 'ask-chip') {
        const q = el.getAttribute('data-q');
        ask(q);
      }
      else if (act === 'plan-build') {
        const exam = ($('#planExam') || {}).value;
        const mins = Number(($('#planMinutes') || {}).value || 25);
        if (!exam) { toast('اختار تاريخ الاختبار الأول'); return; }
        const plan = P.buildPlan(book, { examDate: exam, minutesPerDay: mins });
        if (plan.error) { toast('تاريخ غير صالح'); return; }
        book.plan = plan;
        St.save(S.db);
        render();
        toast('الخطة جاهزة: ' + plan.days.length + ' يوم');
      }
      else if (act === 'plan-task') {
        // handled by change event
      }
      else if (act === 'del-book') {
        const id = el.getAttribute('data-id');
        const b = St.getBook(S.db, id);
        openModal('<h3>حذف «' + esc(b ? b.title : '') + '»؟</h3><p class="sub">هيتحذف الكتاب وتقدّمك فيه من المتصفح. مفيش رجوع.</p>' +
          '<div class="modal-actions"><button class="btn primary" data-act="del-yes" data-id="' + id + '">احذف</button>' +
          '<button class="btn ghost" data-act="modal-close">إلغاء</button></div>');
      }
      else if (act === 'del-yes') {
        const id = el.getAttribute('data-id');
        St.removeBook(S.db, id); St.save(S.db);
        S.idfCache.delete(id);
        closeModal(); render(); toast('تم الحذف');
      }
    });

    doc.addEventListener('change', e => {
      const el = e.target.closest('[data-act="plan-task"]');
      if (el) {
        const book = currentBook();
        if (!book || !book.plan) return;
        const di = Number(el.getAttribute('data-day'));
        const ti = Number(el.getAttribute('data-task'));
        book.plan.days[di].tasks[ti].done = el.checked;
        St.save(S.db);
        render();
        return;
      }
      if (e.target && e.target.id === 'planExam') {
        const hint = $('#planExamHint');
        const d = P.parseDate(e.target.value);
        if (hint && d) hint.textContent = fmtDate(d);
      }
      const font = e.target.closest('#setFont');
      if (font) { S.db.settings.fontSize = Number(font.value); St.save(S.db); render(); }
    });

    doc.addEventListener('submit', e => {
      if (e.target && e.target.id === 'askForm') {
        e.preventDefault();
        const v = ($('#askInput') || {}).value || '';
        ask(v);
      }
    });

    // drag & drop
    doc.addEventListener('dragover', e => {
      const dz = e.target.closest('#dropzone');
      if (dz) { e.preventDefault(); dz.classList.add('drag'); }
    });
    doc.addEventListener('dragleave', e => {
      const dz = e.target.closest('#dropzone');
      if (dz) dz.classList.remove('drag');
    });
    doc.addEventListener('drop', e => {
      const dz = e.target.closest('#dropzone');
      if (!dz) return;
      e.preventDefault();
      dz.classList.remove('drag');
      const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) importFile(f);
    });

    window.addEventListener('hashchange', () => {
      S.tab = 'lesson';
      S.quiz = null;
      render();
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    });
  }

  function ask(q) {
    const book = currentBook();
    const lesson = currentLesson();
    if (!book || !lesson) return;
    const box = $('#askAnswer');
    const query = String(q || '').trim();
    if (!query) { if (box) box.innerHTML = '<div class="answer">اكتب سؤال الأول.</div>'; return; }
    const res = A.search(lesson, query, idf(book));
    if (!box) return;
    if (!res.ok) {
      box.innerHTML = '<div class="answer">' +
        (res.reason === 'empty' ? 'اكتب سؤال من نص الدرس.' :
          'مالقيتش إجابة واضحة للسؤال ده في الدرس. جرّب تسأل بكلمات من الدرس نفسه.' +
          (res.closest ? '<span class="src">أقرب جملة: ' + esc(res.closest) + '</span>' : '')) +
      '</div>';
      return;
    }
    box.innerHTML = '<div class="answer">' + A.highlight(res.answer, query) +
      '<span class="src">من نص الدرس · ' + esc(res.source) + '</span></div>';
  }

  const UI = {
    S, render, importFile, importText, ask, toast,
    init(db) {
      S.db = db;
      ensureOverlay();
      bindEvents();
      render();
    }
  };
  root.KAUI = UI;
})(window);
