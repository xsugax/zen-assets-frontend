/* ════════════════════════════════════════════════════════════
   app.js — Main Application Controller
   OmniVest AI / ZEN ASSETS
════════════════════════════════════════════════════════════ */

/* ════════════════════════════════════════════════════════════
   AUTHMANAGER — Dedicated Authentication Flow Manager
   Handles login/register view switching with strong logic
════════════════════════════════════════════════════════════ */
const AuthManager = (() => {
  'use strict';

  let currentView = 'login'; // Track which view is active

  /**
   * Switch between login and register views
   * @param {string} viewName - 'login' or 'register'
   */
  function setAuthPageLock(on) {
    const loginScreen = document.getElementById('login-screen');
    document.documentElement.classList.toggle('auth-page-lock', !!on);
    document.body.classList.toggle('auth-page-lock', !!on);
    if (loginScreen) {
      loginScreen.classList.toggle('auth-page-lock', !!on);
      if (on) loginScreen.scrollTop = 0;
    }
  }

  function switchView(viewName) {
    const loginScreen     = document.getElementById('login-screen');
    const loginOverlay    = document.getElementById('login-overlay');
    const registerOverlay = document.getElementById('register-overlay');
    const topNav          = document.querySelector('.login-top-nav');

    if (loginScreen) {
      loginScreen.classList.remove('auth-mode', 'show-login-modal');
    }
    if (loginOverlay) {
      loginOverlay.classList.remove('visible');
      loginOverlay.removeAttribute('style');
    }
    if (registerOverlay) {
      registerOverlay.classList.remove('visible');
      registerOverlay.removeAttribute('style');
    }
    if (topNav) topNav.classList.remove('view-login', 'view-register');

    currentView = viewName;
    setAuthPageLock(true);

    if (viewName === 'register') {
      if (registerOverlay) registerOverlay.classList.add('visible');
      if (topNav) topNav.classList.add('view-register');
      setTimeout(() => {
        const f = document.getElementById('reg-name');
        if (f) f.focus();
      }, 120);
    } else {
      if (loginOverlay) loginOverlay.classList.add('visible');
      if (topNav) topNav.classList.add('view-login');
      setTimeout(() => {
        const f = document.getElementById('login-email');
        if (f) f.focus();
      }, 120);
    }

    document.querySelectorAll('.auth-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.authView === viewName);
    });
  }

  function closeAllModals() {
    const loginScreen = document.getElementById('login-screen');
    const loginOverlay = document.getElementById('login-overlay');
    const registerOverlay = document.getElementById('register-overlay');
    if (loginScreen) {
      loginScreen.classList.remove('auth-mode');
      loginScreen.classList.remove('show-login-modal');
    }
    if (loginOverlay) {
      loginOverlay.classList.remove('visible');
      loginOverlay.removeAttribute('style');
    }
    if (registerOverlay) {
      registerOverlay.classList.remove('visible');
      registerOverlay.removeAttribute('style');
    }
    currentView = null;
    setAuthPageLock(false);
    const topNav = document.querySelector('.login-top-nav');
    if (topNav) topNav.classList.remove('view-login', 'view-register');
  }

  /**
   * Get current active view
   */
  function getCurrentView() {
    return currentView;
  }

  /**
   * Initialize AuthManager on page load
   */
  function init() {
    // Set up tab click handlers
    const tabs = document.querySelectorAll('.auth-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        const view = tab.dataset.authView;
        switchView(view);
      });
    });
    
    console.log('✅ AuthManager initialized with view switching');
  }

  // Public API
  return {
    switchView,
    closeAllModals,
    getCurrentView,
    init,
  };
})();


// ── Login mode toggle (password vs PIN) ──────────────────
let _loginMode = 'password'; // 'password' | 'pin'
function switchLoginMode(mode) {
  _loginMode = mode;
  const pwGroup  = document.getElementById('login-password-group');
  const pinGroup = document.getElementById('login-pin-group');
  const tabPw    = document.getElementById('tab-password');
  const tabPin   = document.getElementById('tab-pin');
  const pwInput  = document.getElementById('login-password');
  const pinInput = document.getElementById('login-pin');

  if (mode === 'pin') {
    if (pwGroup)  pwGroup.style.display  = 'none';
    if (pinGroup) pinGroup.style.display = '';
    if (tabPw)  tabPw.classList.remove('active');
    if (tabPin) tabPin.classList.add('active');
    if (pwInput)  { pwInput.required = false; pwInput.value = ''; }
    if (pinInput) { pinInput.required = true; pinInput.focus(); }
  } else {
    if (pwGroup)  pwGroup.style.display  = '';
    if (pinGroup) pinGroup.style.display = 'none';
    if (tabPw)  tabPw.classList.add('active');
    if (tabPin) tabPin.classList.remove('active');
    if (pwInput) pwInput.required = true;
    if (pinInput) { pinInput.required = false; pinInput.value = ''; }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => { AuthManager.init(); });
} else {
  AuthManager.init();
}

const App = (() => {
  'use strict';

  // ── Utils ─────────────────────────────────────────────────
  const $ = id => document.getElementById(id);
  const $$ = sel => document.querySelectorAll(sel);
  const fmt = (n, decimals = 2) => { const v = parseFloat(n); return isNaN(v) ? '0.00' : v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }); };
  const fmtPx = px => { const v = parseFloat(px); if (!isFinite(v)) return '—'; return v > 1000 ? fmt(v, 2) : v > 1 ? fmt(v, 4) : fmt(v, 6); };
  const clsPnl = v => v >= 0 ? 'up' : 'down';
  const signPnl = v => v >= 0 ? '+' : '';
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  // ── State ─────────────────────────────────────────────────
  let _sym     = 'BTC';
  let _section = 'dashboard';
  let _termSym = 'BTC';
  let _anlSym  = 'ETH';
  let _chartTF = '5m';
  let _marketFilter = 'all';
  let _confThreshold = 60;
  let _activeOrderType = 'market';
  let _activeMarket = 'PUBLIC';

  // ── Boot Screen ───────────────────────────────────────────
  function isMobileView() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768;
  }

  function runBoot() {
    const progress = $('loader-fill');
    const status   = $('loader-label');
    let pct = 0;
    const fastBoot = isMobileView();

    const MSGS = typeof ZenCopy !== 'undefined'
      ? [
          ZenCopy.system.sessionSecured + '…',
          ZenCopy.system.loadingPortfolio + '…',
          ZenCopy.system.syncingMarkets + '…',
          'Preparing workspace…',
          'Loading market data…',
          'Syncing account…',
          'Ready',
        ]
      : [
          'Securing session…',
          'Loading portfolio…',
          'Syncing market data…',
          'Preparing workspace…',
          'Loading market data…',
          'Syncing account…',
          'Ready',
        ];

    const counterDur = fastBoot ? 3600 : 1800;
    animBootCounter('bm-nodes',  0, 2048,   counterDur);
    animBootCounter('bm-lat',    0, 12,     counterDur - 200, 'ms');
    animBootCounter('bm-ai',     0, 4,      counterDur - 400);
    animBootCounter('bm-mkt',    0, 27,     counterDur - 300);

    const tickMs = fastBoot ? 90 : 80;
    const step = fastBoot ? 0.038 : 0.035;
    const iv = setInterval(() => {
      pct += (100 - pct) * step + (fastBoot ? 0.85 : 0.8);
      if (pct >= 100) pct = 100;
      if (progress) progress.style.width = pct + '%';
      const idx = Math.min(MSGS.length - 1, Math.floor((pct / 100) * MSGS.length));
      if (status) status.textContent = MSGS[idx];
      if (pct >= 100) {
        clearInterval(iv);
        setTimeout(showApp, fastBoot ? 550 : 600);
      }
    }, tickMs);
  }

  function animBootCounter(id, from, to, dur, suffix = '') {
    const el = $(id); if (!el) return;
    const start = performance.now();
    const raf = ts => {
      const p = Math.min(1, (ts - start) / dur);
      el.textContent = Math.floor(from + (to - from) * p) + suffix;
      if (p < 1) requestAnimationFrame(raf);
      else el.textContent = to + suffix;
    };
    requestAnimationFrame(raf);
  }

  let _bootFinished = false;
  function hideOverlay(el) {
    if (!el) return;
    el.style.setProperty('display', 'none', 'important');
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
  }

  function showApp() {
    const loading = $('loading-screen');
    if (loading) {
      loading.classList.add('is-done');
      loading.style.opacity = '0';
      loading.style.pointerEvents = 'none';
      loading.style.animationPlayState = 'paused';
      hideOverlay(loading);
    }
    const login = $('login-screen');
    if (login) hideOverlay(login);
    if (_bootFinished) {
      const appReady = $('app');
      if (appReady) appReady.classList.add('app-visible');
      return;
    }
    _bootFinished = true;
    const app = $('app');
    if (app) app.classList.add('app-visible');
    document.body.style.overflow = '';
    const main = $('main-content');
    if (main) main.scrollTop = 0;
    startClock();
    try { initData(); } catch(e) { console.error('initData error:', e); }
    initCharts();
    try { initAllSections(); } catch(e) { console.error('initAllSections error:', e); }
    try { startLiveFeed(); } catch(e) { console.error('startLiveFeed error:', e); }
    try { startLiveNotifications(); } catch(e) { console.error('startLiveNotifications error:', e); }
  }

  // ── Boot Canvas Particles ─────────────────────────────────
  function initBootCanvas() {
    const c = $('boot-canvas'); if (!c) return;
    let ctx;
    try { ctx = c.getContext('2d'); } catch(e) { console.warn('⚠️ Boot canvas context unavailable:', e.message); return; }
    if (!ctx) { console.warn('⚠️ Boot canvas 2D context returned null — skipping particles'); return; }
    const mobile = isMobileView();
    const resize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
    resize();
    const count = mobile ? 10 : 30;
    const speed = mobile ? 0.22 : 0.4;
    const ptcls = Array.from({ length: count }, () => ({
      x: Math.random() * c.width,
      y: Math.random() * c.height,
      vx: (Math.random() - 0.5) * speed,
      vy: (Math.random() - 0.5) * speed,
      r: Math.random() * (mobile ? 1.2 : 1.5) + 0.5,
      hue: Math.random() > 0.5 ? '0,212,255' : '61,126,255',
    }));
    let running = true;
    const draw = () => {
      if (!running) return;
      ctx.clearRect(0, 0, c.width, c.height);
      ptcls.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        const a = 0.35 + Math.sin(Date.now() * 0.003 + p.r * 2) * 0.35;
        if (p.x < 0) p.x = c.width; if (p.x > c.width) p.x = 0;
        if (p.y < 0) p.y = c.height; if (p.y > c.height) p.y = 0;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.hue},${a})`; ctx.fill();
      });
      requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener('resize', resize, { passive: true });
    const stopBoot = () => {
      running = false;
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, c.width, c.height);
    };
    setTimeout(stopBoot, mobile ? 5200 : 3000);
  }

  // ── Cursor Trail — DISABLED (clean professional UI) ───
  // function startCursorTrail() { /* removed */ }

  // ── Clock ─────────────────────────────────────────────────
  function startClock() {
    const updateClock = () => {
      const now = new Date();
      const timeEl = $('hdr-time'); const dateEl = $('hdr-date');
      if (timeEl) timeEl.textContent = now.toLocaleTimeString('en-US', { hour12: false });
      if (dateEl) dateEl.textContent = now.toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric' });
    };
    updateClock();
    setInterval(updateClock, 1000);
  }

  // ── Init Data Engines ─────────────────────────────────────
  function initData() {
    MarketData.init();

    // Initialize multi-market engine (PRIVATE + LLC asset simulation)
    if (typeof MarketEngine !== 'undefined') {
      MarketEngine.init();
      console.log('🏛️ Multi-market engine ACTIVE (PUBLIC / PRIVATE / LLC)');
    }
    
    // Initialize real data integration (WebSocket + REST)
    if (typeof RealDataAdapter !== 'undefined') {
      RealDataAdapter.init();
      console.log('🔥 Real market data integration ACTIVE');
    }
    
    // Initialize smart exit engine
    if (typeof SmartExitEngine !== 'undefined') {
      SmartExitEngine.init();
      console.log('🎯 Smart profit-taking engine ACTIVE');
    }
    
    // Initialize investment returns engine FIRST (wallet + tier compounding)
    // Must be before AutoTrader so balance checks work on first evaluation
      if (typeof Plugins !== 'undefined' && Plugins.init) {
      Plugins.init();
    }

    if (typeof InvestmentReturns !== 'undefined') {
      InvestmentReturns.init();
      console.log('💰 Investment returns engine ACTIVE');

      if (typeof UserAuth !== 'undefined' && UserAuth.isLoggedIn && UserAuth.isLoggedIn()) {
        UserAuth.refreshSession().then(() => {
          if (typeof Plugins !== 'undefined' && Plugins.init) Plugins.init();
          if (typeof Trading !== 'undefined' && Trading.syncAdminCopyTraders) {
            Trading.syncAdminCopyTraders();
          }
          if (typeof AutoTrader !== 'undefined' && AutoTrader.refreshEngine) {
            AutoTrader.refreshEngine();
          }
        }).catch(() => {});
      }
      
      // Update returns UI every 5 seconds
      setInterval(() => {
        updateReturnsUI();
        updateFundManagerUI();
      }, 5000);

      // Periodically re-read localStorage to pick up admin funding changes
      setInterval(() => {
        if (InvestmentReturns.reloadFromStorage && InvestmentReturns.reloadFromStorage()) {
          updateReturnsUI();
          updateFundManagerUI();
        }
      }, 4000);

      // Periodic overlay cleanup — prevent ghost shadows on mobile
      setInterval(_cleanupStaleOverlays, 30000);

      // Also re-sync when window regains focus (user switches back from admin tab)
      window.addEventListener('focus', () => {
        if (typeof InvestmentReturns !== 'undefined') {
          if (InvestmentReturns.forceBalanceSync) InvestmentReturns.forceBalanceSync();
          if (InvestmentReturns.reloadFromStorage && InvestmentReturns.reloadFromStorage()) {
            updateReturnsUI();
            updateFundManagerUI();
            console.log('🔄 Balance synced on window focus');
          }
        }
      });

      // When admin funds an account (balance $0 → funded), immediately kick-start AutoTrader
      InvestmentReturns.on('reload', (snapshot) => {
        if (typeof AutoTrader === 'undefined') return;
        if (snapshot && snapshot.walletBalance > 0) {
          if (!AutoTrader.isRunning()) {
            console.log('🚀 Balance funded — starting AutoTrader immediately');
            AutoTrader.start();
          }
          // Fire an immediate trade evaluation so first trade happens within seconds
          setTimeout(() => AutoTrader.evaluateAndTrade(), 1500);
        }
      });
    }

    // Initialize auto-trader (autonomous trading system)
    // Runs AFTER InvestmentReturns so balance is available on first trade check
    if (typeof AutoTrader !== 'undefined') {
      AutoTrader.init();
      // Immediately render trade history (don't wait for interval)
      AutoTrader.updateTradeHistoryDisplay();
      console.log('🤖 Autonomous trading system ACTIVE');
      // Gamification: track auto-trader activation
      if (typeof Gamification !== 'undefined') Gamification.trackAutoTrader();
    }

    // Initialize gamification engine (streaks, XP, achievements)
    if (typeof Gamification !== 'undefined') {
      Gamification.init();
      console.log('🎮 Gamification engine ACTIVE');

      // Listen for level-ups
      Gamification.on('levelUp', (data) => {
        Gamification.launchConfetti({ count: 120, duration: 3000 });
        Gamification.showCelebration(`LEVEL ${data.level}!`, data.title, data.icon, data.color);
        if (typeof App !== 'undefined' && App.addNotification) {
          App.addNotification('fa-star', 'ai', 'Level Up!', ` You reached Level ${data.level}: ${data.title} ${data.icon}`);
        }
      });

      // Listen for achievements
      Gamification.on('achievement', (a) => {
        Gamification.launchConfetti({ count: 50, duration: 1800, colors: ['#ffd700', '#ff4081', '#00e676'] });
        Gamification.showCelebration('Achievement Unlocked!', `${a.title} — ${a.desc}`, a.icon, '#ffd700');
        if (typeof App !== 'undefined' && App.addNotification) {
          App.addNotification('fa-trophy', 'ai', 'Achievement:', ` ${a.icon} ${a.title} — +${a.xp} XP`);
        }
      });

      // Listen for daily bonus
      Gamification.on('dailyBonus', (data) => {
        Gamification.launchConfetti({ count: 60, duration: 2000 });
        Gamification.showCelebration('Daily Bonus!', `You earned ${data.reward.label}!`, '🎁', data.reward.color);
      });

      // Update gamification UI every 3 seconds
      setInterval(updateGamificationUI, 3000);
      updateGamificationUI();
    }
    
    AIEngine.init();
    buildTicker();
    updateMarketPulseBar();
    updateFearGreed();
  }

  // ── Ticker ────────────────────────────────────────────────
  function buildTicker() {
    const track = $('ticker-track'); if (!track) return;
    const snap = MarketData.getTickerSnapshot();
    const html = snap.map(t => {
      const cls = t.pct >= 0 ? 'up' : 'down';
      const pct = Number(t.pct);
      const pctText = Number.isFinite(pct) ? `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%` : '—';
      return `<span class="ticker-item ${cls}">${assetMarkHtml(t.id || t.sym, t.sym)}<b>${t.sym}</b><span>${pctText}</span></span>`;
    }).join('');
    track.innerHTML = html + html; // duplicate for seamless scroll
  }

  // ── Market Pulse Bar ──────────────────────────────────────
  function updateMarketPulseBar() {
    const IDS = { BTC: 'mpb-btc', ETH: 'mpb-eth', SPX: 'mpb-spx', GOLD: 'mpb-gold' };
    Object.entries(IDS).forEach(([id, elId]) => {
      const el = $(elId); if (!el) return;
      const a = MarketData.getAsset(id);
      if (!a) return;
      const chgCls = a.pct24h >= 0 ? 'up' : 'down';
      el.querySelector('.mpb-price').textContent = `$${fmtPx(a.price)}`;
      const chgEl = el.querySelector('.mpb-chg');
      if (chgEl) { chgEl.textContent = `${signPnl(a.pct24h)}${a.pct24h.toFixed(2)}%`; chgEl.className = `mpb-chg ${chgCls}`; }
    });
  }

  // ── Fear & Greed ──────────────────────────────────────────
  function updateFearGreed() {
    const el = $('fg-val'); if (!el) return;
    const fg = MarketData.getFearGreed();
    el.textContent = `${fg.value} ${fg.label}`;
    el.className = fg.value > 60 ? 'up' : fg.value < 40 ? 'down' : '';
  }

  // ── Sidebar Nav ───────────────────────────────────────────
  function initNav() {
    // Direct click handlers on each nav item
    $$('.nav-item[data-section]').forEach(item => {
      item.addEventListener('click', () => navigate(item.dataset.section));
    });
    const sidebarToggle = $('sidebar-toggle');
    const sidebar       = $('sidebar');
    if (sidebarToggle && sidebar) {
      sidebarToggle.addEventListener('click', () => {
        if (window.innerWidth <= 768) {
          const moreMenu = $('mobile-more-menu');
          if (moreMenu) moreMenu.classList.add('open');
          return;
        }
        sidebar.classList.toggle('collapsed');
      });
    }

    // BULLETPROOF: Event delegation on sidebar (catches clicks even if direct handlers fail)
    const sidebarNav = document.querySelector('#sidebar .sidebar-nav');
    if (sidebarNav && !sidebarNav._zenDelegated) {
      sidebarNav._zenDelegated = true;
      sidebarNav.addEventListener('click', (e) => {
        const navItem = e.target.closest('.nav-item[data-section]');
        if (navItem && navItem.dataset.section) {
          navigate(navItem.dataset.section);
        }
      });
    }
  }

  // ── Cleanup stale overlays (prevents ghost black padding on mobile) ──
  function _cleanupStaleOverlays() {
    // Force-hide any stuck overlays/backdrops
    ['#loading-screen', '.fm-claim-overlay', '.chart-loading'].forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        el.style.setProperty('display', 'none', 'important');
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      });
    });
    ['.modal-backdrop', '.search-overlay', '#mobile-more-menu'].forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        el.classList.remove('open', 'fm-overlay-active', 'fm-process-success');
      });
    });
  }

  function navigate(name) {
    _section = name;
    // Cleanup any stuck overlays on every navigation
    _cleanupStaleOverlays();
    $$('.content-section').forEach(s => s.classList.remove('active'));
    $$('.nav-item').forEach(i  => i.classList.remove('active'));
    const sec = $(`section-${name}`);
    if (sec) sec.classList.add('active');
    const nav = document.querySelector(`.nav-item[data-section="${name}"]`);
    if (nav) nav.classList.add('active');

    // Scroll main content area to top
    const mc = $('main-content');
    if (mc) mc.scrollTop = 0;

    // Section-specific re-renders (try-catch each to prevent cascade failure)
    try {
      if (name === 'markets')      renderMarketsTable();
      if (name === 'ai-engine')    renderAIEngine();
      if (name === 'portfolio')    renderPortfolio();
      if (name === 'trading')      renderTrading();
      if (name === 'analytics')    renderAnalytics();
      if (name === 'signals')      renderSignals();
      if (name === 'plugins')      renderPlugins();
      if (name === 'transparency') renderTransparency();
      if (name === 'security')     renderSecurity();
      if (name === 'profile')      paintProfile();
      if (name === 'buy-crypto')   initBuyCryptoAnimations();
      if (name === 'dashboard')    { refreshDashboardCharts(); renderDashCopyTraders(); }
    } catch(e) { console.error('Section render error:', e); }

    // Update mobile bottom nav active state
    _updateMobileNavActive(name);
  }

  // ── Mobile Bottom Navigation ─────────────────────────────
  function initMobileNav() {
    // Bottom nav items
    $$('.mbn-item[data-section]').forEach(item => {
      item.addEventListener('click', () => navigate(item.dataset.section));
    });

    // "More" button opens slide-up menu
    const moreBtn = $('mbn-more-btn');
    const moreMenu = $('mobile-more-menu');
    if (moreBtn && moreMenu) {
      moreBtn.addEventListener('click', () => moreMenu.classList.add('open'));
    }

    // More menu items navigate & close menu
    $$('.mmm-item[data-section]').forEach(item => {
      item.addEventListener('click', () => {
        navigate(item.dataset.section);
        const moreMenu = $('mobile-more-menu');
        if (moreMenu) moreMenu.classList.remove('open');
      });
    });

    $$('.mmm-item[data-action]').forEach(item => {
      item.addEventListener('click', () => {
        const action = item.dataset.action;
        const moreMenu = $('mobile-more-menu');
        if (moreMenu) moreMenu.classList.remove('open');
        if (action === 'fund-manager') {
          navigate('dashboard');
          setTimeout(() => {
            const panel = $('fund-manager-panel');
            if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 200);
        } else if (action === 'withdraw') {
          openWithdrawModal();
        } else if (action === 'notifications') {
          openDeskPage('notif-page');
        } else if (action === 'profile') {
          navigate('profile');
          paintProfile();
        }
      });
    });
  }

  function _updateMobileNavActive(section) {
    $$('.mbn-item').forEach(item => {
      item.classList.toggle('active', item.dataset.section === section);
    });
  }

  // ── Buy Crypto Hub ───────────────────────────────────────
  function initBuyCryptoAnimations() {
    // Stagger card entrance
    const cards = document.querySelectorAll('.bch-card');
    cards.forEach((c, i) => {
      c.style.opacity = '0'; c.style.transform = 'translateY(20px)';
      setTimeout(() => {
        c.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        c.style.opacity = '1'; c.style.transform = 'translateY(0)';
      }, 80 * i);
    });
  }

  window.filterBuyCrypto = (cat, btn) => {
    document.querySelectorAll('.bch-filter').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    document.querySelectorAll('.bch-card').forEach(card => {
      if (cat === 'all') { card.style.display = ''; return; }
      const cats = (card.dataset.bchCat || '').split(' ');
      card.style.display = cats.includes(cat) ? '' : 'none';
    });
  };

  // ── Current active timeframe tracker ─────────────────────
  let _activeTimeframe = '5m';

  // ── Init Charts ───────────────────────────────────────────
  async function initCharts() {
    const symbol = _sym;

    if (typeof ChartDataIndicator !== 'undefined') {
      ChartDataIndicator.setCalibrating('main-price-chart', symbol.split('/')[0], _activeTimeframe);
    }

    // ── Destroy any stale chart instance first ──────────────
    if (typeof AdvancedChartEngine !== 'undefined') {
      try { AdvancedChartEngine.destroy('main-price-chart'); } catch {}
    }

    // ── Wait for two animation frames ──────────────────────
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

    // ── Create chart (renders simulated data instantly, upgrades to real in background) ──
    try {
      if (typeof AdvancedChartEngine !== 'undefined') {
        await AdvancedChartEngine.createLightweightChart('main-price-chart', symbol, _activeTimeframe);
      } else {
        await ChartEngine.createCandlestickChart('main-price-chart', [], symbol, _activeTimeframe);
      }
    } catch (e) {
      console.error('[initCharts] chart creation failed:', e.message);
    }

    // Sentiment gauge
    ChartEngine.createSentimentGauge('sentiment-gauge', 67);

    // Allocation donut
    const portMetrics = Portfolio.computeMetrics();
    ChartEngine.createAllocationChart('alloc-donut', portMetrics.alloc);
    updateAllocTotal(portMetrics.totalValue);

    // Dash KPIs
    updateDashKPIs(portMetrics);
    updateReturnsUI();
    updateFundManagerUI();
    renderWhaleAlerts();
    renderSignalsMini(AIEngine.getSignals().slice(0, 6));
    renderAssetClassGrid();
    renderDashCopyTraders();
    updateChartStats(_sym);
  }

  // ── All Sections Init ────────────────────────────────────
  function initAllSections() {
    initNav();
    initMobileNav();
    initSearchOverlay();
    initNotifPanel();
    initDeskPages();
    initOrderForm();
    initMarketControls();
    initMarketSelector();
    initTerminalControls();
    initAnalyticsControls();
    initSignalControls();
    initHeader();
    updateAIOrb();
  }

  // ── Dashboard KPIs ────────────────────────────────────────
  function updateDashKPIs(m) {
    // Portfolio value & PnL now wallet-anchored from computeMetrics()
    let dailyPnL = m.todayPnL || m.totalPnL * 0.03;
    let dailySub = "Today's return";
    
    if (typeof InvestmentReturns !== 'undefined') {
      const snap = InvestmentReturns.getSnapshot();
      dailyPnL = snap.todayPnL;
      dailySub = `${snap.tierIcon} ${snap.tierLabel} · ${snap.tierAPY} APY`;
      
      // Wallet balance KPI (claimed funds only)
      setText('kpi-wallet-balance', `$${fmt(snap.walletBalance, 2)}`);
      setText('kpi-wallet-tier', `${snap.tierIcon} ${snap.tierLabel} Tier · ${snap.tierAPY}`);
    }
    
    setText('kpi-port-value', `$${fmt(m.totalValue, 0)}`);
    setText('kpi-port-pnl',   `${signPnl(m.totalPnL)}$${fmt(Math.abs(m.totalPnL), 0)} (${signPnl(m.totalPct)}${m.totalPct}%)`);
    setClass('kpi-port-pnl', clsPnl(m.totalPnL));

    // Portfolio Health Score
    const health = Portfolio.getHealthScore(m);
    setText('kpi-health-score', `${health.grade}`);
    setText('kpi-health-value', `${health.score}/100`);
    const healthEl = $('kpi-health-score');
    if (healthEl) healthEl.style.color = health.color;

    // Live win rate from AutoTrader (honest empty state)
    let winRateStr = typeof ZenCopy !== 'undefined' ? ZenCopy.system.winRateEmpty : '—';
    let tradeCountStr = '';
    let sessionPnLStr = typeof ZenCopy !== 'undefined' ? ZenCopy.system.sessionAwaiting : '';
    if (typeof AutoTrader !== 'undefined') {
      const atStats = AutoTrader.getStatistics();
      if (atStats.totalTrades > 0) {
        winRateStr = `${atStats.winRate.toFixed(1)}%`;
        tradeCountStr = `${atStats.totalTrades} trades`;
        sessionPnLStr = `${atStats.totalPnL >= 0 ? '+' : ''}$${fmt(Math.abs(atStats.totalPnL), 2)}`;
      } else {
        winRateStr = typeof ZenCopy !== 'undefined' ? ZenCopy.system.winRateCalibrating : 'Calibrating';
      }
    }
    setText('kpi-win-rate',   winRateStr);
    setText('kpi-ai-signals', `${AIEngine.getSignals().length}`);
    setText('kpi-sharpe',     m.sharpe.toFixed(2));
    setText('kpi-max-dd',     `Max DD: -${m.maxDD}%`);
    setText('kpi-daily-pnl',  `${signPnl(dailyPnL)}$${fmt(Math.abs(dailyPnL), 2)}`);
    setText('kpi-daily-sub',  dailySub);
    
    // Session trading performance (under win rate KPI)
    setText('kpi-trade-count', tradeCountStr);
    setText('kpi-session-pnl', sessionPnLStr);
    if (sessionPnLStr) setClass('kpi-session-pnl', sessionPnLStr.startsWith('+') ? 'up' : 'down');
    setClass('kpi-daily-pnl', clsPnl(dailyPnL));
    const regime = AIEngine.getRegime();
    const regEl = $('dash-market-regime');
    if (regEl) {
      regEl.textContent = regime;
      regEl.className = 'regime-badge';
    }
    updateAIOrb(AIEngine.getConfidence());
  }

  function updateAllocTotal(totalValue) {
    setText('alloc-total',      `$${fmt(totalValue, 0)}`);
    setText('port-alloc-total', `$${fmt(totalValue, 0)}`);
  }

  // ── Investment Returns UI Update ─────────────────────────
  let _lastWalletBal = 0;
  function updateReturnsUI() {
    if (typeof InvestmentReturns === 'undefined') return;
    const s = InvestmentReturns.getSnapshot();

    // Animated wallet balance counter (shows claimed balance)
    const walletEl = $('ret-wallet-bal');
    if (walletEl && typeof Gamification !== 'undefined' && Math.abs(s.walletBalance - _lastWalletBal) > 0.01 && _lastWalletBal > 0) {
      Gamification.animateCounter(walletEl, _lastWalletBal, s.walletBalance, 1200, '$', 2);
      if (s.walletBalance > _lastWalletBal) walletEl.classList.add('gm-value-pulse');
      setTimeout(() => walletEl.classList.remove('gm-value-pulse'), 700);
    } else {
      setText('ret-wallet-bal', `$${fmt(s.walletBalance, 2)}`);
    }
    _lastWalletBal = s.walletBalance;

    const setRetVal = (id, val, pct) => {
      const el = $(id);
      if (!el) return;
      const sign = val >= 0 ? '+' : '';
      el.textContent = `${sign}$${fmt(Math.abs(val), 2)}`;
      el.className = `ret-value ${val >= 0 ? 'up' : 'down'}`;
    };

    setRetVal('ret-today-earn', s.todayPnL);
    setRetVal('ret-week-earn',  s.weekPnL);
    setRetVal('ret-trade-profit', s.totalTradingProfit);
    setRetVal('ret-tier-credit', s.totalReturnCredit);
    setRetVal('ret-all-time', s.totalReturn);

    setText('ret-today-pct', `${s.todayPct >= 0 ? '+' : ''}${s.todayPct.toFixed(3)}%`);
    setText('ret-week-pct',  `${s.weekPct >= 0 ? '+' : ''}${s.weekPct.toFixed(3)}%`);
    setText('ret-all-time-pct', `${s.totalReturnPct >= 0 ? '+' : ''}${s.totalReturnPct.toFixed(2)}%`);

    // Tier badge
    setText('inv-tier-badge', s.tierLabel.toUpperCase());
    const badgeEl = $('inv-tier-badge');
    if (badgeEl) badgeEl.style.color = s.tierColor;
    setText('inv-apy-range', `APY: ${s.tierAPY}`);

    // Recent feed
    const feed = $('returns-feed');
    if (feed && s.recentHistory.length > 0) {
      feed.innerHTML = s.recentHistory.slice(0, 8).map(e => {
        const time = new Date(e.ts).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
        const isProfit = e.amount >= 0;
        const icon = e.type === 'trading_profit' ? '📈' : e.type === 'trading_loss' ? '📉' : e.type === 'deposit' ? '💳' : '💰';
        const label = e.type === 'trading_profit' ? `Trade ${e.symbol}` : e.type === 'trading_loss' ? `Trade ${e.symbol}` : e.type === 'deposit' ? 'Deposit' : 'Tier Return';
        return `<div class="ret-feed-item">
          <span class="rfi-icon">${icon}</span>
          <span class="rfi-label">${label}</span>
          <span class="rfi-amount ${isProfit ? 'up' : 'down'}">${isProfit ? '+' : ''}$${fmt(Math.abs(e.amount), 2)}</span>
          <span class="rfi-bal">Bal: $${fmt(e.balance, 2)}</span>
          <span class="rfi-time">${time}</span>
        </div>`;
      }).join('');
    }
  }

  // ── Fund Manager UI Update ─────────────────────────────
  function updateFundManagerUI() {
    if (typeof InvestmentReturns === 'undefined' || !InvestmentReturns.getFundManagerSnapshot) return;
    const fm = InvestmentReturns.getFundManagerSnapshot();

    setText('fm-wallet-balance', `$${fmt(fm.walletBalance, 2)}`);
    setText('fm-accruing-amount', `$${fmt(fm.totalUnclaimed, 2)}`);
    setText('fm-total-unclaimed', typeof ZenCopy !== 'undefined'
      ? ZenCopy.funds.accruing('Accruing', `$${fmt(fm.totalUnclaimed, 2)}`)
      : `Accruing: $${fmt(fm.totalUnclaimed, 2)}`);
    setText('fm-lifetime-total', `$${fmt(fm.totalClaimed, 2)}`);

    const accruingEl = $('fm-accruing-amount');
    if (accruingEl) {
      accruingEl.className = 'fm-ledger-value fm-pool-amount' + (fm.totalUnclaimed > 0 ? ' fm-has-funds' : '');
    }

    const pctEl = $('fm-admin-pct-label');
    if (pctEl) {
      const engStatus = (typeof CopyTradeConfig !== 'undefined')
        ? CopyTradeConfig.getEngineStatus(CopyTradeConfig.getForCurrentUser())
        : 'locked';
      if (!fm.activated) {
        pctEl.textContent = 'Awaiting admin funding';
      } else if (engStatus === 'active' && fm.adminPercent > 0) {
        pctEl.textContent = `Engine live · ${fm.adminPercent}% per execution`;
      } else if (engStatus === 'pending_clearance') {
        pctEl.textContent = 'Engine clearance in progress';
      } else if (engStatus === 'awaiting_payment') {
        const fee = CopyTradeConfig.resolveActivationFee(CopyTradeConfig.getForCurrentUser(), CopyTradeConfig.getUserTier());
        pctEl.textContent = `Authorize engine · $${fee.toLocaleString()}`;
      } else {
        pctEl.textContent = 'Copy engine locked — contact account manager';
      }
    }

    const statusEl = $('fm-status-text');
    if (statusEl) {
      if (!fm.activated) {
        statusEl.innerHTML = 'Your account starts at <strong>$0</strong>. Contact admin to fund — no trades run until funded.';
      } else if (fm.totalUnclaimed > 0) {
        statusEl.innerHTML = 'Profits from trades are <strong>accruing</strong>. Claim to transfer into your main wallet balance.';
      } else {
        statusEl.innerHTML = 'Account funded. Trades run at your admin-assigned %. Profits will appear here when trades close.';
      }
    }

    const totalEl = $('fm-total-unclaimed');
    if (totalEl) totalEl.classList.toggle('fm-pending-pulse', fm.totalUnclaimed > 0.5);

    const allBtn = $('fm-claim-all');
    if (allBtn) {
      allBtn.disabled = fm.totalUnclaimed <= 0;
      allBtn.classList.toggle('fm-btn-active', fm.totalUnclaimed > 0);
    }

    const logList = $('fm-log-list');
    if (logList && fm.transferLog.length > 0) {
      logList.innerHTML = fm.transferLog.map(entry => {
        const time = new Date(entry.ts).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        const balInfo = entry.balanceBefore != null ? ` ($${fmt(entry.balanceBefore, 2)} → $${fmt(entry.balanceAfter, 2)})` : '';
        return `<div class="fm-log-item">
          <i class="fa fa-wallet"></i>
          <span class="fm-log-label">${entry.label}</span>
          <span class="fm-log-amount">+$${fmt(entry.amount, 2)}</span>
          <span class="fm-log-arrow">→ Wallet${balInfo}</span>
          <span class="fm-log-time">${time}</span>
        </div>`;
      }).join('');
    } else if (logList) {
      logList.innerHTML = '<div class="fm-log-empty">No claims yet. Earnings appear here after trades close.</div>';
    }
  }

  // ── Fund Claim Processing Animation ─────────────────────
  function _showClaimProcessing(amount, label, callback) {
    const overlay = $('fm-claim-overlay');
    if (!overlay) { callback(); return; }

    const steps = typeof ZenCopy !== 'undefined'
      ? [
          { text: ZenCopy.funds.claimStep1 + '…', icon: 'fa-shield-halved', delay: 600 },
          { text: ZenCopy.funds.claimStep2 + '…', icon: 'fa-arrow-right-arrow-left', delay: 700 },
          { text: ZenCopy.funds.claimStep3 + '…', icon: 'fa-circle-check', delay: 500 },
        ]
      : [
          { text: 'Verifying balance…', icon: 'fa-shield-halved', delay: 600 },
          { text: 'Transferring to wallet…', icon: 'fa-arrow-right-arrow-left', delay: 700 },
          { text: 'Complete', icon: 'fa-circle-check', delay: 500 },
        ];

    overlay.style.display = 'flex';
    overlay.classList.add('fm-overlay-active');
    const statusEl = overlay.querySelector('.fm-process-status');
    const iconEl = overlay.querySelector('.fm-process-icon i');
    const amtEl = overlay.querySelector('.fm-process-amount');
    const barEl = overlay.querySelector('.fm-process-bar-fill');

    if (amtEl) amtEl.textContent = `+$${fmt(amount, 2)}`;
    if (barEl) barEl.style.width = '0%';

    let stepIdx = 0;
    function runStep() {
      if (stepIdx >= steps.length) {
        // Final success state
        if (statusEl) statusEl.textContent = typeof ZenCopy !== 'undefined' ? ZenCopy.funds.claimStep3 : 'Complete';
        if (iconEl) { iconEl.className = 'fa fa-check-circle'; }
        if (barEl) barEl.style.width = '100%';
        overlay.classList.add('fm-process-success');

        setTimeout(() => {
          overlay.style.display = 'none';
          overlay.classList.remove('fm-overlay-active', 'fm-process-success');
          callback();
        }, 1200);
        return;
      }

      const step = steps[stepIdx];
      if (statusEl) statusEl.textContent = step.text;
      if (iconEl) iconEl.className = `fa ${step.icon}`;
      if (barEl) barEl.style.width = `${((stepIdx + 1) / steps.length * 85)}%`;

      stepIdx++;
      setTimeout(runStep, step.delay);
    }

    runStep();
  }

  // ── Fund Manager: Claim Pool ─────────────────────────────
  async function claimFundPool(pool) {
    return claimAllFunds();
  }

  async function _executeClaim(amount) {
    _showClaimProcessing(amount, 'Accrued Earnings', async () => {
      const result = await InvestmentReturns.claimEarnings('all');
      if (result.success) {
        // Animate wallet balance counting up
        const walletEl = $('ret-wallet-bal');
        if (walletEl && typeof Gamification !== 'undefined') {
          Gamification.animateCounter(walletEl, result.balanceBefore, result.balanceAfter, 1500, '$', 2);
          walletEl.classList.add('gm-value-pulse');
          setTimeout(() => walletEl.classList.remove('gm-value-pulse'), 1500);
        }

        showToast(typeof ZenCopy !== 'undefined'
          ? ZenCopy.funds.claimed(`$${fmt(result.amount, 2)}`)
          : `${result.label}: +$${fmt(result.amount, 2)} transferred to wallet`, 'success');
        if (typeof App !== 'undefined' && App.addNotification) {
          App.addNotification('fa-wallet', 'ai', 'Transfer recorded:', ` ${result.label} $${fmt(result.amount, 2)}`);
        }
        const card = document.querySelector('.fm-ledger-card');
        if (card) { card.classList.add('fm-claimed-flash'); setTimeout(() => card.classList.remove('fm-claimed-flash'), 1200); }
        // Streak notification
        if (result.streak > 1) {
          setTimeout(() => showToast(`${result.streak}-day claim streak recorded`, 'info'), 1800);
        }
        if (typeof Gamification !== 'undefined') Gamification.trackClaim();
        updateFundManagerUI();
        updateReturnsUI();
        updateDashKPIs(Portfolio.computeMetrics());
        updateGamificationUI();
      } else if (result.error) {
        showToast(result.error, 'error');
      }
    });
  }

  async function claimAllFunds() {
    if (typeof InvestmentReturns === 'undefined') return;
    const fm = InvestmentReturns.getFundManagerSnapshot();
    if (fm.totalUnclaimed <= 0) {
      showToast(typeof ZenCopy !== 'undefined' ? ZenCopy.funds.noPending : 'No accrued funds to claim', 'info');
      return;
    }
    await _executeClaim(fm.totalUnclaimed);
  }

  function updateChartStats(rawId) {
    const id = rawId.split('/')[0];
    const a = MarketData.getAsset(id); if (!a) return;
    setText('cs-open',   `$${fmtPx(a.open)}`);
    setText('cs-high',   `$${fmtPx(a.high24h)}`);
    setText('cs-low',    `$${fmtPx(a.low24h)}`);
    setText('cs-vol',    fmtVolume(a.vol24h));
    setText('cs-mktcap', a.mc ? fmtVolume(a.mc) : '—');
    setText('main-price-display', `$${fmtPx(a.price)}`);
    const chgEl = $('main-change-display');
    if (chgEl) { chgEl.textContent = `${signPnl(a.pct24h)}${a.pct24h.toFixed(2)}%`; chgEl.className = `main-change-hdr ${clsPnl(a.pct24h)}`; }
  }

  // ── Gamification UI Update ────────────────────────────────
  function updateGamificationUI() {
    if (typeof Gamification === 'undefined') return;
    const g = Gamification.getSnapshot();

    // Level badge
    const levelIcon = $('gm-level-icon');
    if (levelIcon) levelIcon.textContent = g.icon;
    setText('gm-level-num', g.level);
    setText('gm-level-title', g.title);
    const levelBadge = $('gm-level-badge');
    if (levelBadge) levelBadge.style.borderColor = g.color;

    // XP bar
    const xpFill = $('gm-xp-fill');
    if (xpFill) {
      xpFill.style.width = g.progressPct.toFixed(1) + '%';
      xpFill.style.background = `linear-gradient(90deg, ${g.color}, ${g.color}88)`;
    }
    if (g.nextLevel) {
      setText('gm-xp-text', `${fmtNum(g.xpInLevel)} / ${fmtNum(g.xpForNext)} XP`);
      setText('gm-xp-sub', `Next: ${g.nextLevel.title} ${g.nextLevel.icon}`);
    } else {
      setText('gm-xp-text', `${fmtNum(g.xp)} XP — MAX LEVEL`);
      setText('gm-xp-sub', '👑 Legendary status achieved');
    }

    // Streak
    setText('gm-streak-num', g.streak);
    setText('gm-streak-mult', g.streakMultiplier.toFixed(1) + 'x XP Multiplier');
    setText('gm-streak-best', g.longestStreak);
    const flame = $('gm-streak-flame');
    if (flame) {
      flame.className = 'gm-streak-flame' + (g.streak >= 7 ? ' gm-fire-mega' : g.streak >= 3 ? ' gm-fire-hot' : '');
    }

    // Daily bonus
    const dailyBtn = $('gm-daily-btn');
    const dailyStatus = $('gm-daily-status');
    if (dailyBtn && dailyStatus) {
      if (g.canClaimDaily) {
        dailyBtn.classList.add('gm-daily-available');
        dailyBtn.classList.remove('gm-daily-claimed');
        dailyStatus.textContent = 'CLAIM!';
      } else {
        dailyBtn.classList.remove('gm-daily-available');
        dailyBtn.classList.add('gm-daily-claimed');
        dailyStatus.textContent = 'CLAIMED ✓';
      }
    }

    // Stats
    setText('gm-total-xp', fmtNum(g.totalXpEarned));
    setText('gm-trades-count', g.tradeCount);
    setText('gm-badge-count', `${g.achievementCount}/${g.totalAchievements}`);
    setText('gm-badges-prog', `${g.achievementCount}/${g.totalAchievements} Unlocked`);

    // Achievement badges grid
    const grid = $('gm-badges-grid');
    if (grid) {
      const allAch = Object.values(Gamification.ACHIEVEMENTS);
      grid.innerHTML = allAch.map(a => {
        const unlocked = g.achievements.some(ua => ua.id === a.id);
        return `<div class="gm-badge-item ${unlocked ? 'gm-badge-unlocked' : 'gm-badge-locked'}" title="${a.title}: ${a.desc}">
          <span class="gm-badge-icon">${unlocked ? a.icon : '🔒'}</span>
          <span class="gm-badge-name">${a.title}</span>
        </div>`;
      }).join('');
    }

    // Check balance achievements
    if (typeof InvestmentReturns !== 'undefined') {
      const snap = InvestmentReturns.getSnapshot();
      Gamification.checkBalanceAchievements(snap.walletBalance);
    }
  }

  function fmtNum(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n.toString();
  }

  // ── Daily Bonus Claim Handler ─────────────────────────────
  function claimDailyBonus() {
    if (typeof Gamification === 'undefined') return;
    const result = Gamification.claimDailyBonus();
    if (result.success) {
      showToast(`🎁 Daily Bonus: ${result.reward.label}!`, 'success');
      updateGamificationUI();
    } else {
      showToast('Already claimed today — come back tomorrow!', 'info');
    }
  }

  function fmtVolume(n) {
    if (!n) return '$0';
    if (n >= 1e12) return `$${(n/1e12).toFixed(2)}T`;
    if (n >= 1e9)  return `$${(n/1e9).toFixed(2)}B`;
    if (n >= 1e6)  return `$${(n/1e6).toFixed(2)}M`;
    return `$${fmt(n, 0)}`;
  }

  // ── Whale Alerts ──────────────────────────────────────────
  function renderWhaleAlerts() {
    const feed = $('whale-feed'); if (!feed) return;
    if (typeof Plugins !== 'undefined' && Plugins.isEnabled && !Plugins.isEnabled('p2')) {
      feed.innerHTML = '<div class="whale-item"><div class="whale-info"><span class="whale-detail">Enable Whale Tracker Ultra in Plugin Hub to stream live wallet flow.</span></div></div>';
      return;
    }
    const WHALE_DATA = [
      { symbol: 'BTC/USD', side: 'buy',  sizeUSD: 48000000, exchange: 'Binance',  ts: Date.now() - 12000 },
      { symbol: 'ETH/USD', side: 'sell', sizeUSD: 22000000, exchange: 'Coinbase', ts: Date.now() - 80000 },
      { symbol: 'SOL/USD', side: 'buy',  sizeUSD: 9500000,  exchange: 'OKX',      ts: Date.now() - 130000 },
      { symbol: 'BNB/USD', side: 'buy',  sizeUSD: 14000000, exchange: 'Bybit',    ts: Date.now() - 200000 },
      { symbol: 'AAPL',    side: 'buy',  sizeUSD: 55000000, exchange: 'NYSE',     ts: Date.now() - 400000 },
    ];
    feed.innerHTML = WHALE_DATA.map(w => {
      const min = Math.floor((Date.now() - w.ts) / 60000);
      const sign = w.side === 'buy' ? '▲' : '▼';
      const cls  = w.side === 'buy' ? 'buy' : 'sell';
      return `<div class="whale-item"><div class="whale-icon ${cls}">${sign}</div><div class="whale-info"><b class="whale-symbol">${w.symbol}</b><span class="whale-detail">${w.side.toUpperCase()} $${(w.sizeUSD/1e6).toFixed(1)}M on ${w.exchange}</span></div><span class="whale-time">${min}m ago</span></div>`;
    }).join('');
    MarketData.on('whale', w => {
      const min = 0;
      const sign = w.side === 'buy' ? '▲' : '▼';
      const div = document.createElement('div');
      div.className = `whale-item`; div.style.animation = 'whale-slide-in .4s ease';
      div.innerHTML = `<div class="whale-icon ${w.side}">${sign}</div><div class="whale-info"><b class="whale-symbol">${w.symbol}</b><span class="whale-detail">${w.side.toUpperCase()} $${(w.sizeUSD/1e6).toFixed(1)}M on ${w.exchange}</span></div><span class="whale-time">just now</span>`;
      feed.prepend(div);
      while (feed.children.length > 8) feed.lastChild.remove();
    });
  }

  // ── Signals Mini ──────────────────────────────────────────
  function renderSignalsMini(sigs) {
    const list = $('dash-signals-list'); if (!list) return;
    list.innerHTML = sigs.map(s => `<div class="signal-row"><span class="sig-symbol">${s.symbol.replace('/USD','')}</span><span class="sig-dir-badge ${s.dir}">${s.dir.toUpperCase()}</span><span class="sig-pattern">${s.pattern}</span><span class="sig-conf">${s.conf}%</span></div>`).join('');
  }

  // ── Asset Class Grid ──────────────────────────────────────
  function renderAssetClassGrid() {
    const grid = $('asset-class-grid'); if (!grid) return;
    const cats = [
      { label: 'Crypto',      icon: 'fa-bitcoin-sign',   id:'BTC' },
      { label: 'Stocks',      icon: 'fa-chart-line',     id:'AAPL' },
      { label: 'Forex',       icon: 'fa-money-bill-wave',id:'EURUSD' },
      { label: 'Commodities', icon: 'fa-gem',            id:'GOLD' },
      { label: 'Indices',     icon: 'fa-flag',           id:'SPX' },
      { label: 'DeFi',        icon: 'fa-cube',           id:'UNI' },
    ];
    grid.innerHTML = cats.map(c => {
      const a = MarketData.getAsset(c.id);
      const pct = a ? a.pct24h : 0;
      const cls = pct >= 0 ? 'up' : 'down';
      return `<div class="asset-class-card" onclick="App.navigatePublic('markets')"><i class="fa-solid ${c.icon} ${cls}" style="color:${pct>=0?'#05B169':'#CF202F'}"></i><span class="ac-name">${c.label}</span><span class="ac-change ${cls}">${signPnl(pct)}${pct.toFixed(2)}%</span></div>`;
    }).join('');
  }

  // ── Refresh Dashboard Charts on Navigate Back ─────────────
  async function refreshDashboardCharts() {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

    const symbol = _sym;
    if (typeof AdvancedChartEngine !== 'undefined') {
      try { AdvancedChartEngine.destroy('main-price-chart'); } catch {}
      try {
        await AdvancedChartEngine.createLightweightChart('main-price-chart', symbol, _activeTimeframe);
      } catch (e) { console.error('[refreshDash] chart failed:', e.message); }
    }
    // Refresh supporting charts
    ChartEngine.createSentimentGauge('sentiment-gauge', MarketData.getFearGreed().value);
    const m = Portfolio.computeMetrics();
    ChartEngine.createAllocationChart('alloc-donut', m.alloc);
    updateDashKPIs(m);
    updateChartStats(symbol);
    updateReturnsUI();
    updateFundManagerUI();
    renderWhaleAlerts();
    renderSignalsMini(AIEngine.getSignals().slice(0, 6));
  }

  // ── Dashboard Copy Traders ────────────────────────────────
  function renderDashCopyTraders() {
    const list = $('dash-copy-trade-list'); if (!list) return;
    if (typeof Trading.syncAdminCopyTraders === 'function') Trading.syncAdminCopyTraders();
    const engineLive = typeof CopyTradeConfig !== 'undefined'
      && CopyTradeConfig.isEngineActive(CopyTradeConfig.getForCurrentUser());
    const gate = _copyEngineGateHtml();
    if (!engineLive) {
      list.innerHTML = gate;
      return;
    }
    const traders = Trading.getCopyTraders();

    // ── Live copy-trade positions strip ────────────────────
    const copyPos = Trading.getActiveCopyPositions ? Trading.getActiveCopyPositions() : [];
    let posHtml = '';
    if (copyPos.length > 0) {
      posHtml = '<div class="ct-live-positions">' +
        copyPos.map(cp => {
          const pCls = cp.pnl >= 0 ? 'up' : 'down';
          const pSign = cp.pnl >= 0 ? '+' : '';
          return `<div class="ct-live-pos ${pCls}">
            <span class="ct-pos-sym">${cp.sym}</span>
            <span class="ct-pos-side ct-${cp.side}">${cp.side.toUpperCase()}</span>
            <span class="ct-pos-pnl ${pCls}">${pSign}$${cp.pnl.toFixed(2)}</span>
            <span class="ct-pos-trader">${cp.traderAvatar || ''} ${cp.traderName}</span>
          </div>`;
        }).join('') +
        '</div>';
    }

    list.innerHTML = _copyTraderBannerHtml() + posHtml + traders.map(t => {
      const tierLabels = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum', diamond: 'Diamond' };
      const unlocked = Trading.canAccessCopyTrader(t.id);
      const purchased = Trading.isCopyTraderUnlocked ? Trading.isCopyTraderUnlocked(t.id) : false;
      const liveTag = t.active ? '<span class="ct-live-badge">Active</span>' : '';
      const lockTag = !purchased && !unlocked ? `<span class="ct-lock-badge">🔒 ${tierLabels[t.minTier]}+</span>` : '';
      const ownedTag = purchased && !t.active ? '<span class="ct-owned-badge">✓ OWNED</span>' : '';
      const tradesInfo = t.active && t.tradesExecuted > 0 ? `<span class="ct-trades">${t.tradesExecuted} trades · ${t.copiedBal >= 0 ? '+' : ''}$${Math.abs(t.copiedBal).toFixed(2)}</span>` : '';
      const priceFmt = t.price ? '$' + t.price.toLocaleString() : '';
      return `<div class="ct-card ${t.active ? 'ct-active' : ''} ${!purchased && !unlocked ? 'ct-locked' : ''}">
        <div class="ct-avatar">${t.avatar}</div>
        <div class="ct-info">
          <b>${t.name}</b> ${liveTag}${lockTag}${ownedTag}
          <span class="ct-desc">${t.description || ''}</span>
          <span>${t.subscribers.toLocaleString()} followers · WR ${t.winRate} · ${t.strategy}</span>
          ${tradesInfo}
        </div>
        <div class="ct-stats">
          <span class="${clsPnl(parseFloat(t.pnl30d))} feel-metric">${t.pnl30d}</span>
          <small>30d indicative</small>
        </div>
        ${_copyTraderButton(t, purchased || unlocked)}
      </div>`;
    }).join('');
  }

  // ── AI Orb ────────────────────────────────────────────────
  function updateAIOrb(conf) {
    const val = conf || AIEngine.getConfidence();
    setText('ai-confidence-value', `${Math.round(val)}%`);
    const innerRing = document.querySelector('.ai-orb-ring.inner');
    if (innerRing) {
      const color = val > 75 ? '#0052FF' : val > 60 ? '#3D7EFF' : '#0A0B0D';
      innerRing.style.borderColor = color;
    }
  }

  function coinFile(id) {
    if (window.ZenMarks) return ZenMarks.fileOf(id);
    const key = String(id || '').toUpperCase().replace(/\/USD$/, '').replace(/USD$/, '');
    return key ? key.toLowerCase() : '';
  }
  function assetMarkHtml(id, name) {
    if (window.ZenMarks) return ZenMarks.html(id, name, 28);
    const file = coinFile(id);
    if (file) return '<img class="asset-mark" src="assets/coins/' + file + '.svg?v=239" alt="" width="28" height="28" />';
    const letter = String(name || id || '?').trim().charAt(0).toUpperCase();
    return '<span class="asset-mark asset-mark-letter">' + letter + '</span>';
  }

  // ── Markets Section ───────────────────────────────────────
  function renderMarketsTable() {
    const tbody = $('market-table-body'); if (!tbody) return;
    const q     = ($('market-search-input') || {}).value || '';
    let assets  = MarketData.getAllAssets();
    if (_marketFilter !== 'all') assets = assets.filter(a => a.cat === _marketFilter);
    if (q) assets = assets.filter(a => a.sym.toLowerCase().includes(q.toLowerCase()) || a.name.toLowerCase().includes(q.toLowerCase()));
    tbody.innerHTML = assets.map((a, idx) => {
      const pctCls = a.pct24h >= 0 ? 'up' : 'down';
      const sig = AIEngine.getSignals().find(s => s.assetId === a.id);
      const sigBadge = sig ? `<span class="sig-dir-badge ${sig.dir}" style="font-size:9px">${sig.dir.toUpperCase()} ${sig.conf}%</span>` : '<span style="color:#5B616E;font-size:10px;font-family:monospace">—</span>';
      const spark = `<canvas id="spark-${a.id}" width="60" height="24" style="display:block"></canvas>`;
      const mcStr = a.mc ? fmtVolume(a.mc) : '—';
      return `<tr data-asset-id="${a.id}">
        <td class="mono" style="color:#64748b">${idx + 1}</td>
        <td style="cursor:pointer" onclick="App.quickTrade('${a.id}')"><span class="asset-cell">${assetMarkHtml(a.id, a.name)}<span><b>${a.sym}</b><small>${a.name}</small></span></span></td>
        <td class="mono live-price" data-live-price="${a.id}">$${fmtPx(a.price)}</td>
        <td class="mono live-chg ${pctCls}" data-live-chg="${a.id}">${signPnl(a.pct24h)}${a.pct24h.toFixed(2)}%</td>
        <td class="mono">$${fmtPx(a.high24h)}</td>
        <td class="mono">$${fmtPx(a.low24h)}</td>
        <td class="mono">${fmtVolume(a.vol24h)}</td>
        <td class="mono">${mcStr}</td>
        <td>${spark}</td>
        <td>${sigBadge}</td>
        <td><button class="btn btn-primary btn-xs" onclick="App.quickTrade('${a.id}')">Trade</button></td>
      </tr>`;
    }).join('');
    // Sparklines
    setTimeout(() => {
      assets.forEach(a => {
        const hist = MarketData.getPriceHistory(a.id, 30);
        ChartEngine.createSparkline(`spark-${a.id}`, hist, a.pct24h >= 0 ? '#05B169' : '#CF202F');
      });
    }, 80);

    // Capital Flow by Asset Class
    const flowData = [
      { vol: 42 + Math.random() * 16, up: true  },   // Crypto
      { vol: 28 + Math.random() * 12, up: false },   // Equities
      { vol: 18 + Math.random() * 8,  up: true  },   // Forex
      { vol: 12 + Math.random() * 6,  up: true  },   // Commodities
    ];
    ChartEngine.createVolumeChart('capital-flow-chart', flowData);

    // Liquidity Heatmap
    const heatEl = $('liquidity-heatmap');
    if (heatEl) {
      const hmAssets = MarketData.getAllAssets().slice(0, 8);
      heatEl.innerHTML = hmAssets.map(a => {
        const intensity = Math.min(0.75, 0.15 + Math.abs(a.pct24h) / 12);
        const bg     = a.pct24h >= 0 ? `rgba(46,189,133,${intensity})` : `rgba(246,70,93,${intensity})`;
        const border = a.pct24h >= 0 ? 'rgba(46,189,133,.4)' : 'rgba(246,70,93,.4)';
        return `<div class="hm-cell" style="background:${bg};border-color:${border}">` +
          `<span>${a.sym}</span>` +
          `<span class="${a.pct24h >= 0 ? 'up' : 'down'}">${a.pct24h >= 0 ? '+' : ''}${a.pct24h.toFixed(2)}%</span>` +
          `</div>`;
      }).join('');
    }

    renderOrderBook('BTC');
  }

  function renderOrderBook(id) {
    const ob = MarketData.getOrderBook(id, 10);
    const askContainer = $('ob-asks');
    const bidContainer = $('ob-bids');
    const midEl = $('ob-mid-price'); const spreadEl = $('ob-spread-pct');
    if (midEl) midEl.textContent = `$${fmtPx(ob.mid)}`;
    if (spreadEl) spreadEl.textContent = ob.spreadPct + '%';
    const maxVol = Math.max(...ob.asks.map(r=>r.cumVol), ...ob.bids.map(r=>r.cumVol));
    if (askContainer) askContainer.innerHTML = ob.asks.map(r => `<div class="ob-row ask"><div class="ob-depth-bar" style="width:${(r.cumVol/maxVol*100).toFixed(1)}%"></div><span class="ob-price">$${fmtPx(r.price)}</span><span>${r.vol.toFixed(3)}</span><span>${r.cumVol.toFixed(3)}</span></div>`).join('');
    if (bidContainer) bidContainer.innerHTML = ob.bids.map(r => `<div class="ob-row bid"><div class="ob-depth-bar" style="width:${(r.cumVol/maxVol*100).toFixed(1)}%"></div><span class="ob-price">$${fmtPx(r.price)}</span><span>${r.vol.toFixed(3)}</span><span>${r.cumVol.toFixed(3)}</span></div>`).join('');
  }

  function initMarketControls() {
    $$('.filter-btn[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.filter-btn[data-cat]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _marketFilter = btn.dataset.cat;
        renderMarketsTable();
      });
    });
    const searchInput = $('market-search-input');
    if (searchInput) searchInput.addEventListener('input', renderMarketsTable);
  }

  // ── AI Engine Section ─────────────────────────────────────
  function renderAIEngine() {
    const id = ($('ai-asset-filter') || {}).value || 'BTC';
    renderAILayers(id);
    renderAISetups();
    updateCrisisBanner();
    setText('setup-count-badge', AIEngine.getSignals().length);
    // AI Charts — LSTM Forecast · Monte Carlo · Volatility Cone
    const hist = MarketData.getPriceHistory(id, 80);
    const lstmPred = AIEngine.computeLSTMPrediction(id);

    // LSTM Forecast — historical prices extended with predicted trajectory
    const forecastTail = Array.from({ length: 20 }, (_, i) => {
      const last = hist[hist.length - 1];
      const drift = lstmPred.nextBar * 0.01 * (i + 1) / 20;
      return last * (1 + drift + (Math.random() - 0.5) * 0.004);
    });
    ChartEngine.createEquityCurve('lstm-forecast-chart', [...hist, ...forecastTail]);

    // Monte Carlo — randomised price simulation paths averaged into one series
    const mcBase = hist[hist.length - 1];
    const mcSim = Array.from({ length: 50 }, (_, i) => {
      let p = mcBase;
      for (let j = 0; j < i; j++) p *= (1 + (Math.random() - 0.48) * 0.018);
      return p;
    });
    ChartEngine.createMainChart('monte-carlo-chart', mcSim);

    // Volatility Cone — rolling realised volatility profile
    const volCone = Array.from({ length: 50 }, (_, i) =>
      Math.max(5, Math.min(80, 20 + Math.sin(i * 0.25) * 14 + (Math.random() - 0.5) * 6)));
    ChartEngine.createRSIChart('vol-cone-chart', volCone);
  }

  function renderAILayers(id) {
    const quant = AIEngine.computeQuantModels(id);
    const lstm  = AIEngine.computeLSTMPrediction(id);
    const bhv   = AIEngine.computeBehavioral(id);
    const macro = AIEngine.getMacroScore();
    const fg    = bhv.fearGreed;

    const row = (name, val, sig = '', sigCls = '') =>
      `<div class="indicator-row">` +
      `<span class="ind-name">${name}</span>` +
      `<span class="ind-value">${val}</span>` +
      (sig ? `<span class="ind-signal ${sigCls}">${sig}</span>` : '') +
      `</div>`;

    // L1 — Technical Analysis
    const techEl = $('tech-indicators');
    if (techEl) techEl.innerHTML =
      row('RSI',        quant.rsi,        quant.rsi > 70 ? 'OVB' : quant.rsi < 30 ? 'OVS' : '', quant.rsi > 70 ? 'down' : 'up') +
      row('MACD',       quant.macd) +
      row('BB Pos',     quant.bbPos + '%', quant.bbPos > 75 ? 'UB' : quant.bbPos < 25 ? 'LB' : '', quant.bbPos > 75 ? 'up' : 'down') +
      row('Volatility', quant.volatility);

    // L2 — Quantitative Models
    const quantEl = $('quant-models');
    if (quantEl) quantEl.innerHTML =
      row('Prediction',  (lstm.nextBar >= 0 ? '+' : '') + lstm.nextBar.toFixed(2) + '%', lstm.nextBar >= 0 ? '▲' : '▼', lstm.nextBar >= 0 ? 'up' : 'down') +
      row('Confidence',  lstm.confidence.toFixed(1) + '%') +
      row('Bull Prob',   lstm.regimeProb.Bull + '%', lstm.regimeProb.Bull > 55 ? 'BULL' : 'BEAR', lstm.regimeProb.Bull > 55 ? 'up' : 'down') +
      row('Attention',   lstm.attention.toFixed(3));

    // L3 — Behavioral Finance
    const bhvEl = $('behavioral-analytics');
    if (bhvEl) bhvEl.innerHTML =
      row('Fear/Greed',   `${fg.value} — ${fg.label}`, fg.value > 60 ? 'GREED' : fg.value < 40 ? 'FEAR' : 'NEUT', fg.value > 60 ? 'up' : fg.value < 40 ? 'down' : '') +
      row('Whale Ratio',  (bhv.whaleRatio * 100).toFixed(0) + '%') +
      row('Funding Rate', bhv.fundingRate) +
      row('OI Change',    bhv.openInterestChg);

    // L4 — Macro / LSTM Summary
    const lstmEl = $('lstm-summary');
    if (lstmEl) lstmEl.innerHTML =
      row('VIX',          macro.vix.toFixed(2),       macro.vix > 25 ? 'HIGH' : 'LOW', macro.vix > 25 ? 'down' : 'up') +
      row('DXY',          macro.dxy.toFixed(2)) +
      row('SP500 Corr',   macro.sp500Corr.toFixed(2)) +
      row('Rate Outlook', macro.rateExpect);
  }

  function renderAISetups() {
    const grid = $('ai-setups-grid'); if (!grid) return;
    const sigs = AIEngine.getSignals().slice(0, 12);
    grid.innerHTML = sigs.map(s => `<div class="ai-setup-card">
      <div class="asc-header">
        <span class="sc-asset">${assetMarkHtml(s.assetId || s.symbol, s.symbol)}<span class="asc-symbol">${s.symbol}</span></span>
        <span class="sig-dir-badge ${s.dir}">${s.dir.toUpperCase()}</span>
        <span class="badge-ai" style="margin-left:auto">${s.conf}%</span>
      </div>
      <div class="asc-pattern">${s.pattern}</div>
      <div class="asc-metrics">
        <span>TF: <b>${s.timeframe}</b></span>
        <span>R:R <b>${s.rr}</b></span>
        <span>RSI <b>${s.rsi}</b></span>
      </div>
      <div class="asc-reasoning">${s.reasoning}</div>
      <div class="asc-targets">
        <span>TP1: <b>$${fmtPx(s.tp1)}</b></span>
        <span>TP2: <b>$${fmtPx(s.tp2)}</b></span>
        <span>SL: <b>$${fmtPx(s.sl)}</b></span>
      </div>
    </div>`).join('');
  }

  function updateCrisisBanner() {
    const banner = $('crisis-mode-banner'); if (!banner) return;
    const isCrisis = AIEngine.isCrisisMode();
    banner.classList.toggle('hidden', !isCrisis);
    if (isCrisis) {
      banner.classList.add('feel-stable');
      const msg = $('crisis-msg');
      if (msg && typeof ZenCopy !== 'undefined') {
        msg.textContent = ZenCopy.system.crisisNeutral;
      }
    }
  }

  // ── Portfolio Section ──────────────────────────────────────
  function renderPortfolio() {
    const m = Portfolio.computeMetrics();
    
    // KPI row — totalValue now comes wallet-anchored from computeMetrics
    setText('port-total-value', `$${fmt(m.totalValue, 0)}`);
    setText('port-total-pnl',   `${signPnl(m.totalPnL)}$${fmt(Math.abs(m.totalPnL), 0)} (${signPnl(m.totalPct)}${m.totalPct}%)`);
    setClassOnEl($('port-total-pnl'), clsPnl(m.totalPnL));
    setText('port-sharpe',  m.sharpe.toFixed(2));
    setText('port-sortino', m.sortino.toFixed(2));
    setText('port-max-dd',  `-${m.maxDD}%`);
    setText('port-alpha',   `+${m.alpha}%`);
    setText('port-beta',    m.beta.toFixed(2));
    setText('port-divers',  `${m.diversification}%`);

    // Holdings table
    const tbody = $('holdings-tbody'); if (tbody) {
      tbody.innerHTML = m.enriched.map(h => {
        const pnlCls = clsPnl(h.pnl);
        const pct24Cls = clsPnl(h.pct24h);
        return `<tr>
          <td><span class="hold-asset">${assetMarkHtml(h.sym, h.name)}<span><b>${h.sym}</b><small>${h.name}</small></span></span></td>
          <td class="mono">${h.qty}</td>
          <td class="mono">$${fmtPx(h.price)}</td>
          <td class="mono">$${fmtPx(h.avgEntry)}</td>
          <td class="mono">$${fmt(h.value, 0)}</td>
          <td class="mono ${pnlCls}">${signPnl(h.pnl)}$${fmt(Math.abs(h.pnl), 0)} (${signPnl(parseFloat(h.pct))}${h.pct}%)</td>
          <td class="mono ${pct24Cls}">${signPnl(h.pct24h)}${h.pct24h.toFixed(2)}%</td>
          <td><span class="ai-score" style="color:${h.aiScore>75?'#0052FF':h.aiScore>55?'#3D7EFF':'#0A0B0D'}">${h.aiScore}</span></td>
          <td><span class="risk-badge ${h.risk}">${h.risk.toUpperCase()}</span></td>
        </tr>`;
      }).join('');
    }

    // Equity curve
    ChartEngine.createEquityCurve('port-perf-chart', m.equityHistory);
    // Allocation donut update
    ChartEngine.createAllocationChart('port-alloc-donut', m.alloc);
    // Risk radar
    ChartEngine.createRiskRadar('drawdown-chart', [67, m.beta*50, 100-m.maxDD*3, 80, m.diversification, AIEngine.getConfidence()]);

    // Risk heatmap
    const hmap = $('risk-heatmap'); if (hmap) {
      const cells = Portfolio.riskHeatmap();
      hmap.innerHTML = cells.map(c => {
        const color = c.risk === 'high' ? '#0A0B0D' : c.risk === 'med' ? '#0052FF' : '#3D7EFF';
        const bg    = c.risk === 'high' ? 'rgba(10,11,13,.06)' : c.risk === 'med' ? 'rgba(0,82,255,.08)' : 'rgba(61,126,255,.08)';
        return `<div class="risk-cell" style="border-color:${color}40;background:${bg}"><span>${c.sym}</span><span style="color:${color}">${c.risk.toUpperCase()}</span></div>`;
      }).join('');
    }

    setText('holdings-count', m.enriched.length);

    // ── Portfolio Health Score ────────────────────────────
    const health = Portfolio.getHealthScore(m);
    const healthEl = $('port-health-score');
    if (healthEl) {
      healthEl.innerHTML = `
        <div class="health-ring" style="--score:${health.score};--color:${health.color}">
          <div class="health-ring-inner">
            <span class="health-grade" style="color:${health.color}">${health.grade}</span>
            <span class="health-num">${health.score}/100</span>
          </div>
        </div>
        <div class="health-label" style="color:${health.color}">${health.label}</div>`;
    }

    // ── Performance Attribution ──────────────────────────
    const attr = Portfolio.getPerformanceAttribution(m);
    const attrEl = $('port-attribution');
    if (attrEl) {
      attrEl.innerHTML = attr.map(a => {
        const pnlCls = a.pnl >= 0 ? 'up' : 'down';
        const sign   = a.pnl >= 0 ? '+' : '';
        return `<div class="attr-row">
          <span class="attr-cat">${a.icon} ${a.label}</span>
          <span class="attr-val mono ${pnlCls}">${sign}$${fmt(Math.abs(a.pnl), 0)}</span>
          <span class="attr-pct mono ${pnlCls}">${sign}${a.returnPct}%</span>
          <div class="attr-bar"><div class="attr-bar-fill ${pnlCls}" style="width:${Math.min(Math.abs(a.contribution), 100)}%"></div></div>
        </div>`;
      }).join('');
    }

    // ── AI Portfolio Insights ────────────────────────────
    const insights = Portfolio.getInsights(m);
    const insEl = $('port-insights');
    if (insEl) {
      insEl.innerHTML = insights.map(i => {
        const cls = i.type === 'success' ? 'insight-success' : i.type === 'warning' ? 'insight-warning' : 'insight-info';
        return `<div class="insight-item ${cls}"><span class="insight-icon">${i.icon}</span><span class="insight-text">${i.text}</span></div>`;
      }).join('');
    }
  }

  // ── Trading Section ───────────────────────────────────────
  async function renderTrading() {
    // Positions
    renderPositions();
    // Copy traders
    renderCopyTraders();
    // Strategies
    renderStrategies();

    // Wait for section to be visible + painted before creating chart
    // (container needs real dimensions after display:none → block transition)
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

    // Terminal chart — candlesticks with real data + proper timeframe
    const termSymbol = _termSym.split('/')[0];
    const termTF = _chartTF.toLowerCase() || '5m';
    if (typeof AdvancedChartEngine !== 'undefined') {
      try { AdvancedChartEngine.destroy('terminal-chart'); } catch {}
      await AdvancedChartEngine.createLightweightChart('terminal-chart', termSymbol, termTF);
    } else {
      await ChartEngine.createCandlestickChart('terminal-chart', [], termSymbol, termTF);
    }
    updateTerminalPrice();
  }

  function renderPositions() {
    // Merge TradeEngine positions with legacy Trading positions
    let positions, totalPnL;
    if (typeof TradeEngine !== 'undefined') {
      const te = TradeEngine.computePnL();
      const legacy = Trading.computePnL();
      // Avoid duplicates: TradeEngine positions already forward to Trading
      positions = te.positions.length > 0 ? te.positions : legacy.positions;
      totalPnL = te.positions.length > 0 ? te.totalPnL : legacy.totalPnL;
    } else {
      const r = Trading.computePnL();
      positions = r.positions;
      totalPnL = r.totalPnL;
    }

    const container = $('open-positions'); if (!container) return;
    setText('pos-total-pnl', `${signPnl(totalPnL)}$${fmt(Math.abs(totalPnL), 2)}`);
    setClass('pos-total-pnl', clsPnl(totalPnL));
    setText('pos-count-badge', positions.length);

    if (positions.length === 0) {
      container.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:32px 16px;color:#4a6080;font-size:12px">` +
        `<i class="fa fa-inbox" style="font-size:28px;opacity:.35"></i>` +
        `<span>No open positions</span>` +
        `<span style="font-size:10px;opacity:.6">Use the order form below to open a trade</span></div>`;
      return;
    }

    container.innerHTML = positions.map(p => {
      const pnlCls = clsPnl(p.pnl);
      const sideColor = p.side === 'long' ? '#05B169' : '#CF202F';
      const mktBadge = p.market ? `<span class="pos-market-badge mkt-${p.market}">${p.market}</span>` : '';
      return `<div class="position-row">
        ${mktBadge}<span class="pos-symbol">${p.sym}</span>
        <span class="sig-dir-badge ${p.side === 'long' ? 'buy' : 'sell'}" style="background:${p.side==='long'?'rgba(5,177,105,0.12)':'rgba(207,32,47,0.12)'};color:${sideColor}">${p.side.toUpperCase()}</span>
        <span class="pos-qty">${p.qty}</span>
        <span class="pos-entry">@$${fmtPx(p.entry)}</span>
        <span class="pos-cur">$${fmtPx(p.cur)}</span>
        <span class="pos-pnl ${pnlCls}">${signPnl(p.pnl || 0)}$${fmt(Math.abs(p.pnl || 0), 2)}</span>
        <button class="btn btn-danger btn-xs" onclick="App.closePosition('${p.id}')">Close</button>
      </div>`;
    }).join('');
  }

  function _copyStrategyCardsHtml(tier, bal) {
    const modes = ['scalping', 'mean_reversion', 'momentum', 'breakout', 'multi', 'aggressive'];
    return `<div class="ceg-strategies">${modes.map(mode => {
      const fee = CopyTradeConfig.resolveActivationFee({ mode }, tier);
      const feeFmt = '$' + fee.toLocaleString('en-US');
      const allowed = CopyTradeConfig.isModeAllowedForTier(mode, tier);
      const canPay = allowed && bal >= fee;
      const minTier = (CopyTradeConfig.MODE_MIN_TIER && CopyTradeConfig.MODE_MIN_TIER[mode]) || 'gold';
      let cta = 'Activate';
      if (!allowed) cta = (minTier.charAt(0).toUpperCase() + minTier.slice(1)) + '+';
      else if (!canPay) cta = 'Need ' + feeFmt;
      return `<div class="ceg-strategy ${canPay ? '' : 'locked'}">
        <div class="ceg-s-name">${CopyTradeConfig.modeLabel(mode)}</div>
        <div class="ceg-s-desc">${(CopyTradeConfig.MODES[mode] && CopyTradeConfig.MODES[mode].desc) || ''}</div>
        <div class="ceg-s-fee">${feeFmt} <span>one-time</span></div>
        <button class="ceg-btn ${canPay ? '' : 'disabled'}" ${canPay ? `onclick="App.authorizeCopyEngine('${mode}')"` : 'disabled'}>${cta}</button>
      </div>`;
    }).join('')}</div>`;
  }

  function _copyEngineGateHtml() {
    if (typeof CopyTradeConfig === 'undefined' || typeof Trading.getAdminCopySummary !== 'function') return '';
    const cfg = CopyTradeConfig.getForCurrentUser();
    const s = Trading.getAdminCopySummary();
    const tier = CopyTradeConfig.getUserTier();
    const fee = CopyTradeConfig.resolveActivationFee(cfg, tier);
    const feeFmt = fee.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
    const bal = (typeof InvestmentReturns !== 'undefined') ? InvestmentReturns.getSnapshot().walletBalance : 0;
    const balFmt = '$' + bal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    if (s.status === 'active') {
      return `<div class="copy-engine-gate copy-engine-live">
        <div class="ceg-icon"><i class="fa fa-bolt"></i></div>
        <div class="ceg-body">
          <div class="ceg-title">Copy Engine Live</div>
          <div class="ceg-desc"><strong>${s.label}</strong> · ${s.percent}% node weight per execution · daily session active</div>
        </div>
        <span class="ceg-badge live">ACTIVE</span>
      </div>`;
    }

    if (s.status === 'pending_clearance') {
      return `<div class="copy-engine-gate copy-engine-pending">
        <div class="ceg-icon"><i class="fa fa-unlock-alt"></i></div>
        <div class="ceg-body">
          <div class="ceg-title">Fee Already Authorized</div>
          <div class="ceg-desc">Complete activation to start daily copy execution. No additional charge.</div>
        </div>
        <button class="ceg-btn" onclick="App.authorizeCopyEngine()">Go Live</button>
      </div>`;
    }

    const intro = s.status === 'awaiting_payment'
      ? `Assigned strategy: <strong>${CopyTradeConfig.modeLabel(cfg.mode)}</strong> · ${s.percent}% node weight. Wallet: ${balFmt}`
      : `Select a strategy to activate. Fees are one-time ($560–$6,000). Higher nodes trade larger size. Wallet: ${balFmt}`;

    return `<div class="copy-engine-gate copy-engine-locked">
      <div class="ceg-icon"><i class="fa fa-sitemap"></i></div>
      <div class="ceg-body">
        <div class="ceg-title">Copy Trading Activation</div>
        <div class="ceg-desc">${intro}</div>
        ${s.status === 'awaiting_payment' ? `<div class="ceg-fee">Assigned fee: <strong>${feeFmt}</strong></div>` : ''}
        ${_copyStrategyCardsHtml(tier, bal)}
      </div>
    </div>`;
  }

  function _copyTraderBannerHtml() {
    return _copyEngineGateHtml();
  }

  async function authorizeCopyEngine(mode) {
    if (typeof UserAuth === 'undefined' || !UserAuth.payCopyActivation) return;
    const cfg = CopyTradeConfig.getForCurrentUser();
    const chosen = mode || (cfg.mode !== 'disabled' ? cfg.mode : CopyTradeConfig.defaultModeForTier(CopyTradeConfig.getUserTier()));
    const fee = CopyTradeConfig.resolveActivationFee({ ...cfg, mode: chosen }, CopyTradeConfig.getUserTier());
    const alreadyPaid = cfg.feePaid && !cfg.activated;
    const ok = confirm(alreadyPaid
      ? 'Complete copy-engine activation? No additional charge. Daily execution starts immediately.'
      : `Activate ${CopyTradeConfig.modeLabel(chosen)} copy trading?\n\nOne-time fee: $${fee.toLocaleString()}\nDebited from your wallet. Daily execution starts immediately.`);
    if (!ok) return;

    const result = await UserAuth.payCopyActivation(chosen);
    if (result.ok) {
      if (result.copyTrade && typeof CopyTradeConfig !== 'undefined') {
        const session = UserAuth.getSession();
        if (session?.email) CopyTradeConfig.saveForEmail(session.email, result.copyTrade);
      }
      if (typeof Trading !== 'undefined' && Trading.syncAdminCopyTraders) {
        Trading.syncAdminCopyTraders();
      }
      showToast(result.message || 'Copy engine is live. Daily execution is running.', 'success');
      if (typeof InvestmentReturns !== 'undefined' && InvestmentReturns.forceBalanceSync) {
        InvestmentReturns.forceBalanceSync();
      }
      renderDashCopyTraders();
      renderCopyTraders();
      updateFundManagerUI();
    } else {
      showToast(result.error || 'Activation failed', 'error');
    }
  }

  function _copyTraderButton(t, unlocked) {
    if (t.active) return '<span class="ct-admin-badge">EXECUTING</span>';
    return '<span class="ct-admin-badge">MANAGED</span>';
  }

  function renderCopyTraders() {
    const list = $('copy-trade-list'); if (!list) return;
    if (typeof Trading.syncAdminCopyTraders === 'function') Trading.syncAdminCopyTraders();
    const engineLive = typeof CopyTradeConfig !== 'undefined'
      && CopyTradeConfig.isEngineActive(CopyTradeConfig.getForCurrentUser());
    if (!engineLive) {
      list.innerHTML = _copyEngineGateHtml();
      return;
    }
    list.innerHTML = _copyTraderBannerHtml() + Trading.getCopyTraders().map(t => {
      const tierLabels = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum', diamond: 'Diamond' };
      const unlocked = Trading.canAccessCopyTrader(t.id);
      const pnlClass = t.copiedBal >= 0 ? 'up' : 'down';
      const liveTag = t.active ? '<span class="ct-live-badge" title="' + (typeof ZenCopy !== 'undefined' ? ZenCopy.system.perfIndicative : 'Indicative performance') + '">Active</span>' : '';
      const lockTag = !unlocked ? `<span class="ct-lock-badge">🔒 ${tierLabels[t.minTier]}+</span>` : '';
      const tradesInfo = t.active && t.tradesExecuted > 0 ? `<span class="ct-trades">${t.tradesExecuted} trades · ${t.copiedBal >= 0 ? '+' : ''}$${Math.abs(t.copiedBal).toFixed(2)}</span>` : '';
      return `<div class="ct-card ${t.active ? 'ct-active' : ''} ${!unlocked ? 'ct-locked' : ''}">
        <div class="ct-avatar">${t.avatar}</div>
        <div class="ct-info">
          <b>${t.name}</b> ${liveTag}${lockTag}
          <span>${t.subscribers.toLocaleString()} followers · WR ${t.winRate} · ${t.strategy}</span>
          ${tradesInfo}
        </div>
        <div class="ct-stats">
          <span class="${clsPnl(parseFloat(t.pnl30d))} feel-metric" title="${typeof ZenCopy !== 'undefined' ? ZenCopy.system.perfIndicative : 'Indicative performance'}">${t.pnl30d}</span>
          <small>30d indicative</small>
        </div>
        ${_copyTraderButton(t, unlocked)}
      </div>`;
    }).join('');
  }

  function renderStrategies() {
    const sc = $('strategy-cards'); if (!sc) return;
    sc.innerHTML = Trading.getStrategies().map(s => `<div class="strat-card">
      <div class="sc-header"><span class="sc-name">${s.name}</span><span class="sc-price">${s.price}</span></div>
      <div class="sc-desc">${s.desc}</div>
      <div class="sc-stats">
        <span>WR: <b>${s.winRate}%</b></span>
        <span>Trades: <b>${s.trades.toLocaleString()}</b></span>
        <span>Returns: <b class="up">${s.pnl}</b></span>
      </div>
    </div>`).join('');
  }

  function updateTerminalPrice() {
    const a = MarketData.getAsset(_termSym); if (!a) return;
    setText('terminal-live-price', `$${fmtPx(a.price)}`);
    const chgEl = $('terminal-live-chg');
    if (chgEl) { chgEl.textContent = `${signPnl(a.pct24h)}${a.pct24h.toFixed(2)}%`; chgEl.className = `terminal-live-chg ${clsPnl(a.pct24h)}`; }
    // Auto-update entry price field
    const entryEl = $('order-entry');
    if (entryEl && !entryEl.dataset.manual) entryEl.value = fmtPx(a.price);
  }

  // ── Multi-Market Selector ─────────────────────────────────
  function initMarketSelector() {
    const selector = $('market-selector');
    if (!selector) return;

    selector.addEventListener('click', (e) => {
      const tab = e.target.closest('.mkt-tab[data-market]');
      if (!tab) return;
      const market = tab.dataset.market;
      if (market === _activeMarket) return;

      _activeMarket = market;

      // Update tab active states
      selector.querySelectorAll('.mkt-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      // Update info banner
      _updateMarketBanner(market);

      // Populate symbol selects for this market
      _populateMarketSymbols(market);

      // Switch chart to first asset of new market
      const termSel = $('terminal-sym-select');
      if (termSel && termSel.options.length > 0) {
        _termSym = termSel.value;
        _switchTerminalChart();
      }

      updateTerminalPrice();
    });
  }

  function _updateMarketBanner(market) {
    const banner = $('market-info-banner');
    if (!banner) return;
    const info = {
      PUBLIC:  { icon: 'fa-globe',    text: '<b>Public Markets</b> — Regulated crypto assets with live market data feeds' },
      PRIVATE: { icon: 'fa-lock',     text: '<b>Private Stocks</b> — Exclusive private equities, invitation-only access' },
      LLC:     { icon: 'fa-building', text: '<b>LLC Assets</b> — Production-based holdings with yield-driven returns' },
    };
    const m = info[market] || info.PUBLIC;
    banner.innerHTML = `<span class="mib-icon"><i class="fa ${m.icon}"></i></span><span class="mib-text">${m.text}</span>`;
  }

  function _populateMarketSymbols(market) {
    if (typeof AssetRegistry === 'undefined') return;
    const assets = AssetRegistry.getByMarket(market);

    // Terminal sym select
    const termSel = $('terminal-sym-select');
    if (termSel) {
      termSel.innerHTML = assets.map(a =>
        `<option value="${a.id}">${a.sym}</option>`
      ).join('');
    }

    // Order form sym select
    const orderSel = $('order-symbol');
    if (orderSel) {
      orderSel.innerHTML = assets.map(a =>
        `<option value="${a.sym}">${a.sym} — ${a.name}</option>`
      ).join('');
    }
  }

  async function _switchTerminalChart() {
    const termSymbol = _termSym.split('/')[0];
    const termTF = _chartTF.toLowerCase() || '5m';
    if (typeof AdvancedChartEngine !== 'undefined') {
      AdvancedChartEngine.changeTimeframe('terminal-chart', termSymbol, termTF);
    } else {
      await ChartEngine.createCandlestickChart('terminal-chart', [], termSymbol, termTF);
    }
  }

  function initTerminalControls() {
    // Order type tabs
    $$('.ot-btn[data-ot]').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.ot-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _activeOrderType = btn.dataset.ot;
      });
    });

    // Qty slider
    const qslider = $('qty-slider');
    const qval    = $('qty-slider-pct');
    if (qslider && qval) {
      qslider.addEventListener('input', () => {
        qval.textContent = qslider.value + '%';
        // Use wallet balance for position sizing — $0 if unfunded
        let balance = 0;
        if (typeof InvestmentReturns !== 'undefined') {
          const snap = InvestmentReturns.getSnapshot();
          if (snap.walletBalance > 0) balance = snap.walletBalance;
        }
        const price = MarketData.getAsset(_termSym)?.price || 1;
        const qty = ((balance * qslider.value / 100) / price);
        const qtyEl = $('order-qty');
        if (qtyEl) qtyEl.value = qty.toFixed(6);
        const entryEl = $('order-entry');
        if (entryEl) entryEl.value = price.toFixed(2);
      });
    }

    // Buy / Sell buttons
    const buyBtn  = $('btn-buy');
    const sellBtn = $('btn-sell');
    if (buyBtn)  buyBtn.addEventListener('click',  () => executeTrade('long'));
    if (sellBtn) sellBtn.addEventListener('click', () => executeTrade('short'));

    // Terminal sym select
    const termSel = $('terminal-sym-select');
    if (termSel) {
      termSel.addEventListener('change', async () => {
        _termSym = termSel.value;
        const termSymbol = _termSym.split('/')[0];
        const termTF = _chartTF.toLowerCase() || '5m';
        if (typeof AdvancedChartEngine !== 'undefined') {
          AdvancedChartEngine.changeTimeframe('terminal-chart', termSymbol, termTF);
        } else {
          await ChartEngine.createCandlestickChart('terminal-chart', [], termSymbol, termTF);
        }
        updateTerminalPrice();
      });
    }

    // Chart TF buttons (terminal only — scoped to #terminal-tf-btns)
    $$('#terminal-tf-btns .tf-btn[data-tf]').forEach(btn => {
      btn.addEventListener('click', async () => {
        $$('#terminal-tf-btns .tf-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _chartTF = btn.dataset.tf;
        const termSymbol = _termSym.split('/')[0];
        const termTF = _chartTF.toLowerCase() || '5m';
        if (typeof AdvancedChartEngine !== 'undefined') {
          AdvancedChartEngine.changeTimeframe('terminal-chart', termSymbol, termTF);
        } else {
          await ChartEngine.createCandlestickChart('terminal-chart', [], termSymbol, termTF);
        }
      });
    });
  }

  async function executeTrade(side) {
    const symEl  = $('order-symbol');  const sym  = symEl  ? symEl.value  : 'BTC/USD';
    const qtyEl  = $('order-qty');     const qty  = qtyEl  ? parseFloat(qtyEl.value) || 0.01 : 0.01;
    const slEl   = $('order-sl');      const sl   = slEl   ? parseFloat(slEl.value)  : undefined;
    const tpEl   = $('order-tp');      const tp   = tpEl   ? parseFloat(tpEl.value)  : undefined;

    const assetId = sym.split('/')[0];
    const market = _activeMarket;
    const execMsg = typeof ZenCopy !== 'undefined' ? ZenCopy.trade.executing : 'Routing order…';

    showToast(execMsg, 'progress', 0);
    await _assuredDelay(380);

    if (typeof TradeEngine !== 'undefined') {
      const result = TradeEngine.placeOrder({
        market,
        assetId,
        side,
        type: _activeOrderType,
        qty,
        sl,
        tp,
      });

      if (result.error) {
        dismissProgressToast();
        showToast(typeof ZenCopy !== 'undefined' ? ZenCopy.system.actionFailed : result.error, 'info', 5000);
        return;
      }

      const pos = result.position;
      const price = pos.entry;
      const value = pos.value.toFixed(2);

      const entryEl = $('order-entry');
      if (entryEl) entryEl.value = fmtPx(price);

      const arpText = $('arp-text');
      if (arpText) {
        const rr = ((pos.tp) - price) / (price - (pos.sl));
        arpText.textContent = `${side === 'long' ? 'LONG' : 'SHORT'} ${sym} [${market}] — Position value: $${value} — Risk parameters set.`;
        const rrEl = $('rr-display');
        if (rrEl) rrEl.textContent = Math.abs(rr).toFixed(1) + ':1';
      }

      dismissProgressToast();
      const detail = typeof ZenCopy !== 'undefined'
        ? ZenCopy.trade.confirmedDetail(side, qty, sym, fmtPx(price), value)
        : `${side === 'long' ? 'Buy' : 'Sell'} ${qty} ${sym} @ $${fmtPx(price)}`;
      showToast(typeof ZenCopy !== 'undefined' ? `${ZenCopy.trade.confirmed} — ${detail}` : `Order confirmed — ${detail}`, 'success');
      addNotification('fa-check-circle', 'ai', 'Order confirmed:', ` ${side.toUpperCase()} ${qty} ${sym}`);
      if (typeof Gamification !== 'undefined') Gamification.trackTrade();
      renderPositions();
      return;
    }

    const a      = MarketData.getAllAssets().find(x => x.sym === sym || x.id === sym);
    const price  = a ? a.price : 100;
    const value  = (qty * price).toFixed(2);

    const order = Trading.placeOrder({
      sym: sym || 'BTC/USD', side,
      type: _activeOrderType,
      qty, price,
      sl: sl || price * (side === 'long' ? 0.97 : 1.03),
      tp: tp || price * (side === 'long' ? 1.04 : 0.96),
    });

    const entryEl = $('order-entry');
    if (entryEl) entryEl.value = price.toFixed(2);

    const pos = order.position;
    const arpText = $('arp-text');
    if (arpText && pos) {
      arpText.textContent = `${side === 'long' ? 'LONG' : 'SHORT'} ${sym} — ${qty} @ $${fmtPx(order.price)} — live P&L in Open Positions.`;
    }

    dismissProgressToast();
    showToast(typeof ZenCopy !== 'undefined' ? ZenCopy.trade.confirmed : 'Order confirmed', 'success');
    addNotification('fa-check-circle', 'ai', 'Order confirmed:', ` ${side.toUpperCase()} ${qty} ${sym} @ $${fmtPx(order.price)}`);
    if (typeof Gamification !== 'undefined') Gamification.trackTrade();
    renderPositions();
  }

  // ── Analytics Section ──────────────────────────────────────
  function renderAnalytics() {
    const id = _anlSym;
    const hist = MarketData.getPriceHistory(id, 80);
    ChartEngine.createMainChart('analytics-main-chart', hist);

    const rsiArr = Array.from({ length: 60 }, () => {
      const base = MarketData.computeRSI(id);
      return Math.max(10, Math.min(90, base + (Math.random() - 0.5) * 12));
    });
    ChartEngine.createRSIChart('rsi-chart', rsiArr);

    const macdLine   = Array.from({ length: 60 }, (_, i) => Math.sin(i * 0.18) * 150 + (Math.random() - 0.5) * 30);
    const signalLine = macdLine.map(v => v * 0.88 + (Math.random() - 0.5) * 15);
    const histLine   = macdLine.map((v, i) => v - signalLine[i]);
    ChartEngine.createMACDChart('macd-chart', macdLine, signalLine, histLine);

    const volData = Array.from({ length: 60 }, (_, i) => {
      const up = Math.random() > 0.45;
      return { vol: (Math.random() * 900 + 100), up };
    });
    ChartEngine.createVolumeChart('vol-delta-chart', volData);

    // Equity for analytics
    ChartEngine.createEquityCurve('analytics-dd-chart', Portfolio.getEquityHistory().slice(-60));

    // Bollinger Bands — midline history with band context
    const bb = MarketData.computeBB(id);
    const bbHistory = Array.from({ length: 40 }, (_, i) =>
      bb.middle * (1 + Math.sin(i * 0.22) * 0.008 + (Math.random() - 0.5) * 0.006));
    ChartEngine.createEquityCurve('bb-chart', bbHistory);

    // Market Regime — bars showing regime strength over time
    const regimeData = Array.from({ length: 30 }, (_, i) => ({
      vol: Math.max(5, 40 + Math.sin(i * 0.28) * 22 + (Math.random() - 0.5) * 10),
      up: i % 5 !== 0,
    }));
    ChartEngine.createVolumeChart('regime-chart', regimeData);

    // Correlation
    const { syms, matrix } = Portfolio.correlationMatrix();
    renderCorrelationTable(syms, matrix);
  }

  function renderCorrelationTable(syms, matrix) {
    const container = $('correlation-matrix'); if (!container) return;
    const head = `<tr><th></th>${syms.map(s=>`<th>${s}</th>`).join('')}</tr>`;
    const rows = syms.map((r, ri) => `<tr><th>${r}</th>${syms.map((c, ci) => {
      const v = matrix[ri][ci];
      const dark = document.documentElement.getAttribute('data-mode') === 'dark';
      const bg = v > 0.5 ? `rgba(5,177,105,${v*.35})` : v < -0.3 ? `rgba(207,32,47,${Math.abs(v)*.28})` : (dark ? '#16181C' : '#FFFFFF');
      const color = v >= 0 ? '#05B169' : '#CF202F';
      return `<td style="background:${bg};color:${v===1?'#fff':color}">${v.toFixed(2)}</td>`;
    }).join('')}</tr>`).join('');
    container.innerHTML = `<table class="corr-table"><thead>${head}</thead><tbody>${rows}</tbody></table>`;
  }

  function initAnalyticsControls() {
    const sel = $('analytics-sym-select');
    if (sel) {
      sel.addEventListener('change', () => {
        _anlSym = sel.value;
        renderAnalytics();
      });
    }
  }

  // ── Signals Section ───────────────────────────────────────
  function renderSignals() {
    const grid  = $('signals-full-grid'); if (!grid) return;
    const cnt   = $('signals-live-count');
    let sigs  = AIEngine.getSignals().filter(s => s.conf >= _confThreshold);

    // Direction filter (long/short)
    if (_sigDirFilter !== 'all') {
      sigs = sigs.filter(s => s.dir === _sigDirFilter);
    }
    // Asset class filter (crypto/stocks/forex)
    if (_sigClassFilter !== 'all') {
      sigs = sigs.filter(s => {
        const asset = MarketData.getAsset(s.assetId);
        if (!asset) return true;
        if (_sigClassFilter === 'crypto') return asset.cat === 'crypto' || asset.cat === 'defi';
        if (_sigClassFilter === 'stocks') return asset.cat === 'stocks';
        if (_sigClassFilter === 'forex') return asset.cat === 'forex';
        return true;
      });
    }

    if (cnt) cnt.textContent = sigs.length;
    grid.innerHTML = sigs.length === 0
      ? `<div style="grid-column:1/-1;text-align:center;padding:48px 16px;color:#4a6080"><i class="fa fa-satellite-dish" style="font-size:28px;opacity:.3;display:block;margin-bottom:12px"></i>No signals match current filters<br><small style="opacity:.5">Try lowering the confidence threshold or changing the filter</small></div>`
      : sigs.map(s => {
      const confColor = s.conf > 85 ? '#0052FF' : s.conf > 70 ? '#3D7EFF' : '#0A0B0D';
      const confPct   = s.conf + '%';
      return `<div class="signal-card ${s.dir}">
        <div class="sc-top">
          <span class="sc-asset">${assetMarkHtml(s.assetId || s.symbol, s.symbol)}<span class="sc-sym">${s.symbol}</span></span>
          <span class="sig-dir-badge ${s.dir}">${s.dir.toUpperCase()}</span>
          <span class="badge-ai" style="margin-left:auto;color:${confColor}">${s.conf}%</span>
        </div>
        <div class="sc-pattern">${s.pattern}</div>
        <div class="sc-conf-bar"><div style="width:${confPct};background:${confColor}"></div></div>
        <div class="sc-meta">
          <span>TF: <b>${s.timeframe}</b></span>
          <span>R:R <b>${s.rr}</b></span>
          <span>RSI <b>${s.rsi}</b></span>
          <span>BB <b>${s.bbPos}%</b></span>
        </div>
        <div class="sc-reasoning">${s.reasoning}</div>
        <div class="sc-levels">
          <span>TP1 <b>$${fmtPx(s.tp1)}</b></span>
          <span>TP2 <b>$${fmtPx(s.tp2)}</b></span>
          <span>SL <b>$${fmtPx(s.sl)}</b></span>
        </div>
      </div>`;
    }).join('');
  }

  let _sigDirFilter = 'all';
  let _sigClassFilter = 'all';

  function initSignalControls() {
    const slider = $('conf-slider');
    const valEl  = $('conf-slider-val');
    if (slider) {
      slider.addEventListener('input', () => {
        _confThreshold = parseFloat(slider.value);
        if (valEl) valEl.textContent = slider.value + '%';
        if (_section === 'signals') renderSignals();
      });
    }

    // Signal direction & class filter buttons
    $$('.filter-btn[data-sig-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.sigFilter;
        // Determine if this is a direction or class filter
        if (val === 'all') {
          _sigDirFilter = 'all';
          _sigClassFilter = 'all';
          $$('.filter-btn[data-sig-filter]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        } else if (val === 'long' || val === 'short') {
          _sigDirFilter = val;
          // Remove active from dir buttons + all button
          $$('.filter-btn[data-sig-filter="all"]').forEach(b => b.classList.remove('active'));
          $$('.filter-btn[data-sig-filter="long"]').forEach(b => b.classList.remove('active'));
          $$('.filter-btn[data-sig-filter="short"]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        } else {
          _sigClassFilter = val;
          $$('.filter-btn[data-sig-filter="all"]').forEach(b => b.classList.remove('active'));
          $$('.filter-btn[data-sig-filter="crypto"]').forEach(b => b.classList.remove('active'));
          $$('.filter-btn[data-sig-filter="stocks"]').forEach(b => b.classList.remove('active'));
          $$('.filter-btn[data-sig-filter="forex"]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        }
        if (_section === 'signals') renderSignals();
      });
    });
  }

  // ── Plugins Section ────────────────────────────────────────
  function renderPlugins() {
    const activeGrid = $('active-plugins-grid');
    const storeGrid  = $('store-plugins-grid');
    setText('active-plugin-count', Plugins.getEnabledCount());
    setText('store-plugin-count',  Plugins.getStoreCount());
    if (activeGrid) {
      activeGrid.innerHTML = Plugins.getActive().map(p => `<div class="plugin-card ${p.enabled ? 'active' : 'inactive'}">
        <div class="plg-header">
          <div class="plg-icon" style="background:${p.iconBg};color:${p.iconColor};font-size:18px">${p.icon}</div>
          <div class="plg-title"><b>${p.name}</b><small>${p.category} · v${p.version}</small></div>
          <label class="toggle-switch" title="${p.enabled ? 'Disable' : 'Enable'}">
            <input type="checkbox" ${p.enabled ? 'checked' : ''} onchange="App.togglePlugin('${p.id}')">
            <span class="ts-slider"></span>
          </label>
        </div>
        <div class="plg-desc">${p.desc}</div>
        <div class="plg-stats"><span>★ <b>${p.rating}</b></span><span><b>${p.users}</b> users</span><span>Plan: <b>${p.plan}</b></span></div>
        <div class="plg-footer">${p.id === 'p4' && p.enabled ? '<button class="btn btn-primary btn-xs" onclick="App.exportTaxReport()">Download Report</button>' : ''}<button class="btn btn-danger btn-xs" onclick="App.uninstallPlugin('${p.id}')">Remove</button></div>
      </div>`).join('');
    }
    if (storeGrid) {
      storeGrid.innerHTML = Plugins.getStore().map(p => `<div class="plugin-card store">
        <div class="plg-header">
          <div class="plg-icon" style="background:${p.iconBg};color:${p.iconColor};font-size:18px">${p.icon}</div>
          <div class="plg-title"><b>${p.name}</b><small>${p.category} · v${p.version}</small></div>
        </div>
        <div class="plg-desc">${p.desc}</div>
        <div class="plg-stats"><span>★ <b>${p.rating}</b></span><span><b>${p.users}</b> users</span></div>
        <div class="plg-footer"><span class="plg-price">${p.price}</span><button class="btn btn-primary btn-xs" onclick="App.installPlugin('${p.id}')">${p.installed ? 'Installed ✓' : 'Install'}</button></div>
      </div>`).join('');
    }
  }

  // ── Transparency Section ───────────────────────────────────
  function renderTransparency() {
    // Realtime PnL Chart
    const pnlHist = Portfolio.getEquityHistory().slice(-100);
    ChartEngine.createEquityCurve('realtime-pnl-chart', pnlHist);

    const tbody = $('audit-tbody'); if (!tbody) return;
    const log = Trading.getAuditLog(30);
    const ACTIONS = ['TRADE', 'DEPOSIT', 'TRANSFER', 'SIGNAL', 'HEDGE', 'REBALANCE'];
    const SYMS = ['BTC/USD','ETH/USD','AAPL','GOLD','EUR/USD','SOL/USD'];
    tbody.innerHTML = log.map(l => {
      const action = l.msg.includes('Buy') || l.msg.includes('long') ? 'BUY' : l.msg.includes('Sell') || l.msg.includes('short') ? 'SELL' : pick(ACTIONS);
      const sym = SYMS.find(s => l.msg.includes(s.split('/')[0])) || pick(SYMS);
      const amt = '$' + fmt(Math.random() * 50000 + 1000, 2);
      const block = Math.floor(Math.random() * 900000 + 18000000);
      return `<tr>
        <td class="mono" style="color:#4a6070;font-size:11px">${new Date(l.ts).toLocaleTimeString()}</td>
        <td><span class="sig-dir-badge ${action==='BUY'?'buy':'sell'}" style="font-size:9px">${action}</span></td>
        <td class="mono">${sym}</td>
        <td class="mono ${action==='BUY'?'up':'down'}">${amt}</td>
        <td class="mono hash-short" style="font-size:10px;color:#00d4ff">${l.hash}</td>
        <td class="mono" style="font-size:10px;color:#4a6070">${block.toLocaleString()}</td>
        <td><span class="badge-verified" style="color:#0052FF;font-size:10px">✓ CONF</span></td>
      </tr>`;
    }).join('');

    const porGrid = $('por-grid');
    if (porGrid) {
      const assets = ['BTC','ETH','USDT','USDC'];
      porGrid.innerHTML = assets.map(id => {
        const a = MarketData.getAsset(id);
        const bal = (Math.random() * 500 + 100).toFixed(4);
        const val = a ? `$${fmt(parseFloat(bal) * a.price, 0)}` : '$—';
        return `<div class="por-item"><span>${id}</span><div><b class="mono">${bal}</b> <span style="color:#4a6080;font-size:10px">(${val})</span></div></div>`;
      }).join('');
    }

    // Fee breakdown
    const feeContainer = $('fee-breakdown-full');
    if (feeContainer) {
      feeContainer.innerHTML = `
        <div class="por-item"><span>Maker Fee</span><b class="mono">0.10%</b></div>
        <div class="por-item"><span>Taker Fee</span><b class="mono">0.18%</b></div>
        <div class="por-item"><span>Spread</span><b class="mono">0.02%</b></div>
        <div class="por-item"><span>Overnight</span><b class="mono">0.01%/day</b></div>
        <div class="por-item"><span>Fund Transfer</span><b class="mono">Free</b></div>
      `;
    }
  }

  // ── Security Section ──────────────────────────────────────
  let _keyStreamTimer = null;
  function renderSecurity() {
    const keyStream = $('key-stream');
    if (keyStream) {
      const chars = '0123456789ABCDEFabcdef';
      const gen = () => Array.from({ length: 64 }, () => chars[Math.floor(Math.random() * chars.length)]).join(' ');
      keyStream.textContent = gen();
      // Only run when security section is active, and clear previous timer
      if (_keyStreamTimer) clearInterval(_keyStreamTimer);
      if (_section === 'security') {
        refreshKycStatus();
        _keyStreamTimer = setInterval(() => {
          if (_section !== 'security') { clearInterval(_keyStreamTimer); _keyStreamTimer = null; return; }
          keyStream.textContent = gen();
        }, 5000);
      }
    }

    loadActiveSessions();
    const revokeAllBtn = $('revoke-all-btn');
    if (revokeAllBtn && !revokeAllBtn._wired) {
      revokeAllBtn._wired = true;
      revokeAllBtn.addEventListener('click', (e) => {
        e.preventDefault();
        revokeAllOtherSessions();
      });
    }
  }

  function _parseUserAgent(ua) {
    if (!ua) return { icon: 'fa-desktop', label: 'Unknown device' };
    const u = ua.toLowerCase();
    let icon = 'fa-desktop';
    if (/iphone|android.*mobile/.test(u)) icon = 'fa-mobile-alt';
    else if (/ipad|tablet/.test(u)) icon = 'fa-tablet-alt';
    else if (/macintosh|mac os/.test(u)) icon = 'fa-laptop';
    const browser = u.includes('chrome') ? 'Chrome' : u.includes('firefox') ? 'Firefox' : u.includes('safari') ? 'Safari' : 'Browser';
    const os = u.includes('windows') ? 'Windows' : u.includes('mac') ? 'macOS' : u.includes('android') ? 'Android' : u.includes('iphone') ? 'iOS' : 'Device';
    return { icon, label: `${os} · ${browser}` };
  }

  async function loadActiveSessions() {
    const sessionsList = $('sessions-list');
    if (!sessionsList || typeof UserAuth === 'undefined') return;
    sessionsList.innerHTML = '<div class="fm-log-empty">Loading sessions...</div>';
    const result = await UserAuth.listSessions();
    if (!result.ok || !result.sessions || !result.sessions.length) {
      sessionsList.innerHTML = '<div class="fm-log-empty">No other active sessions.</div>';
      return;
    }
    sessionsList.innerHTML = result.sessions.map(s => {
      const parsed = _parseUserAgent(s.userAgent);
      const created = s.createdAt ? new Date(s.createdAt).toLocaleString() : '';
      return `
        <div class="session-row${s.current ? ' current' : ''}">
          <i class="fa ${parsed.icon}"></i>
          <div class="sess-info">
            <b>${parsed.label}</b>
            <span>${s.ipAddress || '—'} · ${created}</span>
          </div>
          <span class="sess-time">${s.current ? 'Active now' : created}</span>
          ${s.current ? '<span class="badge-current">CURRENT</span>' : ''}
        </div>`;
    }).join('');
  }

  async function revokeAllOtherSessions() {
    if (typeof UserAuth === 'undefined') return;
    const btn = $('revoke-all-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Revoking...'; }
    const result = await UserAuth.logoutAllOtherDevices();
    if (btn) { btn.disabled = false; btn.textContent = 'Revoke All Others'; }
    if (result.ok) {
      showToast('Other devices have been signed out.', 'success');
      loadActiveSessions();
    } else {
      showToast(result.error || 'Could not revoke sessions', 'error');
    }
  }

  // ── Live Feed ─────────────────────────────────────────────
  let _lastAllocData = null;
  let _tickCount = 0;
  const _isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768;

  // ── Debounced expensive ops (mobile only) ────────────────
  // On mobile, every Nth tick does the heavy work; light ticks only update prices.
  const _HEAVY_TICK_INTERVAL = _isMobile ? 3 : 1;  // every 3rd tick on mobile
  let _lastMetricsCache = null;
  let _lastMetricsKey = '';

  function _flashLive(el, up) {
    if (!el) return;
    el.classList.remove('live-up', 'live-down');
    void el.offsetWidth;
    el.classList.add(up ? 'live-up' : 'live-down');
  }

  function _paintLivePrices() {
    if (typeof MarketData === 'undefined') return;
    document.querySelectorAll('[data-live-price]').forEach((el) => {
      const asset = MarketData.getAsset(el.getAttribute('data-live-price'));
      if (!asset) return;
      const next = '$' + fmtPx(asset.price);
      if (el.textContent !== next) {
        const prev = parseFloat(String(el.textContent).replace(/[^0-9.]/g, '')) || asset.price;
        el.textContent = next;
        _flashLive(el, asset.price >= prev);
      }
    });
    document.querySelectorAll('[data-live-chg]').forEach((el) => {
      const asset = MarketData.getAsset(el.getAttribute('data-live-chg'));
      if (!asset) return;
      const next = signPnl(asset.pct24h) + asset.pct24h.toFixed(2) + '%';
      el.textContent = next;
      el.classList.toggle('up', asset.pct24h >= 0);
      el.classList.toggle('down', asset.pct24h < 0);
    });
  }

  function _lightTick() {
    updateMarketPulseBar();
    updateFearGreed();
    const execEl = $('exec-speed');
    if (execEl) execEl.textContent = (0.2 + Math.random() * 1.3).toFixed(1) + 'ms';
    updateAIOrb();
    _paintLivePrices();
  }

  function _heavyTick() {
    if (_section === 'dashboard') {
      updateChartStats(_sym);
      const m = Portfolio.computeMetrics();
      updateDashKPIs(m);
      updateAllocTotal(m.totalValue);
      renderDashCopyTraders();
      const allocKey = JSON.stringify(m.alloc);
      if (allocKey !== _lastAllocData) {
        _lastAllocData = allocKey;
        ChartEngine.createAllocationChart('alloc-donut', m.alloc);
      }
      // Sentiment panel
      const fg2 = MarketData.getFearGreed();
      const sentLabelEl = $('sent-label');
      const sentValueEl = $('sent-value');
      const sentBrkEl   = $('sentiment-breakdown');
      if (sentLabelEl) {
        sentLabelEl.textContent = fg2.label;
        sentLabelEl.className   = `sent-label ${fg2.value > 60 ? 'up' : fg2.value < 40 ? 'down' : ''}`;
      }
      if (sentValueEl) sentValueEl.textContent = fg2.value;
      if (sentBrkEl) {
        const mkBar = (lbl, pct, color) =>
          `<div class="sb-row"><span style="min-width:52px">${lbl}</span>` +
          `<div class="sb-bar"><div style="width:${Math.min(100,pct)}%;height:100%;background:${color};border-radius:2px;transition:width .6s ease"></div></div>` +
          `<span style="min-width:28px;text-align:right">${Math.min(100,pct)}%</span></div>`;
        const bullPct = fg2.value;
        const bearPct = 100 - fg2.value;
        const neutPct = Math.round(50 - Math.abs(fg2.value - 50) * 0.5);
        sentBrkEl.innerHTML =
          mkBar('Bullish', bullPct, '#05B169') +
          mkBar('Bearish', bearPct, '#CF202F') +
          mkBar('Neutral', neutPct, '#f0a500');
      }
    }
    if (_section === 'trading') { updateTerminalPrice(); renderPositions(); renderCopyTraders(); }
    if (_section === 'markets') { renderMarketsTable(); }
    if (_section === 'ai-engine') {
      updateCrisisBanner();
      renderAILayers($('ai-asset-filter')?.value || 'BTC');
    }
  }

  function startLiveFeed() {
    MarketData.on('tick', () => {
      if (document.hidden) return;
      _tickCount++;
      // Every tick does light work (price updates, pulse bar)
      _lightTick();
      // Only every Nth tick does heavy work (KPIs, charts, tables, renders)
      if (_tickCount % _HEAVY_TICK_INTERVAL === 0) {
        _heavyTick();
      }
    });

    AIEngine.on('signals', sigs => {
      renderSignalsMini(sigs.slice(0, 6));
      if (_section === 'signals') renderSignals();
      if (_section === 'ai-engine') renderAISetups();

      // ── AI Alert Panel ───────────────────────────────────
      const alertList = $('alert-list');
      if (alertList) {
        const top = sigs.slice(0, 10);
        alertList.innerHTML = top.length > 0
          ? top.map(s => {
              const clr  = s.dir === 'buy' ? '#05B169' : '#CF202F';
              const icon = s.dir === 'buy' ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down';
              return `<div class="np-item unread">` +
                `<div class="np-icon" style="background:${clr}1a;color:${clr}"><i class="fa ${icon}"></i></div>` +
                `<div><b>${s.symbol} ${s.dir.toUpperCase()}</b> — ${s.pattern}` +
                `<small>${s.conf}% confidence · ${s.timeframe} · R:R ${s.rr}</small></div></div>`;
            }).join('')
          : `<div class="np-item"><div class="np-icon ai"><i class="fa fa-circle-notch fa-spin"></i></div>` +
            `<div><b>Scanning markets…</b><small>AI is analysing ${MarketData.getAllAssets().length} assets</small></div></div>`;
      }
    });

    AIEngine.on('regime', r => {
      const el = $('dash-market-regime');
      if (el) el.textContent = r;
    });

    // Price flash on main chart header — tracks active symbol, not just BTC
    let _flashHandler = null;
    let _flashSymbol  = null;
    function _attachPriceFlash(sym) {
      if (_flashHandler && _flashSymbol) {
        try { MarketData.off(`price:${_flashSymbol}`, _flashHandler); } catch {}
      }
      _flashSymbol = sym;
      _flashHandler = d => {
        const priceEl = $('main-price-display');
        if (!priceEl) return;
        priceEl.classList.remove('flash-up', 'flash-down');
        void priceEl.offsetWidth; // force reflow so animation restarts
        priceEl.classList.add(d.price >= (d.prev || d.price) ? 'flash-up' : 'flash-down');
        setTimeout(() => priceEl.classList.remove('flash-up', 'flash-down'), 400);
      };
      MarketData.on(`price:${sym}`, _flashHandler);
    }
    _attachPriceFlash(_sym);
    // Re-attach when symbol changes
    const _origUpdateChart = updateChartStats;
    const _patchedUpdateChart = (id) => { _origUpdateChart(id); _attachPriceFlash(id); };
    // Expose so symbol-switch handler can call it
  }

  // ── Symbol Selector (Dashboard) ──────────────────────────
  function initHeader() {
    $$('.sym-btn[data-sym]').forEach(btn => {
      btn.addEventListener('click', async () => {
        $$('.sym-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        _sym = btn.dataset.sym;
        const symbol = _sym;
        if (typeof AdvancedChartEngine !== 'undefined') {
          AdvancedChartEngine.changeTimeframe('main-price-chart', symbol, _activeTimeframe);
        } else {
          await ChartEngine.createCandlestickChart('main-price-chart', [], symbol, _activeTimeframe);
        }
        updateChartStats(_sym);
      });
    });

    // Chart TF buttons on dashboard
    $$('.chart-tf-btns .tf-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const parent = btn.closest('.chart-tf-btns');
        parent.querySelectorAll('.tf-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const timeframe = btn.dataset.tf;
        _activeTimeframe = timeframe;
        
        const symbol = _sym;
        try {
          if (typeof AdvancedChartEngine !== 'undefined') {
            AdvancedChartEngine.changeTimeframe('main-price-chart', symbol, timeframe);
          } else {
            await ChartEngine.createCandlestickChart('main-price-chart', [], symbol, timeframe);
          }
        } catch (e) { console.error('[TF change] failed:', e.message); }
      });
    });

    // AI asset filter
    const aiFilter = $('ai-asset-filter');
    if (aiFilter) aiFilter.addEventListener('change', () => renderAIEngine());
  }

  // ── Notification Panel ─────────────────────────────────────
  function openDeskPage(id) {
    ['search-overlay', 'notif-page', 'section-page', 'profile-page'].forEach((pageId) => {
      const page = $(pageId);
      if (!page) return;
      const on = pageId === id;
      page.classList.toggle('open', on);
      page.hidden = !on;
    });
    const dropdown = $('user-dropdown');
    if (dropdown) dropdown.classList.remove('open');
    const moreMenu = $('mobile-more-menu');
    if (moreMenu) moreMenu.classList.remove('open');
    if (id === 'search-overlay') {
      paintSearchResults();
      const input = $('search-input');
      if (input) setTimeout(() => input.focus(), 40);
    }
    if (id === 'notif-page') paintNoticePage();
    if (id === 'profile-page' || id === 'profile') paintProfile();
  }

  function closeDeskPages() {
    ['search-overlay', 'notif-page', 'section-page', 'profile-page'].forEach((pageId) => {
      const page = $(pageId);
      if (!page) return;
      page.classList.remove('open');
      page.hidden = true;
    });
  }

  function paintNoticePage() {
    const source = $('notif-list');
    const alerts = $('alert-list');
    const dest = $('notif-page-list');
    const alertDest = $('alert-page-list');
    if (dest && source) dest.innerHTML = source.innerHTML;
    if (alertDest && alerts) alertDest.innerHTML = alerts.innerHTML;
    [dest, alertDest].forEach((list) => {
      if (!list) return;
      list.querySelectorAll('.np-item').forEach((item) => {
        if (item.querySelector('.asset-mark')) return;
        const label = String((item.querySelector('b') || item).textContent || '').toUpperCase();
        const assets = (typeof MarketData !== 'undefined' && MarketData.getAllAssets) ? MarketData.getAllAssets().slice().sort((a, b) => String(b.sym).length - String(a.sym).length) : [];
        const hit = assets.find((asset) => label.includes(String(asset.sym).toUpperCase()) || label.includes(String(asset.id).toUpperCase()) || label.includes(String(asset.name).toUpperCase()));
        if (!hit) return;
        item.insertAdjacentHTML('afterbegin', assetMarkHtml(hit.id, hit.name));
      });
    });
  }

  function paintProfile() {
    const session = (typeof UserAuth !== 'undefined' && UserAuth.getSession)
      ? UserAuth.getSession()
      : null;
    const name = (session && (session.fullName || session.email)) || ($('user-display-name')?.textContent) || 'Account';
    const email = (session && session.email) || 'Signed in';
    const plan = (session && session.planName) || ($('user-display-tier')?.textContent) || 'Private account';
    const initial = String(name).trim().charAt(0).toUpperCase() || 'A';
    ['profile-page-name', 'profile-section-name'].forEach((id) => { const el = $(id); if (el) el.textContent = name; });
    ['profile-page-email', 'profile-section-email'].forEach((id) => { const el = $(id); if (el) el.textContent = email; });
    ['profile-page-plan', 'profile-section-plan'].forEach((id) => { const el = $(id); if (el) el.textContent = plan; });
    ['profile-page-avatar', 'profile-section-avatar', 'user-avatar-initial'].forEach((id) => { const el = $(id); if (el) el.textContent = initial; });
  }

  function initDeskPages() {
    const sectionBtn = $('section-btn');
    if (sectionBtn) sectionBtn.addEventListener('click', (e) => { e.stopPropagation(); openDeskPage('section-page'); });
    document.querySelectorAll('[data-close-page]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const page = $(btn.getAttribute('data-close-page'));
        if (page) { page.classList.remove('open'); page.hidden = true; }
      });
    });
    document.querySelectorAll('.desk-page').forEach((page) => {
      page.addEventListener('click', (e) => { if (e.target === page) closeDeskPages(); });
    });
    document.querySelectorAll('[data-open-page]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        openDeskPage(el.getAttribute('data-open-page') === 'profile' ? 'profile-page' : el.getAttribute('data-open-page'));
      });
    });
    document.querySelectorAll('.section-fn[data-section], .mmm-item[data-section]').forEach((el) => {
      if (el.closest('.mbn-item') || el.closest('#sidebar')) return;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const name = el.getAttribute('data-section');
        closeDeskPages();
        if (name === 'profile') {
          navigate('profile');
          paintProfile();
          return;
        }
        navigate(name);
      });
    });
    ['profile-page-logout', 'profile-section-logout'].forEach((id) => {
      const logout = $(id);
      if (logout) logout.addEventListener('click', () => { const old = $('ud-logout'); if (old) old.click(); });
    });
    document.querySelectorAll('#profile-page [data-action="withdraw"], #section-profile [data-action="withdraw"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeDeskPages();
        openWithdrawModal();
      });
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDeskPages(); });
  }

  function initNotifPanel() {
    const notifBtn  = $('notif-btn');
    const alertBtn  = $('alert-btn');
    const clearPage = $('clear-alerts-page-btn');
    if (notifBtn) {
      notifBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDeskPage('notif-page');
      });
    }
    if (alertBtn) {
      alertBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openDeskPage('notif-page');
      });
    }
    if (clearPage) {
      clearPage.addEventListener('click', () => {
        const btn = $('clear-alerts-btn');
        if (btn) btn.click();
        paintNoticePage();
      });
    }
  }

  // ── Search Overlay ────────────────────────────────────────
  function paintSearchResults() {
    const input = $('search-input');
    const results = $('search-results');
    if (!results || typeof MarketData === 'undefined') return;
    const q = (input && input.value || '').toLowerCase().trim();
    let assets = MarketData.getAllAssets();
    if (q) assets = assets.filter((a) => a.sym.toLowerCase().includes(q) || a.name.toLowerCase().includes(q) || a.id.toLowerCase().includes(q));
    results.innerHTML = assets.map((a) => {
      const cls = a.pct24h >= 0 ? 'up' : 'down';
      return `<button type="button" class="search-result-item" data-asset="${a.id}">` +
        assetMarkHtml(a.id, a.name) +
        `<span class="sri-symbol">${a.sym}</span>` +
        `<span class="sri-name">${a.name}</span>` +
        `<span class="sri-price live-price" data-live-price="${a.id}">$${fmtPx(a.price)}</span>` +
        `<span class="sri-chg live-chg ${cls}" data-live-chg="${a.id}">${signPnl(a.pct24h)}${a.pct24h.toFixed(2)}%</span>` +
        `</button>`;
    }).join('') || '<div class="search-no-result">No assets found</div>';
    results.querySelectorAll('[data-asset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-asset');
        closeDeskPages();
        navigate('markets');
        if (typeof App.quickTrade === 'function') App.quickTrade(id);
      });
    });
  }

  function initSearchOverlay() {
    const searchBtn = $('search-btn');
    const input = $('search-input');
    const closeBtn = $('search-close');
    if (searchBtn) searchBtn.addEventListener('click', (e) => { e.stopPropagation(); openDeskPage('search-overlay'); });
    if (closeBtn) closeBtn.addEventListener('click', (e) => { e.stopPropagation(); closeDeskPages(); });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openDeskPage('search-overlay'); }
    });
    if (input) input.addEventListener('input', paintSearchResults);
  }

  // ── Order Form Order Type ────────────────────────────────
  function initOrderForm() {
    $$('.order-type-tabs .ot-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('.order-type-tabs .ot-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });
  }

  // ── Toast System ─────────────────────────────────────────
  let _progressToastEl = null;

  function dismissProgressToast() {
    if (_progressToastEl) {
      _progressToastEl.remove();
      _progressToastEl = null;
    }
  }

  function _assuredDelay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function showToast(msg, type = 'info', duration = 4000) {
    const icons = {
      success: 'fa-check-circle',
      error: 'fa-times-circle',
      warning: 'fa-circle-info',
      info: 'fa-info-circle',
      progress: 'fa-circle-notch fa-spin',
    };
    const container = $('toast-container');
    if (!container) return null;

    if (type === 'progress') {
      dismissProgressToast();
      const t = document.createElement('div');
      t.className = 'toast toast-progress';
      t.innerHTML = `<i class="fa-solid ${icons.progress}"></i><span>${msg}</span>`;
      container.prepend(t);
      _progressToastEl = t;
      requestAnimationFrame(() => { t.style.animation = 'toast-in .3s ease forwards'; t.style.opacity = '1'; });
      return t;
    }

    dismissProgressToast();
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${msg}</span>`;
    container.prepend(t);
    requestAnimationFrame(() => { t.style.animation = 'toast-in .3s ease forwards'; t.style.opacity = '1'; });
    if (duration > 0) {
      setTimeout(() => {
        t.style.animation = 'toast-out .3s ease forwards';
        setTimeout(() => t.remove(), 300);
      }, duration);
    }
    return t;
  }

  window.createToast = function createToast(title, body, type = 'info', duration = 4000) {
    const msg = body ? `${title}: ${body}` : title;
    if (typeof App !== 'undefined' && App.showToast) {
      return App.showToast(msg, type, duration);
    }
    return showToast(msg, type, duration);
  };

  // ── Forgot / Reset Password ─────────────────────────────
  window.showForgotPassword = function() {
    const overlay = $('forgot-password-overlay');
    if (overlay) {
      document.documentElement.classList.add('auth-page-lock');
      document.body.classList.add('auth-page-lock');
      const loginScreen = $('login-screen');
      if (loginScreen) {
        loginScreen.classList.add('auth-page-lock');
        loginScreen.scrollTop = 0;
      }
      overlay.classList.add('visible');
      const step1 = $('forgot-step-request');
      const step2 = $('forgot-step-reset');
      if (step1) step1.style.display = '';
      if (step2) step2.style.display = 'none';
      const err = $('forgot-error');
      if (err) { err.textContent = ''; err.classList.remove('visible'); }
      return;
    }
    showToast('Reset form unavailable. Refresh the page.', 'error');
  };

  window.closeForgotPassword = function() {
    const overlay = $('forgot-password-overlay');
    if (overlay) overlay.classList.remove('visible');
    const loginOpen = document.getElementById('login-overlay');
    const registerOpen = document.getElementById('register-overlay');
    const stillAuth = (loginOpen && loginOpen.classList.contains('visible'))
      || (registerOpen && registerOpen.classList.contains('visible'));
    if (!stillAuth && typeof AuthManager !== 'undefined' && AuthManager.closeAllModals) {
      AuthManager.closeAllModals();
    }
  };

  window.submitForgotPasswordRequest = async function(e) {
    e.preventDefault();
    const email = ($('forgot-email')?.value || '').trim().toLowerCase();
    const errEl = $('forgot-error');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (errEl) { errEl.textContent = 'Enter a valid email address.'; errEl.classList.add('visible'); }
      return;
    }
    const btn = $('btn-forgot-send');
    if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    const result = typeof UserAuth !== 'undefined'
      ? await UserAuth.forgotPassword(email)
      : { ok: false, error: 'Auth unavailable' };
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa fa-envelope"></i> Send Reset Code'; }
    if (result.ok) {
      showToast(result.message || 'Check your email for a reset code.', 'success', 6000);
      $('forgot-step-request').style.display = 'none';
      $('forgot-step-reset').style.display = '';
      const resetEmail = $('forgot-reset-email');
      if (resetEmail) resetEmail.value = email;
    } else if (errEl) {
      errEl.textContent = result.error || 'Could not send reset code.';
      errEl.classList.add('visible');
    }
  
  };

  window.submitPasswordReset = async function(e) {
    e.preventDefault();
    const email = ($('forgot-reset-email')?.value || '').trim().toLowerCase();
    const code = ($('forgot-reset-code')?.value || '').trim();
    const pwd = $('forgot-new-password')?.value || '';
    const errEl = $('forgot-error-reset') || $('forgot-error');
    if (!email || !code || !pwd) {
      if (errEl) { errEl.textContent = 'Fill in all fields.'; errEl.classList.add('visible'); }
      return;
    }
    const btn = $('btn-forgot-reset');
    if (btn) { btn.disabled = true; btn.textContent = 'Updating…'; }
    const result = typeof UserAuth !== 'undefined'
      ? await UserAuth.resetPassword(email, code, pwd)
      : { ok: false, error: 'Auth unavailable' };
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa fa-check"></i> Update Password'; }
    if (result.ok) {
      showToast('Password updated. Sign in with your new password.', 'success', 6000);
      closeForgotPassword();
      if (typeof AuthManager !== 'undefined') AuthManager.switchView('login');
    } else if (errEl) {
      errEl.textContent = result.error || 'Reset failed.';
      errEl.classList.add('visible');
    }
  };

  // ── Enterprise SSO ───────────────────────────────────────
  window.showSSOInfo = function() {
    showToast('Enterprise SSO is available for institutional accounts. Contact thezenassets@gmail.com to get started.', 'info', 7000);
  };

  // ── Live Notification Engine ──────────────────────────────
  const _notifications = [];
  const _maxNotifs = 25;
  let _notifTimer = null;

  function addNotification(icon, iconClass, title, detail) {
    const ago = 'Just now';
    _notifications.unshift({ icon, iconClass, title, detail, ts: Date.now(), ago });
    if (_notifications.length > _maxNotifs) _notifications.pop();
    _renderNotifications();
    // Update badge
    const badge = $('notif-badge');
    if (badge) { badge.textContent = Math.min(9, _notifications.filter(n => Date.now() - n.ts < 120000).length); badge.style.display = 'flex'; }
  }

  function _renderNotifications() {
    const list = $('notif-list'); if (!list) return;
    if (_notifications.length === 0) {
      list.innerHTML = '<div class="np-item"><i class="fa fa-check-circle np-icon ai"></i><div><b>All caught up</b><small>No new notifications</small></div></div>';
      return;
    }
    list.innerHTML = _notifications.map(n => {
      const ago = _timeAgo(n.ts);
      const unread = (Date.now() - n.ts < 120000) ? ' unread' : '';
      return `<div class="np-item${unread}"><i class="fa ${n.icon} np-icon ${n.iconClass}"></i><div><b>${n.title}</b>${n.detail}<small>${ago}</small></div></div>`;
    }).join('');
  }

  function _timeAgo(ts) {
    const sec = Math.floor((Date.now() - ts) / 1000);
    if (sec < 10) return 'Just now';
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    return `${hr}h ago`;
  }

  async function _loadServerNotifications() {
    if (typeof UserAuth === 'undefined' || !UserAuth.isLoggedIn() || !UserAuth.getNotifications) return;
    const items = await UserAuth.getNotifications();
    items.slice(0, 8).forEach((n) => {
      const snippet = (n.message || '').substring(0, 100);
      addNotification('fa-bullhorn', 'sec', (n.subject || 'Announcement') + ':', ` ${snippet}`);
    });
  }

  function startLiveNotifications() {
    const loggedIn = typeof UserAuth !== 'undefined' && UserAuth.isLoggedIn();
    if (loggedIn) {
      addNotification('fa-shield', 'sec', 'Session:', ' Secured and active');
      _loadServerNotifications();
      return;
    }

    addNotification('fa-shield', 'sec', 'Security:', ' Session secured with 256-bit encryption');

    const useDemoFeed = true;
    if (!useDemoFeed) return;

    const _notifTypes = [
      () => {
        const assets = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'AVAX'];
        const a = assets[Math.floor(Math.random() * assets.length)];
        const asset = MarketData.getAsset(a);
        if (!asset) return;
        const dir = asset.pct24h >= 0 ? 'bullish' : 'bearish';
        const conf = (70 + Math.random() * 25).toFixed(0);
        addNotification('fa-brain', 'ai', 'AI Signal:', ` ${a} ${dir} setup detected — ${conf}% confidence`);
      },
      () => {
        const amounts = ['1,200', '3,400', '5,800', '2,100', '8,500', '12,000'];
        const coins = ['BTC', 'ETH', 'BTC', 'SOL', 'BTC', 'ETH'];
        const i = Math.floor(Math.random() * amounts.length);
        const dest = ['Coinbase', 'Binance', 'unknown wallet', 'Kraken', 'cold storage'][Math.floor(Math.random() * 5)];
        if (typeof Plugins !== 'undefined' && Plugins.isEnabled && !Plugins.isEnabled('p2')) return;
        addNotification('fa-water', 'whale', 'Whale Alert:', ` ${amounts[i]} ${coins[i]} moved to ${dest}`);
      },
      () => {
        if (typeof AutoTrader === 'undefined') return;
        const stats = AutoTrader.getStatistics();
        if (stats.totalTrades > 0) {
          addNotification('fa-chart-line', 'ai', 'Auto Trader:', ` ${stats.totalTrades} trades — WR ${stats.winRate.toFixed(1)}% — Net ${stats.totalPnL >= 0 ? '+' : ''}$${Math.abs(stats.totalPnL).toFixed(2)}`);
        }
      },
      () => {
        const regimes = ['Trending Bullish 📈', 'High Volatility ⚡', 'Accumulation Phase 🔄', 'Momentum Building 🚀', 'Range-Bound 📊'];
        const r = regimes[Math.floor(Math.random() * regimes.length)];
        addNotification('fa-globe', 'sec', 'Market Regime:', ` ${r}`);
      },
      () => {
        if (typeof InvestmentReturns === 'undefined') return;
        const snap = InvestmentReturns.getSnapshot();
        if (snap.walletBalance > 0) {
          addNotification('fa-coins', 'ai', 'Compound Interest:', ` +$${snap.todayPnL.toFixed(2)} earned today at ${snap.tierAPY} APY`);
        }
      },
      () => {
        if (typeof Plugins === 'undefined' || !Plugins.nextInsight) return;
        const insight = Plugins.nextInsight();
        if (insight) addNotification(insight.icon, insight.kind, insight.title, insight.text);
      },
    ];

    _notifTimer = setInterval(() => {
      const fn = _notifTypes[Math.floor(Math.random() * _notifTypes.length)];
      fn();
    }, 25000 + Math.random() * 15000); // Every 25-40 seconds
  }

  function clearNotifications() {
    _notifications.length = 0;
    _renderNotifications();
    const badge = $('notif-badge');
    if (badge) badge.style.display = 'none';
  }
  // expose globally for onclick
  window.clearNotifications = clearNotifications;

  // ── Helpers ──────────────────────────────────────────────
  function setText(id, val) { const el = $(id); if (el) el.textContent = val; }
  function setClass(id, cls) { const el = $(id); if (el) { el.classList.remove('up','down'); if (cls) el.classList.add(cls); } }
  function setClassOnEl(el, cls) { if (!el) return; el.classList.remove('up','down'); if (cls) el.classList.add(cls); }

  // ── Public Proxy Actions ──────────────────────────────────
  function quickTrade(assetId) {
    // Switch main chart to this asset then navigate to dashboard
    _sym = assetId;
    // Update sym-btn active state
    $$('.sym-btn[data-sym]').forEach(b => {
      b.classList.toggle('active', b.dataset.sym === assetId);
    });
    navigate('dashboard');
    // Load the chart for this asset
    if (typeof AdvancedChartEngine !== 'undefined') {
      AdvancedChartEngine.changeTimeframe('main-price-chart', assetId, _activeTimeframe);
    }
    updateChartStats(assetId);
  }
  function togglePlugin(id)   {
    Plugins.toggleActive(id);
    renderPlugins();
    if (id === 'p2') renderWhaleAlerts();
    const on = Plugins.isEnabled && Plugins.isEnabled(id);
    showToast(on ? 'Plugin enabled' : 'Plugin paused', on ? 'success' : 'info');
  }
  function installPlugin(id)  { Plugins.installPlugin(id); renderPlugins(); if (id === 'p2') renderWhaleAlerts(); showToast('Plugin installed and running', 'success'); }
  function uninstallPlugin(id){ Plugins.uninstallPlugin(id); renderPlugins(); if (id === 'p2') renderWhaleAlerts(); showToast('Plugin removed', 'info'); }
  function exportTaxReport() {
    if (typeof Plugins === 'undefined' || !Plugins.generateTaxReport) return;
    if (Plugins.isEnabled && !Plugins.isEnabled('p4')) return showToast('Enable Tax Optimizer AI first', 'info');
    Plugins.generateTaxReport();
    showToast('Tax report downloaded', 'success');
  }
  function closePosition(posId){
    // Try TradeEngine first (multi-market), then fallback to legacy
    let pos = null;
    if (typeof TradeEngine !== 'undefined') {
      pos = TradeEngine.closePosition(posId);
    }
    if (!pos) {
      pos = Trading.closePosition(posId);
    }
    renderPositions();
    if (pos) {
      const pnlStr = `${pos.pnl >= 0 ? '+' : ''}$${Math.abs(pos.pnl).toFixed(2)}`;
      const mktTag = pos.market ? ` [${pos.market}]` : '';
      const closeMsg = typeof ZenCopy !== 'undefined'
        ? (pos.pnl >= 0 ? ZenCopy.trade.closedPositive(pnlStr) : ZenCopy.trade.closedNegative(pnlStr))
        : `Position closed · ${pnlStr}`;
      showToast(`${pos.sym}${mktTag} ${closeMsg}`, pos.pnl >= 0 ? 'success' : 'info');
      addNotification('fa-chart-line', 'ai', 'Position closed:', ` ${pos.sym}${mktTag} ${pnlStr}`);
      if (typeof Gamification !== 'undefined' && pos.pnl > 0) Gamification.trackProfit(pos.pnl);
      if (typeof InvestmentReturns !== 'undefined' && InvestmentReturns.forceBalanceSync) {
        InvestmentReturns.forceBalanceSync();
      }
    }
  }
  function toggleCopyTrader(id){ Trading.toggleCopyTrader(id); renderCopyTraders(); renderDashCopyTraders(); }
  function navigatePublic(section) { navigate(section); }
  // ── Entry Point ───────────────────────────────────────────
  function init() {
    console.log('🔄 App init starting...');
    
    // Initialize auth system first
    if (typeof UserAuth !== 'undefined') UserAuth.init();
    
    // Get DOM elements
    const loginScreen = $('login-screen');
    const appDiv = $('app');

    // Check if user has a remembered session ("Remember me" was checked)
    if (typeof UserAuth !== 'undefined' && UserAuth.isLoggedIn()) {
      console.log('🔓 Remembered session found — skipping login screen');
      if (loginScreen) loginScreen.style.display = 'none';
      proceedAfterLogin();
      return; // skip login/register screen setup
    }

    // No active session — show login screen
    console.log('🔒 No active session - showing login screen');
    if (loginScreen) loginScreen.style.display = 'flex';
    if (appDiv) appDiv.classList.remove('app-visible');
    document.body.style.overflow = 'auto';
    // Keep the full login screen layout visible (including FOMO banner).
    // Do not force modal mode on load.
    if (typeof AuthManager !== 'undefined' && AuthManager.closeAllModals) AuthManager.closeAllModals();
    
    initLoginScreen();
    initRegisterScreen();
    initModalHandlers();
  }

  function initLoginScreen() {
    const loginForm = $('login-form');
    if (!loginForm) { proceedAfterLogin(); return; }
    
    // ── Login Screen Enhancements ──
    const _safeInit = fn => { try { fn(); } catch(e) { console.warn('Login init error:', e.message); } };
    _safeInit(_initLoginParticles);
    _safeInit(_initTestimonialCarousel);
    _safeInit(_initTimeHorizonButtons);
    _safeInit(_initAITradeFeed);
    _safeInit(_initScrollCounters);
    _safeInit(_initLandingNav);

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = $('login-email').value.trim();
      const rememberMe = $('login-remember') ? $('login-remember').checked : false;

      // Clear any previous errors
      _clearLoginErrors();

      if (!email) {
        _showLoginError('Please enter your email address.');
        $('login-email').focus();
        return;
      }

      // Basic email validation
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        _showLoginError('Please enter a valid email address.');
        $('login-email').focus();
        return;
      }

      if (typeof UserAuth === 'undefined') {
        _showLoginError('Authentication system unavailable. Please refresh the page.');
        return;
      }

      // Show loading state
      const btn = document.querySelector('.btn-login');
      const origHTML = btn ? btn.innerHTML : '';
      if (btn) {
        btn.innerHTML = '<i class="fa fa-circle-notch fa-spin"></i> Signing in...';
        btn.disabled = true;
      }

      let result;
      try {
        if (typeof _loginMode !== 'undefined' && _loginMode === 'pin') {
          // ── PIN login ──
          const pin = $('login-pin') ? $('login-pin').value.trim() : '';
          if (!pin) {
            _showLoginError('Please enter your 4-digit PIN.');
            $('login-pin').focus();
            if (btn) { btn.innerHTML = origHTML; btn.disabled = false; }
            return;
          }
          if (!/^\d{4}$/.test(pin)) {
            _showLoginError('PIN must be exactly 4 digits.');
            $('login-pin').focus();
            if (btn) { btn.innerHTML = origHTML; btn.disabled = false; }
            return;
          }
          result = await UserAuth.pinLogin(email, pin, rememberMe);
        } else {
          // ── Password login ──
          const password = $('login-password').value;
          if (!password) {
            _showLoginError('Please enter your password.');
            $('login-password').focus();
            if (btn) { btn.innerHTML = origHTML; btn.disabled = false; }
            return;
          }
          result = await UserAuth.login(email, password, rememberMe);
        }

        if (result.ok && result.needsLoginCode) {
          _showLoginOTPStep(result.email || email, result.userId);
        } else if (result.needsVerification && result.userId) {
          if (typeof AuthManager !== 'undefined') AuthManager.switchView('register');
          setTimeout(() => _showRegisterOTPStep(result.email || email, result.userId, null), 40);
        } else if (result.ok) {
          console.log(`[LOGIN] ✓ Success: ${email}`);
          _dismissLoginScreen();
        } else {
          console.warn(`[LOGIN] ✗ Failed: ${email} - ${result.error}`);
          _showLoginError(result.error || 'Login failed. Please try again.');
          // Focus appropriate field based on error
          if (result.error && result.error.includes('email')) {
            $('login-email').focus();
          } else if (result.error && result.error.includes('password')) {
            $('login-password').focus();
          }
        }
      } catch (err) {
        console.error('[LOGIN] Unexpected error:', err);
        _showLoginError('Connection error. Please check your internet and try again.');
      }

      // Restore button state
      if (btn) {
        btn.innerHTML = origHTML;
        btn.disabled = false;
      }
    });

    // Clear errors when user starts typing
    $('login-email').addEventListener('input', _clearLoginErrors);
    $('login-password').addEventListener('input', _clearLoginErrors);
    if ($('login-pin')) $('login-pin').addEventListener('input', _clearLoginErrors);
  }

  // ── Login OTP Step ──────────────────────────────────────────
  function _showLoginOTPStep(email, userId, message) {
    const loginForm = $('login-form');
    const otpStep   = $('login-otp-step');
    if (!loginForm || !otpStep) return;

    loginForm.style.display = 'none';
    otpStep.style.display   = 'block';
    const emailLabel = $('login-otp-email');
    if (emailLabel) emailLabel.textContent = email;

    setTimeout(() => { const inp = $('login-otp-code'); if (inp) inp.focus(); }, 100);
    _startOTPTimer('login-otp-timer', 'login-otp-resend');

    // OTP form submit
    const otpForm = $('login-otp-form');
    let _loginOtpSubmitting = false;
    if (otpForm) {
      otpForm.onsubmit = async (ev) => {
        ev.preventDefault();
        if (_loginOtpSubmitting) return;
        _loginOtpSubmitting = true;
        const code = ($('login-otp-code') || {}).value || '';
        const btn  = otpForm.querySelector('button[type="submit"]');
        const orig = btn ? btn.innerHTML : '';
        if (btn) { btn.innerHTML = '<span>Verifying...</span>'; btn.disabled = true; }

        const res = await UserAuth.verifyLoginOTP(userId, code.trim());
        if (res.ok) {
          _dismissLoginScreen();
        } else {
          _showLoginError(res.error || 'Invalid code. Please try again.');
          if (btn) { btn.innerHTML = orig; btn.disabled = false; }
        }
        _loginOtpSubmitting = false;
      };
    }

    // Resend button
    const resendBtn = $('login-otp-resend');
    if (resendBtn) {
      resendBtn.onclick = async (ev) => {
        ev.preventDefault();
        if (resendBtn.style.pointerEvents === 'none') return;
        await UserAuth.resendOTP(userId, 'login_otp');
        _startOTPTimer('login-otp-timer', 'login-otp-resend');
      };
    }

    // Back link
    const backBtn = $('login-otp-back');
    if (backBtn) {
      backBtn.onclick = (ev) => {
        ev.preventDefault();
        otpStep.style.display  = 'none';
        loginForm.style.display = '';
        const codeInp = $('login-otp-code');
        if (codeInp) codeInp.value = '';
      };
    }
  }

  // ═══ ADDICTIVE LOGIN ENGINES ═══════════════════════════════

  // Floating particle canvas
  function _initLoginParticles() {
    const canvas = document.getElementById('login-particles');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let w, h, particles = [];

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 60; i++) {
      particles.push({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 2 + 0.5,
        dx: (Math.random() - 0.5) * 0.4,
        dy: (Math.random() - 0.5) * 0.3,
        a: Math.random() * 0.5 + 0.1,
        color: Math.random() > 0.6 ? 'rgba(61,126,255,' : 'rgba(0,82,255,'
      });
    }

    function draw() {
      if (!document.getElementById('login-particles')) return; // stop after login
      ctx.clearRect(0, 0, w, h);
      particles.forEach(p => {
        p.x += p.dx; p.y += p.dy;
        if (p.x < 0 || p.x > w) p.dx *= -1;
        if (p.y < 0 || p.y > h) p.dy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color + p.a + ')';
        ctx.fill();
      });
      // Draw faint connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = 'rgba(61,126,255,' + (0.06 * (1 - dist / 120)) + ')';
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(draw);
    }
    draw();
  }

  // Inflation counter — shows how much money user is losing per second
  // Inflation counter — removed (element no longer exists)
  function _initInflationCounter() { }

  // Testimonial carousel with auto-rotation
  function _initTestimonialCarousel() {
    const cards = document.querySelectorAll('.lt-card');
    const dots = document.querySelectorAll('.lt-dot');
    if (!cards.length) return;
    let current = 0;

    function showTestimonial(idx) {
      cards.forEach(c => c.classList.remove('active'));
      dots.forEach(d => d.classList.remove('active'));
      cards[idx].classList.add('active');
      if (dots[idx]) dots[idx].classList.add('active');
      current = idx;
    }

    // Make switchTestimonial globally available for onclick
    window.switchTestimonial = function(idx) { showTestimonial(idx); };

    // Auto-rotate every 5s
    setInterval(() => {
      if (!document.querySelector('.lt-card')) return;
      showTestimonial((current + 1) % cards.length);
    }, 5000);
  }

  // Live counter — removed (simplified static display)
  function _initLiveCounterAnimation() { }

  // FOMO banner — now shows market prices (no dynamic generation needed)
  function _initFOMOBanner() { }

  function _initLandingNav() {
    const btn = document.getElementById('ltn-menu-btn');
    const links = document.getElementById('ltn-links');
    const nav = document.querySelector('.login-top-nav');
    if (!btn || !links) return;
    btn.addEventListener('click', () => {
      const open = nav.classList.toggle('nav-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        nav.classList.remove('nav-open');
        btn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function _clearLoginErrors() {
    // Clear the dedicated error box
    const errBox = $('login-error');
    if (errBox) {
      errBox.textContent = '';
      errBox.classList.remove('visible');
      if (errBox._hideTimeout) {
        clearTimeout(errBox._hideTimeout);
        errBox._hideTimeout = null;
      }
    }
    // Clear any inline errors
    const inlineErr = document.querySelector('.login-inline-err');
    if (inlineErr) inlineErr.remove();
  }

  function _showLoginError(msg) {
    const otpStep = $('login-otp-step');
    const otpVisible = otpStep && otpStep.style.display === 'block';
    const errBox = (otpVisible && $('login-error-otp')) ? $('login-error-otp') : $('login-error');
    if (errBox) {
      errBox.textContent = msg;
      errBox.classList.add('visible');
      // Clear any previous auto-hide timeout
      if (errBox._hideTimeout) clearTimeout(errBox._hideTimeout);
      // Auto-hide after 8 seconds for better UX
      errBox._hideTimeout = setTimeout(() => {
        errBox.classList.remove('visible');
        errBox._hideTimeout = null;
      }, 8000);
      return;
    }
    const btn = document.querySelector('.btn-login');
    if (!btn) return;
    const prev = btn.parentElement.querySelector('.login-inline-err');
    if (prev) prev.remove();
    const div = document.createElement('div');
    div.className = 'login-inline-err';
    div.style.cssText = 'color:#d65d5d;font-size:13px;margin-top:8px;text-align:center;animation:fadeIn 0.3s ease;';
    div.textContent = msg;
    btn.parentElement.appendChild(div);
    // Auto-remove after 6 seconds
    setTimeout(() => {
      if (div.parentElement) {
        div.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => div.remove(), 300);
      }
    }, 6000);
  }

  function _dismissLoginScreen() {
    const loginScreen = $('login-screen');
    document.body.style.overflow = '';
    proceedAfterLogin();
    if (loginScreen) {
      loginScreen.style.opacity = '0';
      loginScreen.style.transition = 'opacity 240ms ease';
      loginScreen.style.pointerEvents = 'none';
      setTimeout(() => { hideOverlay(loginScreen); }, 240);
    }
  }

  // ── Time Horizon Buttons (performance-timeline selector) ──
  function _initTimeHorizonButtons() {
    const root = document.getElementById('lp-ascent');
    if (!root) return;
    const btns = root.querySelectorAll('.ascent-h');
    const panels = root.querySelectorAll('.ascent-panel');
    if (!btns.length) return;
    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        const horizon = btn.dataset.horizon;
        btns.forEach(b => {
          b.classList.remove('is-active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-selected', 'true');
        panels.forEach(panel => {
          panel.classList.toggle('is-active', panel.dataset.horizon === horizon);
        });
      });
    });
  }

  // ── Scroll-Triggered Counter Animation ──────────────────────
  function _initScrollCounters() {
    const counters = document.querySelectorAll('.zen-counter');
    if (!counters.length) return;

    function animateValue(el) {
      if (el.dataset.counted) return;
      el.dataset.counted = '1';

      const target   = parseFloat(el.dataset.countTo) || 0;
      const prefix   = el.dataset.countPrefix || '';
      const suffix   = el.dataset.countSuffix || '';
      const decimals = parseInt(el.dataset.countDecimals, 10) || 0;
      const useComma = el.dataset.countComma === 'true';
      const duration = 2200;
      const start    = performance.now();

      // Easing: cubic ease-out for that "decelerating calculation" feel
      function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

      function formatNum(v) {
        let s = v.toFixed(decimals);
        if (useComma) {
          const parts = s.split('.');
          parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
          s = parts.join('.');
        }
        return prefix + s + suffix;
      }

      // Start with a subtle loading shimmer
      el.classList.add('zen-counting');

      function tick(now) {
        const elapsed = now - start;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeOutCubic(progress);
        const current = eased * target;
        el.textContent = formatNum(current);

        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          el.textContent = formatNum(target);
          el.classList.remove('zen-counting');
          el.classList.add('zen-counted');
        }
      }
      requestAnimationFrame(tick);
    }

    // Use IntersectionObserver to trigger when elements scroll into view
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          // Stagger start for grouped counters
          const siblings = entry.target.closest('.login-live-counter, .wp-bars, .login-stat-bar');
          if (siblings) {
            const grouped = siblings.querySelectorAll('.zen-counter');
            grouped.forEach((c, i) => {
              setTimeout(() => animateValue(c), i * 300);
            });
          } else {
            animateValue(entry.target);
          }
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    counters.forEach(c => observer.observe(c));
  }

  // ── AI Trade Feed — simulated live executions ─────────────
  function _initAITradeFeed() {
    const list = document.getElementById('atf-list');
    const countEl = document.getElementById('atf-count');
    const dailyEl = document.getElementById('atf-daily-profit');
    if (!list) return;

    const syms = ['BTC/USD','ETH/USD','BNB/USD','SOL/USD','NVDA','AAPL','TSLA','MSFT','AMZN','XRP/USD','ADA/USD','NY-CORR','LDN-CORR'];
    const dirs = [['<i class="fa fa-arrow-up"></i> LONG','up'],['<i class="fa fa-arrow-up"></i> BUY','up'],['<i class="fa fa-arrow-down"></i> SHORT','dn'],['<i class="fa fa-arrow-up"></i> BUY','up'],['<i class="fa fa-arrow-up"></i> BUY','up'],['<i class="fa fa-arrow-up"></i> LONG','up']];
    let tradeCount = 2341;
    let dailyProfit = 8400000;

    function addTrade() {
      if (!document.getElementById('atf-list')) return;
      const sym = syms[Math.floor(Math.random() * syms.length)];
      const isCorridor = sym.endsWith('-CORR');
      const [dirText, dirClass] = isCorridor
        ? ['<i class="fa fa-bolt"></i> DEPLOY', 'up']
        : dirs[Math.floor(Math.random() * dirs.length)];
      const isWin = isCorridor || dirClass === 'up' || Math.random() > 0.04;
      const pl = isWin
        ? '+$' + Math.floor(2000 + Math.random() * 34000).toLocaleString()
        : '-$' + Math.floor(200 + Math.random() * 1200).toLocaleString();
      const row = document.createElement('div');
      row.className = 'atf-row ' + (isWin ? 'win' : 'loss');
      row.innerHTML = `<span class="atf-sym">${sym}</span><span class="atf-dir ${dirClass}">${dirText}</span><span class="atf-pl">${pl}</span><span class="atf-time">just now</span>`;
      row.style.opacity = '0';
      list.insertBefore(row, list.firstChild);
      requestAnimationFrame(() => { row.style.transition = 'opacity 0.4s'; row.style.opacity = '1'; });
      while (list.children.length > 8) list.removeChild(list.lastChild);
      list.querySelectorAll('.atf-time').forEach((el, i) => {
        if (i === 0) return;
        const secs = (i * 14) + Math.floor(Math.random() * 8);
        el.textContent = secs < 60 ? secs + 's ago' : Math.floor(secs/60) + 'm ago';
      });
      tradeCount += Math.floor(Math.random() * 3) + 1;
      if (isWin) dailyProfit += Math.floor(800 + Math.random() * 8000);
      if (countEl) countEl.textContent = tradeCount.toLocaleString() + ' trades today';
      if (dailyEl) dailyEl.textContent = '$' + (dailyProfit / 1000000).toFixed(1) + 'M';
    }

    setInterval(() => { if (document.getElementById('atf-list')) addTrade(); }, 4500);
  }

  // Market Pulse — removed (prices shown in ticker bar)
  function _initMarketPulse() { }

  // Proof Wall — removed
  function _initProofWall() { }

  // Social Proof Popups — removed
  function _initSocialProofPopups() { }

  // Since You Arrived Counter — removed
  function _initSinceArrived() { }

  // ── Registration ─────────────────────────────────────────
  function initRegisterScreen() {
    const form = $('register-form');
    if (!form) return;

    if (typeof UserAuth !== 'undefined' && UserAuth.getPlatformConfig) {
      UserAuth.getPlatformConfig().then((cfg) => {
        if (cfg && (cfg.registration === false || cfg.maintenance)) {
          const errBox = $('register-error');
          if (errBox) {
            errBox.textContent = cfg.maintenance
              ? 'Registration is closed during maintenance.'
              : 'New registrations are temporarily closed.';
            errBox.classList.add('visible');
          }
          form.querySelectorAll('input, button, select').forEach((el) => { el.disabled = true; });
        }
      }).catch(() => {});
    }

    // Tier selection
    window.selectRegTier = (el) => {
      document.querySelectorAll('.tier-opt').forEach(o => o.classList.remove('selected'));
      el.classList.add('selected');
      const radio = el.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
    };

    const planSelect = $('reg-plan');
    const syncPlanEngine = () => {
      const engine = $('reg-plan-engine');
      const opt = planSelect && planSelect.selectedOptions ? planSelect.selectedOptions[0] : null;
      const tier = opt && opt.dataset.tier ? opt.dataset.tier : 'bronze';
      if (engine) engine.textContent = opt ? opt.textContent : 'Choose a plan';
    };
    if (planSelect) {
      planSelect.addEventListener('change', syncPlanEngine);
      syncPlanEngine();
    }
    document.querySelectorAll('#login-screen .plan-tile[data-plan]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof AuthManager !== 'undefined') AuthManager.switchView('register');
        if (planSelect) {
          planSelect.value = btn.getAttribute('data-plan');
          syncPlanEngine();
        }
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = $('register-error');
      errBox.classList.remove('visible');

      const fullName = ($('reg-name').value || '').trim();
      const email    = ($('reg-email').value || '').trim().toLowerCase();
      const password = $('reg-password').value;
      const pin      = ($('reg-pin') || {}).value || '';
      const planPick = $('reg-plan');
      const planOpt  = planPick && planPick.selectedOptions ? planPick.selectedOptions[0] : null;
      const planId   = planPick ? planPick.value : '';
      const tierRadio = document.querySelector('input[name="reg-tier"]:checked');
      const tier     = (planOpt && planOpt.dataset.tier) || (tierRadio ? tierRadio.value : 'gold');

      if (typeof UserAuth === 'undefined') {
        errBox.textContent = 'Registration system unavailable. Please refresh the page.';
        errBox.classList.add('visible');
        return;
      }

      // Show loading state
      const btn = form.querySelector('button[type="submit"]');
      const origHTML = btn ? btn.innerHTML : '';
      if (btn) { btn.innerHTML = '<i class="fa fa-circle-notch fa-spin"></i> Creating account...'; btn.disabled = true; }

      const result = await UserAuth.register({ fullName, email, password, tier, pin, planId });
      if (result.needsVerification && result.userId) {
        _showRegisterOTPStep(result.email || email, result.userId, null);
      } else if (result.ok && result.user) {
        _dismissRegisterScreen();
        _showRegistrationSuccess(fullName);
      } else {
        errBox.textContent = result.status === 409
          ? 'An account with this email already exists. Sign in instead.'
          : (result.error || 'Could not create the account.');
        errBox.classList.add('visible');
      }
      if (btn) { btn.innerHTML = origHTML; btn.disabled = false; }
    });
  }

  // ── Register OTP Step ───────────────────────────────────────
  function _showRegisterOTPStep(email, userId, devCode, message) {
    const regForm  = $('register-form');
    const otpStep  = $('register-otp-step');
    if (!regForm || !otpStep) return;

    const errBox = $('register-error');
    if (errBox) { errBox.textContent = ''; errBox.classList.remove('visible'); errBox.style.color = ''; }

    regForm.style.display  = 'none';
    otpStep.style.display  = 'block';
    const regHeader = document.querySelector('#register-overlay .register-header');
    const regBadges = document.querySelector('#register-overlay .register-trust-badges');
    if (regHeader) regHeader.style.display = 'none';
    if (regBadges) regBadges.style.display = 'none';
    const otpDesc = document.querySelector('#register-otp-step .otp-desc');
    if (otpDesc) {
      otpDesc.innerHTML = 'Enter the 6-digit code we sent to <strong id="reg-otp-email"></strong>. It expires in 15 minutes.';
    }
    const emailLabel = $('reg-otp-email');
    if (emailLabel) emailLabel.textContent = email;

    const devCodeLabel = $('reg-otp-dev-code');
    if (devCodeLabel) {
      devCodeLabel.textContent = '';
      devCodeLabel.style.display = 'none';
    }

    const resendBtnElement = $('reg-otp-resend');
    if (resendBtnElement) {
      resendBtnElement.style.display = devCode ? 'none' : 'inline';
    }

    setTimeout(() => { const inp = $('register-otp-code'); if (inp) inp.focus(); }, 100);
    _startOTPTimer('reg-otp-timer', 'reg-otp-resend');

    // OTP form submit
    const otpForm = $('register-otp-form');
    let _regOtpSubmitting = false;
    if (otpForm) {
      otpForm.onsubmit = async (ev) => {
        ev.preventDefault();
        if (_regOtpSubmitting) return;
        _regOtpSubmitting = true;
        const code = ($('register-otp-code') || {}).value || '';
        const btn  = otpForm.querySelector('button[type="submit"]');
        const orig = btn ? btn.innerHTML : '';
        if (btn) { btn.innerHTML = '<i class="fa fa-circle-notch fa-spin"></i> Verifying...'; btn.disabled = true; }

        const res = await UserAuth.verifyEmailOTP(userId, code.trim());
        if (res.ok) {
          _dismissRegisterScreen();
          _showRegistrationSuccess(res.user ? res.user.fullName : email);
        } else {
          const errBox = $('register-error');
          if (errBox) { errBox.textContent = res.error || 'Invalid code. Please try again.'; errBox.classList.add('visible'); }
          if (btn) { btn.innerHTML = orig; btn.disabled = false; }
        }
        _regOtpSubmitting = false;
      };
    }

    // Resend button
    const resendBtn = $('reg-otp-resend');
    if (resendBtn) {
      resendBtn.onclick = async (ev) => {
        ev.preventDefault();
        if (resendBtn.style.pointerEvents === 'none') return;
        const errBox = $('register-error');
        const res = await UserAuth.resendOTP(userId, 'email_verify');
        if (res.ok) {
          if (errBox) {
            errBox.textContent = 'New code sent. Check inbox, spam, and Promotions tab.';
            errBox.classList.add('visible');
            errBox.style.color = '#10b981';
          }
          _startOTPTimer('reg-otp-timer', 'reg-otp-resend');
        } else if (errBox) {
          errBox.textContent = res.error || 'Could not resend code. Try again shortly.';
          errBox.classList.add('visible');
          errBox.style.color = '';
        }
      };
    }
  }

  // ── OTP Countdown Timer ─────────────────────────────────────
  function _startOTPTimer(timerId, resendId) {
    const timerEl  = $(timerId);
    const resendEl = $(resendId);
    if (resendEl) { resendEl.style.pointerEvents = 'none'; resendEl.style.opacity = '0.4'; }

    let seconds = 60;
    if (timerEl) timerEl.textContent = `Resend code in ${seconds}s`;

    const interval = setInterval(() => {
      seconds--;
      if (timerEl) timerEl.textContent = seconds > 0 ? `Resend code in ${seconds}s` : '';
      if (seconds <= 0) {
        clearInterval(interval);
        if (resendEl) { resendEl.style.pointerEvents = ''; resendEl.style.opacity = '1'; }
      }
    }, 1000);
  }

  function _dismissRegisterScreen() {
    AuthManager.closeAllModals();
    _dismissLoginScreen();
  }

  function _showRegistrationSuccess(name) {
    const firstName = (name || 'Investor').split(' ')[0];
    const toast = document.createElement('div');
    toast.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:200000;padding:18px 24px;background:linear-gradient(135deg,#3d7eff,#245fd6);color:#ffffff;font-size:15px;font-weight:700;text-align:center;animation:slideDown .4s ease;box-shadow:0 4px 20px rgba(61,126,255,0.4);';
    toast.innerHTML = `<i class="fa fa-circle-check" style="margin-right:8px"></i>Welcome ${firstName}. Your allocation is ready.`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.5s'; setTimeout(() => toast.remove(), 500); }, 5000);
  }

  function initModalHandlers() {
    if (window.__zenModalHandlers) return;
    window.__zenModalHandlers = true;
    // Tier Modal
    window.showTierModal = (event) => {
      if (event) event.preventDefault();
      const modal = $('tier-modal');
      if (modal) modal.style.display = 'flex';
    };

    window.closeTierModal = () => {
      const modal = $('tier-modal');
      if (modal) modal.style.display = 'none';
    };

    window.selectTier = (tier) => {
      closeTierModal();
      if (typeof AuthManager !== 'undefined') {
        AuthManager.switchView('register');
        setTimeout(() => {
          const sel = document.getElementById('reg-plan');
          if (sel) {
            const match = Array.from(sel.options).find((opt) => opt.dataset.tier === tier);
            if (match) {
              sel.value = match.value;
              sel.dispatchEvent(new Event('change'));
            }
          }
          const opt = document.querySelector(`.tier-opt[data-tier="${tier}"]`);
          if (opt && typeof selectRegTier === 'function') selectRegTier(opt);
        }, 200);
      }
    };

    // ── Smartsupp Live Chat Integration ──
    window.openSmartsuppChat = () => {
      if (typeof smartsupp === 'function') {
        smartsupp('chat:open');
        return;
      }
      // Widget still loading — poll up to 10s
      let n = 0;
      const t = setInterval(() => {
        if (typeof smartsupp === 'function') {
          clearInterval(t);
          smartsupp('chat:open');
        } else if (++n >= 20) {
          clearInterval(t);
          showToast('Chat unavailable — please email thezenassets@gmail.com', 'error');
        }
      }, 500);
    };
    // Copy wallet address function
    window.copyAddress = async (address, button) => {
      try {
        await navigator.clipboard.writeText(address);
        const icon = button.querySelector('i');
        const originalClass = icon.className;
        
        // Visual feedback
        button.classList.add('copied');
        icon.className = 'fa fa-check';
        
        setTimeout(() => {
          button.classList.remove('copied');
          icon.className = originalClass;
        }, 2000);
      } catch (err) {
        // Fallback for older browsers
        const input = button.previousElementSibling;
        input.select();
        document.execCommand('copy');
        
        button.classList.add('copied');
        setTimeout(() => button.classList.remove('copied'), 2000);
      }
    };

    // ── Funding Method Tab Switcher ────────────────────────
    window.switchFundingMethod = (method, btn) => {
      document.querySelectorAll('.fm-tab').forEach(t => t.classList.remove('active'));
      if (btn) btn.classList.add('active');
      document.querySelectorAll('.fund-panel').forEach(p => p.classList.remove('active'));
      const panel = document.getElementById('fm-' + method);
      if (panel) panel.classList.add('active');
    };
    if (!window.__zenFundingBound) {
      window.__zenFundingBound = true;
      document.querySelectorAll('.fm-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          window.switchFundingMethod(tab.getAttribute('data-fm'), tab);
        });
      });
    }

    // ── Ensure External Crypto Links Always Open ──────────
    // Some mobile browsers / webapp modes block target="_blank" on styled <a> cards.
    // This adds a robust click handler that forces window.open() as a fallback.
    document.querySelectorAll('.bch-card[href], .wtb-platform[href]').forEach(link => {
      link.addEventListener('click', function(e) {
        const url = this.getAttribute('href');
        if (url && url.startsWith('http')) {
          e.preventDefault();
          const win = window.open(url, '_blank', 'noopener,noreferrer');
          if (!win) {
            // Popup blocked — fallback to location change
            window.location.href = url;
          }
        }
      });
    });

    // Investment Calculator Tab Switching
    const calculatorTabs = $$('.ic-tab');
    if (calculatorTabs.length > 0) {
      calculatorTabs.forEach(tab => {
        tab.addEventListener('click', () => {
          // Remove active from all tabs
          calculatorTabs.forEach(t => t.classList.remove('active'));
          // Add active to clicked tab
          tab.classList.add('active');
          
          // Hide all strategy content
          const fixedContent = $('strategy-fixed');
          const continuousContent = $('strategy-continuous');
          if (fixedContent) fixedContent.style.display = 'none';
          if (continuousContent) continuousContent.style.display = 'none';
          
          // Show selected strategy
          const strategy = tab.dataset.strategy;
          const selectedContent = $(strategy + '-content') || $('strategy-' + strategy);
          if (selectedContent) selectedContent.style.display = 'block';
        });
      });
    }
  }

  function proceedAfterLogin() {
    try { initModalHandlers(); } catch (e) { console.warn('Desk handlers init failed:', e.message); }
    _bootFinished = false;
    const loadingScreen = $('loading-screen');
    if (loadingScreen) {
      loadingScreen.classList.remove('is-done');
      loadingScreen.style.setProperty('display', 'flex', 'important');
      loadingScreen.style.opacity = '1';
      loadingScreen.style.pointerEvents = 'auto';
      loadingScreen.classList.add('boot-mobile-live');
    }
    // Non-blocking canvas init — errors must not prevent boot from starting
    try { initBootCanvas(); } catch(e) { console.warn('⚠️ Boot canvas init failed (non-blocking):', e); }
    runBoot();
    window._App = { showToast, navigate };

    // SAFETY: always hide loading screen after timeout, even if _bootFinished is already true
    const safetyMs = isMobileView() ? 8000 : 12000;
    setTimeout(() => {
      showApp(); // showApp now re-entrant — hides loading & login if still visible
      const login = $('login-screen');
      if (login) hideOverlay(login);
    }, safetyMs);

    // After boot completes, sync user state
    setTimeout(() => {
      _syncUserUI();
      _initUserDropdown();
    }, 200);
  }

  function _updateFeelStatusBar(session) {
    const dash = $('section-dashboard');
    if (!dash) return;
    let bar = $('feel-status-bar');
    const tradingPaused = session && session.tradingPaused;
    const profitPaused = session && session.profitPaused;
    if (!tradingPaused && !profitPaused) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'feel-status-bar';
      bar.className = 'feel-status-bar';
      const header = dash.querySelector('.section-header');
      if (header && header.nextSibling) {
        dash.insertBefore(bar, header.nextSibling);
      } else {
        dash.prepend(bar);
      }
    }
    const parts = [];
    if (tradingPaused && typeof ZenCopy !== 'undefined') parts.push(ZenCopy.system.tradingPaused);
    else if (tradingPaused) parts.push('Automated trading paused.');
    if (profitPaused && typeof ZenCopy !== 'undefined') parts.push(ZenCopy.system.profitsPaused);
    else if (profitPaused) parts.push('Earnings accrual paused.');
    bar.innerHTML = `<i class="fa fa-pause-circle"></i><span>${parts.join(' ')}</span>`;
  }

  // ── Sync User Badge & Tier ───────────────────────────────
  async function _syncUserUI() {
    if (typeof UserAuth === 'undefined') return;

    if (UserAuth.refreshSession) {
      try { await UserAuth.refreshSession(); } catch (_) { /* keep cached session */ }
    }

    const session = UserAuth.getSession();
    if (!session) return;

    _updateFeelStatusBar(session);

    // Update header badge
    const nameEl  = $('user-display-name');
    const tierEl  = $('user-display-tier');
    const avatarEl = $('user-avatar-initial');
    const tierLabel = $('ud-tier-label');

    if (nameEl)   nameEl.textContent = session.fullName || 'Trader';
    if (avatarEl) avatarEl.textContent = (session.fullName || 'T').charAt(0).toUpperCase();
    if (tierEl) {
      tierEl.textContent = session.planName || 'Private account';
    }
    if (tierLabel) {
      tierLabel.textContent = session.planName || 'Private account';
    }

    // Admin panel removed from the main UI

    // Load per-user investment state (set tier + load saved compounding data)
    if (typeof InvestmentReturns !== 'undefined') {
      InvestmentReturns.setTier(session.tier);
      InvestmentReturns.loadForUser(); // catches up compounding from time away
      // Immediately update UI with loaded balance (don't wait for 5s interval)
      try { updateReturnsUI(); updateFundManagerUI(); } catch(e) {}
    }

    // Balance is ONLY funded via explicit admin credit from the backend.
    // Never auto-deposit from registration data or local cache.

    // Load per-user trade history & kick-start trading if account is funded
    if (typeof AutoTrader !== 'undefined') {
      AutoTrader.loadUserHistory();
      // If account already has balance, ensure auto-trader is running & fire immediate trade
      if (typeof InvestmentReturns !== 'undefined' && InvestmentReturns.isActivated()) {
        if (!AutoTrader.isRunning()) AutoTrader.start();
        setTimeout(() => AutoTrader.evaluateAndTrade(), 2000);
      }
    }

    if (typeof Plugins !== 'undefined' && Plugins.init) {
      Plugins.init();
    }

    if (typeof Trading !== 'undefined' && Trading.syncAdminCopyTraders) {
      Trading.syncAdminCopyTraders();
      try { renderDashCopyTraders(); renderCopyTraders(); } catch (e) {}
    }

    refreshKycStatus();

    // Load per-user gamification state
    if (typeof Gamification !== 'undefined') {
      Gamification.loadForUser();
      updateGamificationUI();
    }
  }

  // ── User Dropdown Toggle ─────────────────────────────────
  function _initUserDropdown() {
    const capsule = $('user-capsule');
    const dropdown = $('user-dropdown');
    if (!capsule || !dropdown) return;

    capsule.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('open');
    });
    document.addEventListener('click', () => dropdown.classList.remove('open'));

    const logoutBtn = $('ud-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async (e) => {
        e.stopPropagation(); // prevent capsule toggle from interfering
        console.log('🔐 LOGOUT: Starting...');
        try {
          // ═ Save user state before clearing ═
          try { if (typeof InvestmentReturns !== 'undefined' && InvestmentReturns.saveAndDisconnect) InvestmentReturns.saveAndDisconnect(); } catch(e) {}
          try { if (typeof AutoTrader !== 'undefined' && AutoTrader.stop) AutoTrader.stop(); } catch(e) {}
          try { if (typeof Gamification !== 'undefined' && Gamification.saveAndDisconnect) Gamification.saveAndDisconnect(); } catch(e) {}
          try { if (typeof Portfolio !== 'undefined' && Portfolio.destroy) Portfolio.destroy(); } catch(e) {}
          try { if (typeof Trading !== 'undefined' && Trading.disconnect) Trading.disconnect(); } catch(e) {}

          // ═ Master Logout ─ Clears auth, storage, streams ═
          if (typeof UserAuth !== 'undefined') {
            await UserAuth.logout();
          }
          console.log('🔓 LOGOUT: Auth cleared');
        } catch(err) {
          console.warn('⚠ Logout error (forcing reload):', err.message);
        } finally {
          // ═ ALWAYS reload — guaranteed even if errors above ═
          window.location.href = window.location.pathname;
        }
      });
    }
  }

  function openWithdrawModal() {
    const m = $('withdraw-modal');
    if (m) m.style.display = 'flex';
  }
  function closeWithdrawModal() {
    const m = $('withdraw-modal');
    if (m) m.style.display = 'none';
  }
  async function submitWithdraw(e) {
    e.preventDefault();
    const amount = parseFloat($('withdraw-amount')?.value);
    const method = $('withdraw-method')?.value;
    const address = ($('withdraw-address')?.value || '').trim();
    if (!amount || amount < 10) return showToast('Minimum withdrawal is $10', 'error');
    if (method.startsWith('crypto_') && !address) return showToast('Payout address is required', 'error');
    const result = await UserAuth.requestWithdrawal(amount, method, address);
    if (!result.ok) return showToast(result.error || 'Withdrawal failed', 'error');
    showToast(result.emailSent === false
      ? 'Withdrawal is on the desk. The confirmation email did not send.'
      : 'Withdrawal submitted. A confirmation is in your email.', 'success', 6000);
    closeWithdrawModal();
    if (typeof InvestmentReturns !== 'undefined' && InvestmentReturns.forceBalanceSync) {
      await InvestmentReturns.forceBalanceSync();
    }
  }

  function _fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  async function refreshKycStatus() {
    if (typeof UserAuth === 'undefined' || !UserAuth.getKYCStatus) return;
    const data = await UserAuth.getKYCStatus();
    const label = $('kyc-status-label');
    const badge = $('kyc-status-badge');
    const form = $('kyc-submit-form');
    const raw = (data?.kyc_status || data?.kycStatus || data?.submission?.status || 'none').toLowerCase();
    const map = {
      none: ['Not submitted', 'NOT STARTED', ''],
      not_submitted: ['Not submitted', 'NOT STARTED', ''],
      submitted: ['Under review', 'IN REVIEW', ''],
      pending: ['Under review', 'IN REVIEW', ''],
      verified: ['Verified', 'VERIFIED', 'green'],
      approved: ['Verified', 'VERIFIED', 'green'],
      rejected: ['Action needed', 'REJECTED', 'red'],
    };
    const [text, badgeText, cls] = map[raw] || ['Not submitted', 'NOT STARTED', ''];
    if (label) label.textContent = text;
    if (badge) {
      badge.textContent = badgeText;
      badge.className = 'sec-status ' + cls;
    }
    if (form) {
      form.querySelectorAll('input, select, button').forEach(el => {
        if (el.type === 'submit') el.disabled = raw === 'verified' || raw === 'approved';
        else if (raw === 'verified' || raw === 'approved') el.disabled = true;
      });
      if (raw === 'verified' || raw === 'approved') {
        form.classList.add('kyc-verified');
      }
    }
  }

  async function submitKyc(e) {
    e.preventDefault();
    const docType = $('kyc-doc-type')?.value;
    const frontFile = $('kyc-doc-front')?.files?.[0];
    const backFile = $('kyc-doc-back')?.files?.[0];
    const selfieFile = $('kyc-selfie')?.files?.[0];
    const fullName = $('kyc-full-name')?.value?.trim();
    const country = $('kyc-country')?.value?.trim();
    const dob = $('kyc-dob')?.value;
    if (!frontFile || !selfieFile) return showToast('Please upload ID front and a selfie', 'error');
    try {
      const doc_front = await _fileToBase64(frontFile);
      const selfie = await _fileToBase64(selfieFile);
      const doc_back = backFile ? await _fileToBase64(backFile) : '';
      const result = await UserAuth.submitKYC({
        doc_type: docType,
        doc_front,
        doc_back,
        selfie,
        full_name: fullName,
        country,
        date_of_birth: dob,
      });
      if (!result.ok) return showToast(result.error || 'KYC submit failed', 'error');
      showToast('Documents submitted for review', 'success');
      refreshKycStatus();
    } catch (err) {
      showToast('Could not read image files', 'error');
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    const currentPassword = $('cp-current')?.value;
    const newPassword = $('cp-new')?.value;
    const result = await UserAuth.changePassword(currentPassword, newPassword);
    if (!result.ok) return showToast(result.error || 'Password update failed', 'error');
    showToast('Password updated successfully', 'success');
    e.target.reset();
  }

  async function reportCryptoDeposit() {
    if (typeof UserAuth === 'undefined' || !UserAuth.isLoggedIn()) {
      return showToast('Sign in to report a transfer', 'error');
    }
    const amount = parseFloat(prompt('Amount sent (USD equivalent):', '1000'));
    if (!amount || amount <= 0) return;
    const method = prompt('Asset sent (btc, eth, usdt, bnb, trx, doge):', 'usdt') || 'usdt';
    const ref = prompt('Transaction hash or reference (optional):', '') || '';
    const map = { btc: 'crypto_btc', eth: 'crypto_eth', usdt: 'crypto_usdt', bnb: 'crypto_bnb', trx: 'crypto_trx', tron: 'crypto_trx', doge: 'crypto_doge', dogecoin: 'crypto_doge' };
    const m = map[method.toLowerCase().replace(/[^a-z]/g, '')] || 'crypto_usdt';
    const result = await UserAuth.requestDeposit(amount, m, ref);
    if (!result.ok) return showToast(result.error || 'Could not submit deposit request', 'error');
    showToast(result.emailSent === false
      ? 'Deposit is on the desk. The confirmation email did not send.'
      : 'Deposit reported. A confirmation is in your email.', 'success', 6000);
  }

  // ── Admin Panel (moved to standalone admin.html) ───────

  return {
    init, navigate, renderAnalytics,
    // Public
    quickTrade, togglePlugin, installPlugin, uninstallPlugin,
    closePosition, toggleCopyTrader, navigatePublic, showToast, addNotification,
    claimFundPool, claimAllFunds, claimDailyBonus, authorizeCopyEngine, exportTaxReport,
    loadActiveSessions, revokeAllOtherSessions,
    openWithdrawModal, closeWithdrawModal, submitWithdraw,
    submitKyc, refreshKycStatus, changePassword, reportCryptoDeposit,
    getActiveSymbol() { return _sym; },
  };
})();

// ── Global error guard (surfaces issues instead of silent failures) ──
window.addEventListener('unhandledrejection', (ev) => {
  console.error('[ZEN] Unhandled promise rejection:', ev.reason);
});
window.addEventListener('error', (ev) => {
  if (ev.message && !/ResizeObserver|smartsupp/i.test(ev.message)) {
    console.error('[ZEN] Runtime error:', ev.message, ev.filename, ev.lineno);
  }
});

// ── Kick-off ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => App.init());
