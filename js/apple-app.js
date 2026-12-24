(function () {
  'use strict';

  function deviceFor(width) {
    if (width <= 767) return 'phone';
    if (width <= 1194) return 'ipad';
    return 'mac';
  }

  function apply() {
    var next = deviceFor(window.innerWidth || document.documentElement.clientWidth || 0);
    document.documentElement.setAttribute('data-apple-device', next);
  }

  apply();
  window.addEventListener('resize', apply, { passive: true });
  window.addEventListener('orientationchange', apply, { passive: true });
})();
