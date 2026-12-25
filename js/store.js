/* KIRA Academy — تخزين محلي (localStorage) لكل المكتبة والتقدّم والخطة */
(function (root) {
  'use strict';
  const KEY = 'kira-academy-v1';

  function blank() { return { version: 1, books: [], settings: { fontSize: 2 }, updatedAt: new Date().toISOString() }; }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      const db = JSON.parse(raw);
      if (!db || !Array.isArray(db.books)) return blank();
      db.settings = db.settings || { fontSize: 2 };
      return db;
    } catch (e) {
      console.warn('تعذّر قراءة التخزين المحلي', e);
      return blank();
    }
  }

  function save(db) {
    db.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e && e.name === 'QuotaExceededError' ? 'quota' : 'error' };
    }
  }

  function usage(db) {
    try { return (new Blob([JSON.stringify(db)]).size); } catch (e) { return JSON.stringify(db).length; }
  }

  function addBook(db, book) {
    db.books = db.books.filter(b => b.id !== book.id);
    db.books.unshift(book);
    return db;
  }
  function getBook(db, id) { return db.books.find(b => b.id === id) || null; }
  function removeBook(db, id) { db.books = db.books.filter(b => b.id !== id); return db; }

  function markRead(db, bookId, lessonId, value) {
    const b = getBook(db, bookId); if (!b) return db;
    b.progress = b.progress || {};
    const p = b.progress[lessonId] || {};
    p.read = value !== false;
    p.updatedAt = new Date().toISOString();
    b.progress[lessonId] = p;
    return db;
  }
  function saveQuiz(db, bookId, lessonId, score, total) {
    const b = getBook(db, bookId); if (!b) return db;
    b.progress = b.progress || {};
    const p = b.progress[lessonId] || {};
    p.quizBest = Math.max(p.quizBest || 0, score);
    p.quizTotal = total;
    p.quizAttempts = (p.quizAttempts || 0) + 1;
    p.updatedAt = new Date().toISOString();
    b.progress[lessonId] = p;
    return db;
  }
  function bookProgress(book) {
    const lessons = book.lessons || [];
    const read = lessons.filter(l => book.progress && book.progress[l.id] && book.progress[l.id].read).length;
    const quizzes = lessons
      .map(l => book.progress && book.progress[l.id])
      .filter(p => p && typeof p.quizBest === 'number' && p.quizTotal)
      .map(p => Math.round((p.quizBest / p.quizTotal) * 100));
    const avg = quizzes.length ? Math.round(quizzes.reduce((a, b) => a + b, 0) / quizzes.length) : 0;
    return { read, total: lessons.length, pct: lessons.length ? Math.round((read / lessons.length) * 100) : 0, quizzes: quizzes.length, quizAvg: avg };
  }
  function stats(db) {
    let lessons = 0, read = 0, quizzes = 0, scores = [], minutes = 0;
    for (const b of db.books) {
      const p = bookProgress(b);
      lessons += p.total; read += p.read; quizzes += p.quizzes;
      if (p.quizAvg) scores.push(p.quizAvg);
      minutes += (b.lessons || []).reduce((a, l) => a + (l.minutes || 0), 0);
    }
    return {
      books: db.books.length, lessons, read, quizzes,
      quizAvg: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
      minutes
    };
  }

  const api = { KEY, load, save, addBook, getBook, removeBook, markRead, saveQuiz, bookProgress, stats, usage, blank };
  root.KAStore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
