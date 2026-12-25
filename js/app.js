/* KIRA Academy — نقطة البداية */
(function () {
  'use strict';
  function boot() {
    try {
      if (window.KAPdf) window.KAPdf.initWorker();
      const db = window.KAStore.load();
      window.KAUI.init(db);
    } catch (e) {
      console.error('boot failed', e);
      const v = document.getElementById('view');
      if (v) v.innerHTML = '<div class="empty">حصل خطأ في التشغيل: ' + (e && e.message ? e.message : '') + '</div>';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
