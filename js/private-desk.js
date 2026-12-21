(function () {
  const params = new URLSearchParams(location.search);
  const broker = params.get('broker') || 'zen-assets';
  const preview = params.get('preview') === '1';
  const api = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ? 'http://localhost:4000/api'
    : 'https://zen-assets-backend.onrender.com/api';

  const PLANS = [
    { id: 'zen-starter-gold', name: 'Starter', duration_months: 2, example_target: 50000, featured: 1, documentation: 'Target profit 50,000.' },
    { id: 'zen-gold-growth', name: 'Growth', duration_months: 4, example_target: 200000, featured: 1, documentation: 'Target profit 200,000.' },
    { id: 'zen-gold-elite', name: 'Elite', duration_months: 6, example_target: 560000, featured: 1, documentation: 'Target profit 560,000.' },
    { id: 'zen-gold-prestige', name: 'Prestige', duration_months: 8, example_target: null, featured: 0, documentation: 'Custom profit model.' },
    { id: 'zen-gold-legacy', name: 'Legacy', duration_months: 12, example_target: null, featured: 0, documentation: 'Custom profit model.' },
  ];

  function money(value, currency) {
    if (value == null || value === '') return 'Custom profit model';
    return Number(value).toLocaleString('en-US', { style: 'currency', currency: currency || 'USD' });
  }

  function token() {
    return localStorage.getItem('zen_token') || sessionStorage.getItem('zen_token') || '';
  }

  async function getJson(path, options) {
    const headers = { 'Content-Type': 'application/json' };
    if (options && options.auth) headers.Authorization = 'Bearer ' + token();
    const res = await fetch(api + path, {
      method: (options && options.method) || 'GET',
      headers,
      body: options && options.body ? JSON.stringify(options.body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  function applyBrand(brand, demo) {
    if (!brand) return;
    const name = document.getElementById('desk-name');
    const mark = document.getElementById('desk-mark');
    const headline = document.getElementById('desk-headline');
    const support = document.getElementById('desk-support');
    const primary = document.getElementById('desk-cta-primary');
    const secondary = document.getElementById('desk-cta-secondary');
    if (name && brand.name) name.textContent = brand.name;
    if (mark && brand.logoText && !mark.hidden) mark.textContent = brand.logoText;
    if (headline && brand.heroHeadline) headline.textContent = brand.heroHeadline;
    if (support && brand.heroSupport) support.textContent = brand.heroSupport;
    if (primary && brand.primaryCta) primary.textContent = brand.primaryCta;
    if (secondary && brand.secondaryCta) secondary.textContent = brand.secondaryCta;
    document.documentElement.style.setProperty('--desk-blue', '#0052FF');
    const banner = document.getElementById('desk-demo');
    if (banner) banner.hidden = !demo;
  }

  function earnFigure(plan, currency) {
    if (plan.example_target != null && plan.example_target !== '') return money(plan.example_target, currency);
    return 'Custom profit model';
  }

  function planReadMore(plan, currency) {
    if (plan.example_target != null && plan.example_target !== '' && plan.duration_months) {
      const profit = Number(plan.example_target).toLocaleString('en-US', { style: 'currency', currency: currency || 'USD', maximumFractionDigits: 0 });
      return plan.name + ' earns a target profit of ' + profit + ' in ' + plan.duration_months + ' months. Currency is USD.';
    }
    return plan.name + ' uses a custom profit model. Duration ' + (plan.duration_months ? plan.duration_months + ' months' : 'set with the desk') + '. Currency is USD.';
  }

  function plateClass(index) {
    return 'desk-plan desk-plan-' + ((index % 5) + 1);
  }

  function renderPlans(plans, currency) {
    const featured = document.getElementById('desk-featured');
    const calc = document.getElementById('desk-calc-plan');
    const open = document.getElementById('desk-open-plan');
    const reg = document.getElementById('reg-plan');
    if (!featured) return;
    featured.innerHTML = plans.map((plan, index) => (
      '<article class="' + plateClass(index) + '">' +
        '<span class="desk-plan-index">0' + (index + 1) + '</span>' +
        '<p class="desk-plan-duration">' + (plan.duration_months ? plan.duration_months + ' months' : 'Duration set with the desk') + '</p>' +
        '<h3>' + plan.name + '</h3>' +
        '<p class="desk-plan-earn-label">' + (plan.example_target != null && plan.example_target !== '' ? 'Target profit' : 'Profit model') + '</p>' +
        '<strong>' + earnFigure(plan, currency) + '</strong>' +
        '<button type="button" class="desk-plan-choose" data-plan="' + plan.id + '">Choose</button>' +
        '<button type="button" class="desk-plan-more" data-plan-more>Read more</button>' +
        '<p class="desk-plan-more-body" hidden>' + planReadMore(plan, currency) + '</p>' +
      '</article>'
    )).join('');
    featured.querySelectorAll('[data-plan]').forEach((btn) => {
      btn.addEventListener('click', () => choosePlan(btn.getAttribute('data-plan')));
    });
    featured.querySelectorAll('[data-plan-more]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const body = btn.parentElement && btn.parentElement.querySelector('.desk-plan-more-body');
        if (!body) return;
        const open = !body.hidden;
        body.hidden = open;
        btn.textContent = open ? 'Read more' : 'Show less';
      });
    });
    const options = plans.map((plan) => '<option value="' + plan.id + '">' + plan.name + '</option>').join('');
    if (calc) calc.innerHTML = options;
    if (open) open.innerHTML = options;
    if (reg && plans.length) {
      const current = reg.value;
      reg.innerHTML = plans.map((plan) => {
        const shortId = String(plan.id).replace(/^zen-/, '');
        return '<option value="' + shortId + '" data-tier="gold">' + plan.name + ' — ' + (plan.duration_months ? plan.duration_months + ' months' : 'Duration set with the desk') + '</option>';
      }).join('');
      if ([].some.call(reg.options, (opt) => opt.value === current)) reg.value = current;
    }
  }

  function choosePlan(planId) {
    const select = document.getElementById('desk-calc-plan');
    if (select) select.value = planId;
    const calcBox = document.getElementById('desk-calc');
    const screen = document.getElementById('login-screen');
    if (screen && calcBox) screen.scrollTop += calcBox.getBoundingClientRect().top - 84;
    else if (calcBox) calcBox.scrollIntoView({ behavior: 'smooth' });
  }

  function bindFaq() {
    document.querySelectorAll('#lp-faq .faq-question').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        if (!item) return;
        const open = item.classList.contains('is-open');
        document.querySelectorAll('#lp-faq .faq-item').forEach((row) => row.classList.remove('is-open'));
        if (!open) item.classList.add('is-open');
      });
    });
  }

  function localQuote(planId, amount) {
    const plan = PLANS.find((item) => item.id === planId) || PLANS[0];
    const capital = Number(amount);
    const fees = 0;
    if (plan.example_target != null) {
      return {
        capital,
        currency: 'USD',
        durationMonths: plan.duration_months,
        projectedProfit: plan.example_target,
        fees,
        maturityValue: capital + plan.example_target - fees,
        message: plan.name + ' earns a target profit of ' + money(plan.example_target, 'USD') + ' over ' + plan.duration_months + ' months.',
      };
    }
    return {
      capital,
      currency: 'USD',
      durationMonths: plan.duration_months,
      projectedProfit: null,
      fees,
      maturityValue: null,
      message: 'Custom profit model.',
    };
  }

  function paintQuote(result) {
    document.getElementById('q-capital').textContent = money(result.capital, result.currency);
    document.getElementById('q-duration').textContent = result.durationMonths ? result.durationMonths + ' months' : 'Set with the desk';
    document.getElementById('q-profit').textContent = result.projectedProfit == null ? 'Custom profit model' : money(result.projectedProfit, result.currency);
    document.getElementById('q-fees').textContent = money(result.fees == null ? 0 : result.fees, result.currency);
    document.getElementById('q-maturity').textContent = result.maturityValue == null ? 'Custom profit model' : money(result.maturityValue, result.currency);
    document.getElementById('q-note').textContent = result.message || '';
  }

  function bindCalculator() {
    const form = document.getElementById('desk-calc-form');
    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const box = document.getElementById('desk-quote');
      const planId = document.getElementById('desk-calc-plan').value;
      const amount = Number(document.getElementById('desk-calc-amount').value);
      try {
        const result = await getJson('/platform/public/calculate', {
          method: 'POST',
          body: { broker, planId, amount },
        });
        paintQuote(result);
        box.hidden = false;
      } catch (err) {
        paintQuote(localQuote(planId, amount));
        box.hidden = false;
      }
    });
  }

  function remaining(maturity) {
    if (!maturity) return 'Starts after funding is confirmed';
    const ms = new Date(maturity).getTime() - Date.now();
    if (ms <= 0) return 'Matured';
    const days = Math.ceil(ms / 86400000);
    return days + ' days remaining';
  }

  function progress(item) {
    if (!item.start_at || !item.maturity_at) return 8;
    const start = new Date(item.start_at).getTime();
    const end = new Date(item.maturity_at).getTime();
    const pct = ((Date.now() - start) / (end - start)) * 100;
    return Math.max(4, Math.min(100, pct));
  }

  function statusKey(status) {
    return String(status || '').toLowerCase().replace(/\s+/g, '_');
  }

  function paintNext(data, wallet) {
    const title = document.getElementById('desk-next-title');
    const copy = document.getElementById('desk-next-copy');
    const action = document.getElementById('desk-next-action');
    if (!title || !copy || !action) return;
    const rows = data.investments || [];
    const pending = rows.filter((item) => statusKey(item.status).indexOf('pending') !== -1);
    const matured = rows.filter((item) => statusKey(item.status).indexOf('mature') !== -1);
    document.querySelectorAll('#desk-account .desk-account-path li').forEach((item) => item.classList.remove('is-on'));
    let step = 'pay';
    if (pending.length) {
      title.textContent = 'Pay';
      copy.textContent = 'An investment stays pending until the desk confirms the funds. A payment notice from the browser does not activate it.';
      action.textContent = 'Pay';
      action.dataset.act = 'pay';
    } else if (!rows.length) {
      title.textContent = 'Choose a plan and an amount.';
      copy.textContent = 'No investments yet. Open one below. It stays pending until funding is confirmed.';
      action.textContent = 'Open investment';
      action.dataset.act = 'open';
    } else if (matured.length) {
      title.textContent = 'Withdraw';
      copy.textContent = Number(wallet && wallet.balance) > 0
        ? 'Eligible funds can be requested from the account. Withdrawals are reviewed before they are released, and each request is recorded.'
        : 'Eligible funds leave after review.';
      action.textContent = 'Withdraw';
      action.dataset.act = 'withdraw';
      step = 'withdraw';
    } else {
      title.textContent = 'Track';
      copy.textContent = 'See status, dates, and time remaining.';
      action.textContent = 'Track';
      action.dataset.act = 'track';
      step = 'track';
    }
    const on = document.querySelector('#desk-account .desk-account-path li[data-step="' + step + '"]');
    if (on) on.classList.add('is-on');
  }

  function renderInvest(item) {
    const status = String(item.status || '').replace(/_/g, ' ');
    const key = statusKey(item.status);
    const tone = key.indexOf('pending') !== -1 ? ' is-pending' : key.indexOf('mature') !== -1 ? ' is-matured' : key.indexOf('active') !== -1 ? ' is-active' : '';
    return (
      '<article class="desk-invest">' +
        '<div class="desk-invest-top"><h3>' + item.plan_name + '</h3><span class="desk-status' + tone + '">' + status + '</span></div>' +
        '<p class="desk-invest-amount">' + money(item.amount, item.currency) + '</p>' +
        '<dl>' +
          '<div><dt>Target profit</dt><dd>' + money(item.projected_profit, item.currency) + '</dd></div>' +
          '<div><dt>Start</dt><dd>' + (item.start_at ? new Date(item.start_at).toLocaleDateString() : 'Not started') + '</dd></div>' +
          '<div><dt>Maturity</dt><dd>' + (item.maturity_at ? new Date(item.maturity_at).toLocaleDateString() : 'Maturity after activation') + '</dd></div>' +
          '<div><dt>Status</dt><dd>' + status + '</dd></div>' +
        '</dl>' +
        '<p class="desk-invest-remain">' + remaining(item.maturity_at) + '</p>' +
        '<div class="desk-bar"><i style="width:' + progress(item) + '%"></i></div>' +
      '</article>'
    );
  }

  function paintPlaceholders() {
    const metrics = document.getElementById('desk-metrics');
    const cards = document.getElementById('desk-invest-cards');
    if (metrics && !metrics.children.length) {
      metrics.innerHTML = [
        ['Invested capital', '$0.00'],
        ['Target profit', '$0.00'],
        ['Earned returns', '$0.00'],
        ['Available balance', '$0.00'],
        ['Active investments', '0'],
        ['Matured investments', '0'],
      ].map((row) => '<div class="desk-metric"><span>' + row[0] + '</span><strong>' + row[1] + '</strong></div>').join('');
    }
    if (cards && !cards.children.length) {
      cards.innerHTML = '<p class="desk-empty">No investments yet. Open one below. It stays pending until funding is confirmed.</p>';
    }
  }

  async function loadAccount() {
    const metrics = document.getElementById('desk-metrics');
    paintPlaceholders();
    if (!metrics || !token()) return;
    try {
      const data = await getJson('/platform/investments', { auth: true });
      const wallet = await getJson('/wallet', { auth: true }).catch(() => ({ balance: 0 }));
      metrics.innerHTML = [
        ['Invested capital', money(data.investedCapital)],
        ['Target profit', money(data.projectedProfits)],
        ['Earned returns', money(data.realizedProfits)],
        ['Available balance', money(wallet.balance)],
        ['Active investments', String(data.active || 0)],
        ['Matured investments', String(data.matured || 0)],
      ].map((row) => '<div class="desk-metric"><span>' + row[0] + '</span><strong>' + row[1] + '</strong></div>').join('');
      countMetrics(metrics);
      const cards = document.getElementById('desk-invest-cards');
      const rows = data.investments || [];
      cards.innerHTML = rows.length
        ? rows.map(renderInvest).join('')
        : '<p class="desk-empty">No investments yet. Open one below. It stays pending until funding is confirmed.</p>';
      paintNext(data, wallet);
    } catch (err) {
      const note = document.getElementById('desk-account-note');
      if (note) note.textContent = err.message;
    }
  }

  function countMetrics(root) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.querySelectorAll('strong').forEach((node) => {
      const raw = node.textContent || '';
      const numeric = Number(String(raw).replace(/[^0-9.-]/g, ''));
      if (!isFinite(numeric) || numeric === 0) return;
      const moneyLike = raw.indexOf('$') !== -1;
      const start = performance.now();
      const duration = 520;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const value = numeric * (1 - Math.pow(1 - t, 3));
        node.textContent = moneyLike
          ? value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
          : String(Math.round(value));
        if (t < 1) requestAnimationFrame(tick);
        else node.textContent = raw;
      };
      requestAnimationFrame(tick);
    });
  }

  function bindReveal() {
    const screen = document.getElementById('login-screen');
    const nodes = document.querySelectorAll('#login-screen .desk-hero, #login-screen .desk-section, #login-screen .desk-faq, #login-screen .desk-foot');
    nodes.forEach((node) => node.classList.add('desk-reveal'));
    if (!('IntersectionObserver' in window) || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      nodes.forEach((node) => node.classList.add('is-in'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    }, { root: screen || null, threshold: 0.12 });
    nodes.forEach((node) => observer.observe(node));
  }

  function bindNext() {
    const action = document.getElementById('desk-next-action');
    if (!action) return;
    action.addEventListener('click', () => {
      const act = action.dataset.act || 'open';
      if (act === 'pay' && typeof App !== 'undefined' && typeof App.navigate === 'function') {
        App.navigate('buy-crypto');
        return;
      }
      if (act === 'withdraw' && typeof App !== 'undefined' && typeof App.openWithdrawModal === 'function') {
        App.openWithdrawModal();
        return;
      }
      if (act === 'track') {
        const cards = document.getElementById('desk-invest-cards');
        if (cards) cards.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const amount = document.getElementById('desk-open-amount');
      if (amount) {
        amount.focus();
        amount.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  function bindBeginEarn() {
    document.querySelectorAll('[data-begin-earn]').forEach((el) => {
      el.addEventListener('click', () => {
        if (typeof AuthManager !== 'undefined' && typeof AuthManager.switchView === 'function') {
          AuthManager.switchView('login');
        }
      });
    });
  }

  function bindVaultTilt() {
    const stage = document.querySelector('#login-screen .vault-stage');
    if (!stage || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const art = stage.closest('.desk-hero-art') || stage;
    art.addEventListener('pointermove', (event) => {
      const box = art.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      stage.style.setProperty('--tilt-x', (10 + y * -12).toFixed(2) + 'deg');
      stage.style.setProperty('--tilt-y', (-18 + x * 16).toFixed(2) + 'deg');
      stage.style.setProperty('--shine-x', ((x + 0.5) * 100).toFixed(1) + '%');
    });
    art.addEventListener('pointerleave', () => {
      stage.style.setProperty('--tilt-x', '10deg');
      stage.style.setProperty('--tilt-y', '-18deg');
      stage.style.setProperty('--shine-x', '28%');
    });
  }

  function bindLearnMore() {
    document.querySelectorAll('[data-learn-more]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.learn-card');
        if (!card) return;
        const open = card.classList.toggle('is-open');
        btn.textContent = open ? 'Show less' : 'Read more';
      });
    });
  }

  async function copyText(value) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch (err) { /* fall through */ }
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '0';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    area.remove();
    return ok;
  }

  function bindWalletCopy() {
    document.querySelectorAll('.wallet-copy-btn').forEach((btn) => {
      btn.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const value = btn.getAttribute('data-copy') || '';
        const ok = await copyText(value);
        if (ok) {
          btn.textContent = 'Copied';
          setTimeout(() => { btn.textContent = 'Copy'; }, 1400);
          return;
        }
        const code = btn.parentElement && btn.parentElement.querySelector('code');
        if (code) {
          const range = document.createRange();
          range.selectNodeContents(code);
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(range);
          }
        }
        btn.textContent = 'Copy';
      });
    });
  }

  const MARKETS = [
    { id: 'BTC', name: 'Bitcoin', pair: 'BTCUSDT', mark: '₿' },
    { id: 'ETH', name: 'Ethereum', pair: 'ETHUSDT', mark: 'Ξ' },
    { id: 'USDT', name: 'Tether', pair: null, mark: '₮', stable: true },
    { id: 'BNB', name: 'BNB', pair: 'BNBUSDT', mark: 'B' },
    { id: 'SOL', name: 'Solana', pair: 'SOLUSDT', mark: 'S' },
    { id: 'XRP', name: 'XRP', pair: 'XRPUSDT', mark: 'X' },
    { id: 'DOGE', name: 'Dogecoin', pair: 'DOGEUSDT', mark: 'D' },
  ];

  let chainTab = 'tradable';
  let chainRows = [];
  const chainTape = [];

  function formatPrice(value) {
    const n = Number(value);
    if (!isFinite(n)) return '—';
    if (n >= 1000) return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    if (n >= 1) return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 4, maximumFractionDigits: 4 });
  }

  function paintChain() {
    const list = document.getElementById('chain-list');
    const tape = document.getElementById('chain-tape');
    if (!list) return;
    const rows = chainTab === 'gainers'
      ? chainRows.slice().sort((a, b) => (b.change || -999) - (a.change || -999))
      : chainRows;
    list.innerHTML = rows.map((row) => {
      const up = row.change > 0;
      const down = row.change < 0;
      const chg = row.change == null ? '—' : ((up ? '+' : '') + row.change.toFixed(2) + '%');
      return (
        '<button type="button" class="chain-row" data-begin-earn role="listitem">' +
          '<span class="chain-mark"><img src="assets/coins/' + String(row.id).toLowerCase() + '.svg" alt="" width="48" height="48" /></span>' +
          '<span class="chain-name"><strong>' + row.name + '</strong><em>' + row.id + '</em></span>' +
          '<span class="chain-price">' + formatPrice(row.price) + '</span>' +
          '<span class="chain-chg' + (up ? ' is-up' : down ? ' is-down' : '') + '">' + chg + '</span>' +
        '</button>'
      );
    }).join('') || '<p class="chain-empty">Live prices load when the market feed is available. Currency is USD.</p>';
    list.querySelectorAll('[data-begin-earn]').forEach((el) => {
      el.addEventListener('click', () => {
        if (typeof AuthManager !== 'undefined' && typeof AuthManager.switchView === 'function') {
          AuthManager.switchView('login');
        }
      });
    });
    if (tape) {
      tape.innerHTML = '<div class="chain-tape-run">' + chainTape.map((item) => (
        '<span class="chain-print' + (item.up ? ' is-up' : item.down ? ' is-down' : '') + '">' +
          item.id + ' ' + formatPrice(item.price) +
        '</span>'
      )).join('') + '</div>';
    }
  }

  function bindChainTabs() {
    document.querySelectorAll('[data-chain-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        chainTab = btn.getAttribute('data-chain-tab') || 'tradable';
        document.querySelectorAll('[data-chain-tab]').forEach((tab) => {
          const on = tab === btn;
          tab.classList.toggle('is-active', on);
          tab.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        paintChain();
      });
    });
  }

  async function loadChain() {
    const pairs = MARKETS.filter((item) => item.pair).map((item) => item.pair);
    const url = 'https://data-api.binance.vision/api/v3/ticker/24hr?symbols=' + encodeURIComponent(JSON.stringify(pairs));
    try {
      const res = await fetch(url);
      const data = await res.json();
      const byPair = {};
      (Array.isArray(data) ? data : []).forEach((row) => { byPair[row.symbol] = row; });
      chainRows = MARKETS.map((item) => {
        if (item.stable) return { id: item.id, name: item.name, mark: item.mark, price: 1, change: 0 };
        const tick = byPair[item.pair];
        return {
          id: item.id,
          name: item.name,
          mark: item.mark,
          price: tick ? Number(tick.lastPrice) : null,
          change: tick ? Number(tick.priceChangePercent) : null,
        };
      });
      chainRows.forEach((row) => {
        if (row.price == null) return;
        chainTape.unshift({ id: row.id, price: row.price, up: row.change > 0, down: row.change < 0 });
      });
      while (chainTape.length > 16) chainTape.pop();
      paintChain();
    } catch (err) {
      if (!chainRows.length) {
        chainRows = MARKETS.map((item) => ({ id: item.id, name: item.name, mark: item.mark, price: item.stable ? 1 : null, change: item.stable ? 0 : null }));
        paintChain();
      }
    }
  }

  function bindOpen() {
    const form = document.getElementById('desk-open-form');
    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const note = document.getElementById('desk-account-note');
      try {
        const result = await getJson('/platform/investments', {
          method: 'POST',
          auth: true,
          body: {
            planId: document.getElementById('desk-open-plan').value,
            amount: Number(document.getElementById('desk-open-amount').value),
          },
        });
        note.textContent = result.quote && result.quote.message ? result.quote.message : 'Investment recorded as pending.';
        loadAccount();
      } catch (err) {
        note.textContent = err.message;
      }
    });
  }

  async function boot() {
    renderPlans(PLANS, 'USD');
    try {
      const data = await getJson('/platform/public/broker?broker=' + encodeURIComponent(broker) + (preview ? '&preview=1' : ''));
      applyBrand(data.brand, data.demo);
      if (data.plans && data.plans.length) renderPlans(data.plans, data.broker.currency);
    } catch (err) {
      const note = document.getElementById('desk-plan-note');
      if (note) note.textContent = 'Each plan states the duration and the return you earn. Currency is USD.';
    }
    bindCalculator();
    bindFaq();
    bindReveal();
    bindBeginEarn();
    bindVaultTilt();
    bindLearnMore();
    bindWalletCopy();
    bindChainTabs();
    loadChain();
    setInterval(loadChain, 12000);
    bindOpen();
    bindNext();
    paintPlaceholders();
    loadAccount();
    setInterval(loadAccount, 30000);
    const app = document.getElementById('app');
    if (app) {
      const watch = new MutationObserver(() => {
        if (app.classList.contains('app-visible')) loadAccount();
      });
      watch.observe(app, { attributes: true, attributeFilter: ['class'] });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
