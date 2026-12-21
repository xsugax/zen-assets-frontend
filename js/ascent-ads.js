(function () {
  'use strict';

  var root = document.getElementById('ascent-cinema');
  if (!root) return;

  var track = root.querySelector('[data-ad-track]');
  var bar = root.querySelector('[data-ad-bar]');
  var indexEl = root.querySelector('[data-ad-index]');
  var buttons = root.querySelectorAll('.ascent-cinema-nav [data-ad]');
  var wallets = root.querySelectorAll('.ad-wallet');
  var canvas = document.getElementById('ascent-ad-chart');
  var daysEl = root.querySelector('[data-ad-days]');
  var statusEl = root.querySelector('[data-ad-status]');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var index = 0;
  var paused = false;
  var slideMs = 8000;
  var slideStart = 0;
  var progress = 0;
  var stepClock = 0;
  var lastNow = 0;
  var pinnedStep = null;
  var pinnedSlide = null;

  root.querySelectorAll('[data-step]').forEach(function (el) {
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
  });

  var payLines = [
    'Step 1. Choose a plan and the duration that belongs to it.',
    'Step 2. Enter the amount you will pay.',
    'Step 3. Pay to the address for the network you chose.',
    'Step 4. Report the payment. The investment stays pending until the desk confirms the funds.'
  ];

  var trackLines = [
    'Step 1. After confirmation, the investment becomes Active.',
    'Step 2. The start date and the maturity date are set from the plan duration.',
    'Step 3. Days remaining count down while the investment is open.',
    'Step 4. At maturity the plan return is ready for withdrawal review.'
  ];

  var earnLines = [
    'Capital is the amount paid.',
    'Starter earns a target profit of $50,000 over 2 months.',
    'Fees are listed separately from capital and from the return.',
    'Eligible funds can be requested after maturity. Withdrawals are reviewed before release.'
  ];

  function go(next) {
    index = ((next % 3) + 3) % 3;
    if (track) track.style.transform = 'translateX(' + (-index * 100) + '%)';
    if (indexEl) indexEl.textContent = '0' + (index + 1);
    buttons.forEach(function (btn, n) {
      var on = n === index;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    slideStart = performance.now();
    progress = 0;
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      go(Number(btn.getAttribute('data-ad')));
    });
  });

  function pinFrom(target) {
    var el = target && target.closest ? target.closest('[data-step]') : null;
    if (!el || !root.contains(el)) return;
    var slide = el.closest('[data-ad-slide]');
    if (!slide) return;
    pinnedSlide = Number(slide.getAttribute('data-ad-slide'));
    pinnedStep = Number(el.getAttribute('data-step'));
    paintRail(pinnedSlide, pinnedStep);
    paintCopy(pinnedSlide, pinnedStep);
  }

  function releasePin() {
    paused = false;
    pinnedStep = null;
    pinnedSlide = null;
    slideStart = performance.now() - progress * slideMs;
    lastNow = 0;
  }

  root.addEventListener('mouseenter', function () { paused = true; });
  root.addEventListener('mouseover', function (event) { pinFrom(event.target); });
  root.addEventListener('mouseleave', releasePin);
  root.addEventListener('focusin', function (event) {
    paused = true;
    pinFrom(event.target);
  });
  root.addEventListener('focusout', function (event) {
    if (!root.contains(event.relatedTarget)) releasePin();
  });

  function paintRail(slide, step) {
    root.querySelectorAll('[data-ad-slide="' + slide + '"] [data-step]').forEach(function (el) {
      el.classList.toggle('is-on', Number(el.getAttribute('data-step')) === step);
    });
  }

  function paintCopy(slide, step) {
    var payNow = root.querySelector('[data-fund-now]');
    var trackNow = root.querySelector('[data-track-now]');
    var earnNow = root.querySelector('[data-earn-now]');
    if (slide === 0 && payNow) payNow.textContent = payLines[step] || payLines[0];
    if (slide === 1 && trackNow) trackNow.textContent = trackLines[step] || trackLines[0];
    if (slide === 2 && earnNow) earnNow.textContent = earnLines[step] || earnLines[0];
    wallets.forEach(function (el) {
      var net = el.getAttribute('data-net');
      el.classList.toggle('is-focus', slide === 0 && (step === 1 || step === 2) && net === 'btc');
    });
    var figures = root.querySelectorAll('[data-earn-figure]');
    figures.forEach(function (el) {
      el.classList.toggle('is-on', Number(el.getAttribute('data-earn-figure')) === step);
    });
  }

  function drawTrack(now) {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth || 640;
    var h = canvas.clientHeight || 220;
    var pw = Math.floor(w * dpr);
    var ph = Math.floor(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#070b10';
    ctx.fillRect(0, 0, w, h);

    var phase = reduced ? 1 : ((stepClock % 6400) / 6400);
    if (pinnedSlide === 1 && pinnedStep !== null) phase = [0.08, 0.28, 0.62, 1][pinnedStep];
    var left = 36;
    var right = w - 36;
    var y = h * 0.52;
    ctx.strokeStyle = 'rgba(61, 126, 255, 0.22)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();

    ctx.strokeStyle = '#3d7eff';
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + (right - left) * phase, y);
    ctx.stroke();

    var marks = [
      { t: 0, label: 'Paid' },
      { t: 0.18, label: 'Active' },
      { t: 0.62, label: 'Open' },
      { t: 1, label: 'Maturity' }
    ];
    marks.forEach(function (mark) {
      var x = left + (right - left) * mark.t;
      ctx.fillStyle = phase + 0.001 >= mark.t ? '#8eb4ff' : '#3a465c';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c5d0e0';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(mark.label, x, y + 28);
    });

    var days = Math.max(0, Math.round(60 * (1 - phase)));
    if (daysEl) daysEl.textContent = days + ' days remaining';
    if (statusEl) statusEl.textContent = phase < 0.18 ? 'Pending' : phase < 1 ? 'Active' : 'Matured';
  }

  function frame(now) {
    if (reduced) {
      if (bar) bar.style.width = '100%';
      paintRail(0, 0);
      paintRail(1, 3);
      paintRail(2, 3);
      paintCopy(0, 0);
      paintCopy(1, 3);
      paintCopy(2, 3);
      drawTrack(0);
      return;
    }
    if (!paused) {
      if (lastNow) {
        var dt = Math.min(64, now - lastNow);
        stepClock += dt;
      }
      lastNow = now;
      progress = Math.min(1, (now - slideStart) / slideMs);
      if (bar) bar.style.width = (progress * 100) + '%';
      if (progress >= 1) go(index + 1);
    }
    var autoStep = Math.floor((stepClock / 1800) % 4);
    var payStep = (pinnedSlide === 0 && pinnedStep !== null) ? pinnedStep : autoStep;
    var trackStep = (pinnedSlide === 1 && pinnedStep !== null) ? pinnedStep : autoStep;
    var earnStep = (pinnedSlide === 2 && pinnedStep !== null) ? pinnedStep : autoStep;
    paintRail(0, payStep);
    paintRail(1, trackStep);
    paintRail(2, earnStep);
    paintCopy(index, index === 0 ? payStep : index === 1 ? trackStep : earnStep);
    drawTrack(now);
    requestAnimationFrame(frame);
  }

  go(0);
  requestAnimationFrame(frame);
})();
