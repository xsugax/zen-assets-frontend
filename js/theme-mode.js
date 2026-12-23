(function () {
  'use strict';

  var KEY = 'zen_mode';

  function preferred() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) { /* ignore */ }
    return 'light';
  }

  function apply(mode) {
    var next = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-mode', next);
    document.documentElement.style.colorScheme = next;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#0A0B0D' : '#ffffff');
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
      btn.setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      var label = btn.querySelector('[data-theme-label]');
      if (label) label.textContent = next === 'dark' ? 'Light' : 'Dark';
    });
  }

  function setMode(mode) {
    var next = mode === 'dark' ? 'dark' : 'light';
    try { localStorage.setItem(KEY, next); } catch (e) { /* ignore */ }
    apply(next);
    if (window.App && typeof App.renderAnalytics === 'function') {
      var analytics = document.getElementById('section-analytics');
      if (analytics && analytics.classList.contains('active')) App.renderAnalytics();
    }
  }

  function toggle() {
    setMode(document.documentElement.getAttribute('data-mode') === 'dark' ? 'light' : 'dark');
  }

  apply(preferred());

  function bind() {
    apply(document.documentElement.getAttribute('data-mode') || preferred());
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      if (btn.dataset.themeBound) return;
      btn.dataset.themeBound = '1';
      btn.addEventListener('click', function (event) {
        event.preventDefault();
        toggle();
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  window.ZenTheme = { apply: apply, setMode: setMode, toggle: toggle, preferred: preferred };
})();
