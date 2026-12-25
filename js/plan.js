/* KIRA Academy — مولّد خطة المذاكرة (توزيع حقيقي للدروس على الأيام + مراجعة متباعدة) */
(function (root) {
  'use strict';

  function startOfDay(d) {
    const x = new Date(d.getTime());
    x.setHours(0, 0, 0, 0);
    return x;
  }
  function addDays(d, n) {
    const x = new Date(d.getTime());
    x.setDate(x.getDate() + n);
    return x;
  }
  function dayKey(d) {
    const x = d instanceof Date ? d : new Date(d);
    const m = String(x.getMonth() + 1).padStart(2, '0');
    const day = String(x.getDate()).padStart(2, '0');
    return x.getFullYear() + '-' + m + '-' + day;
  }
  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return isNaN(d.getTime()) ? null : d;
  }
  function diffDays(a, b) {
    return Math.round((startOfDay(a) - startOfDay(b)) / 86400000);
  }

  const REVIEW_GAP = [2, 5];

  function buildPlan(book, opts) {
    const o = opts || {};
    const start = startOfDay(o.startDate ? new Date(o.startDate) : new Date());
    const exam = parseDate(o.examDate);
    if (!exam) return { error: 'exam-date' };
    const minutes = Math.max(10, Math.min(600, Number(o.minutesPerDay) || 30));
    let daysCount = diffDays(exam, start);
    if (daysCount < 1) daysCount = 1;
    if (daysCount > 180) daysCount = 180;

    const lessons = book.lessons || [];
    const queue = [];
    for (const l of lessons) {
      queue.push({ type: 'read', lessonId: l.id, minutes: Math.max(2, Math.round(l.minutes)) });
      queue.push({ type: 'quiz', lessonId: l.id, minutes: 4 });
    }
    const days = [];
    for (let i = 0; i < daysCount; i++) {
      days.push({ date: dayKey(addDays(start, i)), tasks: [] });
    }
    // توزيع الدروس بالترتيب على الأيام
    let di = 0, used = 0;
    for (const task of queue) {
      if (di >= days.length) di = days.length - 1;
      const cap = minutes;
      if (used > 0 && used + task.minutes > cap && di < days.length - 1) { di++; used = 0; }
      days[di].tasks.push({ ...task, done: false });
      used += task.minutes;
    }
    // مراجعة متباعدة
    days.forEach((d, i) => {
      for (const t of d.tasks.slice()) {
        if (t.type !== 'read') continue;
        for (const gap of REVIEW_GAP) {
          const j = i + gap;
          if (j < days.length) days[j].tasks.push({ type: 'review', lessonId: t.lessonId, minutes: 5, done: false, from: d.date });
        }
      }
    });
    // ترتيب مهام كل يوم: قراءة، اختبار، مراجعة
    const order = { read: 0, quiz: 1, review: 2 };
    days.forEach(d => d.tasks.sort((a, b) => order[a.type] - order[b.type]));

    const totalMinutes = days.reduce((a, d) => a + d.tasks.reduce((x, t) => x + t.minutes, 0), 0);
    const capacity = days.length * minutes;
    return {
      examDate: dayKey(exam),
      startDate: dayKey(start),
      minutesPerDay: minutes,
      days,
      totalMinutes,
      capacity,
      overloaded: totalMinutes > capacity,
      createdAt: new Date().toISOString()
    };
  }

  function planProgress(plan) {
    if (!plan || !plan.days) return { done: 0, total: 0, pct: 0 };
    let done = 0, total = 0;
    for (const d of plan.days) for (const t of d.tasks) { total++; if (t.done) done++; }
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function todayTasks(plan, date) {
    if (!plan) return null;
    const key = dayKey(date || new Date());
    return plan.days.find(d => d.date === key) || null;
  }

  const api = { buildPlan, planProgress, todayTasks, dayKey, addDays, startOfDay, diffDays, parseDate };
  root.KAPlan = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
