(function () {
  const params = new URLSearchParams(location.search);
  const broker = params.get('broker') || 'zen-assets';
  const preview = params.get('preview') === '1';
  const api = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
    ? 'http://localhost:4000/api'
    : 'https://zen-assets-backend.onrender.com/api';
  let accountPending = false;
  let accountLoading = false;
  let lastAccount = null;
  let lastMetricKey = '';

  const PLANS = [
    { id: 'zen-gold-access', name: 'Access', duration_months: 1, example_target: 25000, featured: 1, documentation: 'Target profit 25,000.' },
    { id: 'zen-starter-gold', name: 'Starter', duration_months: 2, example_target: 50000, featured: 1, documentation: 'Target profit 50,000.' },
    { id: 'zen-gold-growth', name: 'Growth', duration_months: 4, example_target: 200000, featured: 1, documentation: 'Target profit 200,000.' },
    { id: 'zen-gold-elite', name: 'Elite', duration_months: 6, example_target: 560000, featured: 1, documentation: 'Target profit 560,000.' },
    { id: 'zen-gold-reserve', name: 'Reserve', duration_months: null, duration_label: 'Institutional range', target_min: 1000000, target_max: 5000000, featured: 1, documentation: 'Target profit from 1,000,000 to 5,000,000.' },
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
    if (support && brand.heroSupport) {
      support.textContent = /zen assets/i.test(brand.heroSupport)
        ? brand.heroSupport
        : 'Zen Assets is a private investment account at zenassets.tech. ' + brand.heroSupport + ' Currency is USD.';
    }
    if (primary && brand.primaryCta) primary.textContent = brand.primaryCta;
    if (secondary && brand.secondaryCta) secondary.textContent = brand.secondaryCta;
    document.documentElement.style.setProperty('--desk-blue', '#0052FF');
    const banner = document.getElementById('desk-demo');
    if (banner) banner.hidden = !demo;
  }

  function termText(plan) {
    if (plan.duration_label) return plan.duration_label;
    if (plan.duration_months === 1) return '1 month';
    if (plan.duration_months) return plan.duration_months + ' months';
    return 'Duration set with the desk';
  }

  function hasTarget(plan) {
    return plan.example_target != null && plan.example_target !== '';
  }

  function hasBand(plan) {
    return plan.target_min != null && plan.target_max != null;
  }

  function earnFigure(plan, currency) {
    if (hasBand(plan)) return money(plan.target_min, currency) + ' – ' + money(plan.target_max, currency);
    if (hasTarget(plan)) return money(plan.example_target, currency);
    return 'Custom profit model';
  }

  function planReadMore(plan, currency) {
    if (hasBand(plan)) {
      return plan.name + ' earns a target profit from ' + money(plan.target_min, currency) + ' to ' + money(plan.target_max, currency) + '. Currency is USD.';
    }
    if (hasTarget(plan) && plan.duration_months) {
      const profit = Number(plan.example_target).toLocaleString('en-US', { style: 'currency', currency: currency || 'USD', maximumFractionDigits: 0 });
      return plan.name + ' earns a target profit of ' + profit + ' in ' + termText(plan) + '. Currency is USD.';
    }
    return plan.name + ' uses a custom profit model. Duration ' + termText(plan) + '. Currency is USD.';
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
        '<p class="desk-plan-duration">' + termText(plan) + '</p>' +
        '<h3>' + plan.name + '</h3>' +
        '<p class="desk-plan-earn-label">' + (hasTarget(plan) || hasBand(plan) ? 'Target profit' : 'Profit model') + '</p>' +
        '<strong>' + earnFigure(plan, currency) + '</strong>' +
        (hasBand(plan) ? '<p class="desk-plan-span">From ' + money(plan.target_min, currency) + ' to ' + money(plan.target_max, currency) + '.</p>' : '') +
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
    const options = plans.map((plan) => '<option value="' + plan.id + '">' + plan.name + ' — ' + termText(plan) + '</option>').join('');
    if (calc) calc.innerHTML = options;
    const times = document.getElementById('desk-calc-times');
    if (times) {
      times.innerHTML = plans.map((plan, index) => (
        '<button type="button" class="desk-time' + (index === 0 ? ' is-on' : '') + '" data-time="' + plan.id + '">' +
          '<b>' + termText(plan) + '</b><span>' + plan.name + '</span>' +
        '</button>'
      )).join('');
      times.querySelectorAll('[data-time]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (calc) calc.value = btn.getAttribute('data-time');
          times.querySelectorAll('[data-time]').forEach((item) => item.classList.toggle('is-on', item === btn));
          showQuote();
        });
      });
    }
    if (open) open.innerHTML = options;
    if (reg && plans.length) {
      const current = reg.value;
      reg.innerHTML = plans.map((plan) => {
        const shortId = String(plan.id).replace(/^zen-/, '');
        return '<option value="' + shortId + '" data-tier="gold">' + plan.name + ' — ' + termText(plan) + '</option>';
      }).join('');
      if ([].some.call(reg.options, (opt) => opt.value === current)) reg.value = current;
    }
  }

  function choosePlan(planId) {
    const select = document.getElementById('desk-calc-plan');
    if (select) select.value = planId;
    document.querySelectorAll('#desk-calc-times [data-time]').forEach((item) => {
      item.classList.toggle('is-on', item.getAttribute('data-time') === planId);
    });
    showQuote();
    const shortId = String(planId || '').replace(/^zen-/, '');
    const reg = document.getElementById('reg-plan');
    if (reg && shortId) {
      reg.value = shortId;
      reg.dispatchEvent(new Event('change'));
    }
    if (typeof AuthManager !== 'undefined' && typeof AuthManager.switchView === 'function') {
      AuthManager.switchView('register');
    }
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
    const ready = Number.isFinite(capital) && capital > 0;
    const fees = 0;
    const base = {
      capital: ready ? capital : null,
      currency: 'USD',
      durationText: termText(plan),
      fees,
    };
    if (hasBand(plan)) {
      const low = money(plan.target_min, 'USD');
      const high = money(plan.target_max, 'USD');
      return Object.assign(base, {
        profitText: low + ' – ' + high,
        maturityText: ready ? money(capital + plan.target_min, 'USD') + ' – ' + money(capital + plan.target_max, 'USD') : '—',
        message: plan.name + ' earns a target profit from ' + low + ' to ' + high + ' for the time you chose.',
      });
    }
    if (hasTarget(plan)) {
      return Object.assign(base, {
        profitText: money(plan.example_target, 'USD'),
        maturityText: ready ? money(capital + plan.example_target - fees, 'USD') : '—',
        message: plan.name + ' earns a target profit of ' + money(plan.example_target, 'USD') + ' in ' + termText(plan) + '.',
      });
    }
    return Object.assign(base, {
      profitText: 'Custom profit model',
      maturityText: 'Custom profit model',
      message: plan.name + ' uses a custom profit model. Duration ' + termText(plan) + '.',
    });
  }

  function paintQuote(result) {
    document.getElementById('q-capital').textContent = result.capital == null ? '—' : money(result.capital, result.currency);
    document.getElementById('q-duration').textContent = result.durationText || (result.durationMonths ? (result.durationMonths === 1 ? '1 month' : result.durationMonths + ' months') : 'Set with the desk');
    document.getElementById('q-profit').textContent = result.profitText || (result.projectedProfit == null ? 'Custom profit model' : money(result.projectedProfit, result.currency));
    document.getElementById('q-fees').textContent = money(result.fees == null ? 0 : result.fees, result.currency || 'USD');
    document.getElementById('q-maturity').textContent = result.maturityText || (result.maturityValue == null ? 'Custom profit model' : money(result.maturityValue, result.currency));
    document.getElementById('q-note').textContent = result.message || '';
  }

  function showQuote() {
    const box = document.getElementById('desk-quote');
    const select = document.getElementById('desk-calc-plan');
    const amountInput = document.getElementById('desk-calc-amount');
    if (!box || !select || !amountInput) return;
    paintQuote(localQuote(select.value, Number(amountInput.value)));
    box.hidden = false;
  }

  function bindCalculator() {
    const form = document.getElementById('desk-calc-form');
    const amountInput = document.getElementById('desk-calc-amount');
    const select = document.getElementById('desk-calc-plan');
    if (!form) return;
    if (amountInput) amountInput.addEventListener('input', showQuote);
    if (select) {
      select.addEventListener('change', () => {
        document.querySelectorAll('#desk-calc-times [data-time]').forEach((item) => {
          item.classList.toggle('is-on', item.getAttribute('data-time') === select.value);
        });
        showQuote();
      });
    }
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      showQuote();
    });
    showQuote();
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
      title.textContent = 'Deposit';
      copy.textContent = '';
      action.textContent = 'Deposit';
      action.dataset.act = 'pay';
    } else if (!rows.length) {
      title.textContent = 'Open';
      copy.textContent = '';
      action.textContent = 'Open';
      action.dataset.act = 'open';
    } else if (matured.length) {
      title.textContent = 'Withdraw';
      copy.textContent = '';
      action.textContent = 'Withdraw';
      action.dataset.act = 'withdraw';
      step = 'withdraw';
    } else {
      const live = rows.find((item) => confirmedStatus(item.status)) || rows[0];
      title.textContent = live && live.plan_name ? live.plan_name : 'Active';
      copy.textContent = remaining(live && live.maturity_at);
      action.textContent = 'Open';
      action.dataset.act = 'open';
      step = 'earn';
    }
    const on = document.querySelector('#desk-account .desk-account-path li[data-step="' + step + '"]');
    if (on) on.classList.add('is-on');
  }

  function renderInvest(item) {
    const status = String(item.status || '').replace(/_/g, ' ');
    const key = statusKey(item.status);
    const tone = key.indexOf('pending') !== -1 ? ' is-pending' : key.indexOf('mature') !== -1 ? ' is-matured' : key.indexOf('active') !== -1 ? ' is-active' : '';
    const live = confirmedStatus(item.status);
    return (
      '<article class="desk-invest' + (live ? ' is-live' : '') + '">' +
        '<div class="desk-invest-top"><h3>' + item.plan_name + '</h3><span class="desk-status' + tone + '">' + status + '</span></div>' +
        '<p class="desk-invest-amount">' + money(item.amount, item.currency) + '</p>' +
        '<dl>' +
          '<div><dt>' + (live ? 'Target' : 'Target profit') + '</dt><dd>' + money(item.projected_profit, item.currency) + '</dd></div>' +
          '<div><dt>Start</dt><dd>' + (item.start_at ? new Date(item.start_at).toLocaleDateString() : 'Not started') + '</dd></div>' +
          '<div><dt>Maturity</dt><dd>' + (item.maturity_at ? new Date(item.maturity_at).toLocaleDateString() : 'Maturity after activation') + '</dd></div>' +
        '</dl>' +
        '<p class="desk-invest-remain">' + remaining(item.maturity_at) + '</p>' +
        '<div class="desk-bar"><i style="width:' + progress(item) + '%"></i></div>' +
      '</article>'
    );
  }

  function confirmedStatus(status) {
    const key = statusKey(status);
    return key === 'active' || key === 'matured' || key === 'under_review' || key === 'withdrawal_processing' || key === 'completed';
  }

  function sumAmount(rows) {
    return rows.reduce((total, row) => total + Number(row.amount || 0), 0);
  }

  function paintMetrics(rows) {
    const metrics = document.getElementById('desk-metrics');
    if (!metrics) return;
    metrics.innerHTML = rows.map((row) => {
      const pending = row[2] ? ' is-pending' : '';
      const hero = /available/i.test(row[0]) ? ' is-hero' : '';
      return '<div class="desk-metric' + pending + hero + '"><span>' + row[0] + '</span><strong>' + row[1] + '</strong></div>';
    }).join('');
  }

  function paintPlaceholders() {
    const metrics = document.getElementById('desk-metrics');
    const cards = document.getElementById('desk-invest-cards');
    if (metrics && !metrics.children.length) {
      paintMetrics([
        ['Available balance', '$0.00'],
        ['Invested', '$0.00'],
        ['Earned', '$0.00'],
      ]);
    }
    if (cards && !cards.children.length) {
      cards.innerHTML = '<p class="desk-empty">No investments yet.</p>';
    }
  }

  async function loadAccount() {
    const metrics = document.getElementById('desk-metrics');
    paintPlaceholders();
    if (!metrics || !token() || accountLoading) return;
    accountLoading = true;
    const note = document.getElementById('desk-account-note');
    try {
      let wallet = lastAccount && lastAccount.wallet;
      let walletOk = false;
      try {
        wallet = await getJson('/wallet', { auth: true });
        walletOk = true;
      } catch (walletErr) {
        if (note && !lastAccount) note.textContent = walletErr.message;
      }
      let data = lastAccount && lastAccount.data;
      let investOk = false;
      try {
        data = await getJson('/platform/investments', { auth: true });
        investOk = true;
      } catch (investErr) {
        if (note && !lastAccount) note.textContent = investErr.message;
      }
      if (!walletOk && !investOk) {
        if (!lastAccount && note && !note.textContent) note.textContent = 'Account figures could not be loaded.';
        return;
      }
      if (!walletOk && lastAccount) wallet = lastAccount.wallet;
      if (!investOk && lastAccount) data = lastAccount.data;
      if (!wallet) wallet = { balance: 0, pendingDeposits: 0 };
      if (!data) data = { investments: [], investedCapital: 0, pendingInvested: 0, projectedProfits: 0, realizedProfits: 0, active: 0, matured: 0 };
      if (!investOk && !lastAccount) {
        if (note) note.textContent = note.textContent || 'Investments could not be loaded.';
        return;
      }
      let pendingDeposit = wallet.pendingDeposits != null ? Number(wallet.pendingDeposits) : 0;
      if (wallet.pendingDeposits == null) {
        const history = await getJson('/wallet/transactions?type=deposit&limit=50', { auth: true }).catch(() => ({ transactions: [] }));
        pendingDeposit = (history.transactions || []).filter((tx) => tx.status === 'pending').reduce((sum, tx) => sum + Math.abs(Number(tx.amount) || 0), 0);
      }
      const rows = data.investments || [];
      const confirmed = rows.filter((item) => confirmedStatus(item.status));
      const pendingRows = rows.filter((item) => statusKey(item.status).indexOf('pending') !== -1);
      const invested = data.investedCapital != null && data.pendingInvested != null
        ? Number(data.investedCapital)
        : sumAmount(confirmed);
      const pendingInvested = data.pendingInvested != null ? Number(data.pendingInvested) : sumAmount(pendingRows);
      const target = data.projectedProfits != null
        ? Number(data.projectedProfits)
        : confirmed.filter((item) => item.projected_profit != null && item.status !== 'completed').reduce((sum, item) => sum + Number(item.projected_profit), 0);
      const live = confirmed.length > 0 && pendingRows.length === 0 && pendingDeposit <= 0;
      const account = document.getElementById('desk-account');
      if (account) account.classList.toggle('is-live', live);
      const introTitle = document.querySelector('#desk-account .desk-account-intro h2');
      const introLead = document.querySelector('#desk-account .desk-account-lead');
      if (introTitle) introTitle.textContent = live ? 'Your investments' : 'Invest, track, and withdraw';
      if (introLead) introLead.hidden = live;
      const metricRows = [
        ['Available balance', money(wallet.balance || 0)],
        ['Invested', money(invested)],
        ['Earned', money(data.realizedProfits || 0)],
      ];
      if (pendingInvested > 0) metricRows.push(['Pending', money(pendingInvested), true]);
      if (pendingDeposit > 0) metricRows.push(['Deposit pending', money(pendingDeposit), true]);
      if (live && target) metricRows.push(['Target', money(target)]);
      const metricKey = metricRows.map((row) => row[1] + (row[2] ? ':p' : '')).join('|');
      if (metricKey !== lastMetricKey) {
        paintMetrics(metricRows);
        lastMetricKey = metricKey;
      }
      const cards = document.getElementById('desk-invest-cards');
      if (investOk || !lastAccount) {
        cards.innerHTML = rows.length
          ? rows.map(renderInvest).join('')
          : '<p class="desk-empty">No investments yet.</p>';
      }
      paintNext(data, wallet);
      accountPending = pendingInvested > 0 || pendingDeposit > 0;
      lastAccount = { wallet: wallet, data: data };
      if (investOk && note && /could not be loaded|Too many requests|Request failed|Failed to fetch/i.test(note.textContent || '')) {
        note.textContent = '';
      }
    } catch (err) {
      if (note && !lastAccount) note.textContent = err.message;
    } finally {
      accountLoading = false;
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

  function runDeskAction(act) {
    if (act === 'pay' || act === 'deposit') {
      const panel = document.getElementById('desk-deposit-panel');
      const amount = document.getElementById('desk-deposit-amount');
      if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (amount) amount.focus();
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
  }

  function bindNext() {
    const action = document.getElementById('desk-next-action');
    if (action) {
      action.addEventListener('click', () => runDeskAction(action.dataset.act || 'open'));
    }
    document.querySelectorAll('#desk-account [data-desk-act]').forEach((btn) => {
      btn.addEventListener('click', () => runDeskAction(btn.getAttribute('data-desk-act')));
    });
  }

  function markKnownAccount() {
    try { localStorage.setItem('zen_known_account', '1'); } catch (err) {}
  }

  function hasKnownAccount() {
    try {
      if (localStorage.getItem('zen_known_account') === '1') return true;
      if (localStorage.getItem('zen_session') || sessionStorage.getItem('zen_session')) return true;
      if (localStorage.getItem('zen_remember_me') === '1') return true;
    } catch (err) {}
    return false;
  }

  function openAccountPath() {
    if (typeof AuthManager === 'undefined' || typeof AuthManager.switchView !== 'function') return;
    AuthManager.switchView(hasKnownAccount() ? 'login' : 'register');
  }

  function bindBeginEarn() {
    document.querySelectorAll('[data-begin-earn]').forEach((el) => {
      el.addEventListener('click', openAccountPath);
    });
    const app = document.getElementById('app');
    if (app && app.classList.contains('app-visible')) markKnownAccount();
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

  const FULL_MARKETS = [
    { id: 'BTC', name: 'Bitcoin' }, { id: 'ETH', name: 'Ethereum' }, { id: 'SOL', name: 'Solana' },
    { id: 'BNB', name: 'BNB' }, { id: 'XRP', name: 'XRP' }, { id: 'ADA', name: 'Cardano' },
    { id: 'AVAX', name: 'Avalanche' }, { id: 'LINK', name: 'Chainlink' },
    { id: 'AAPL', name: 'Apple Inc' }, { id: 'TSLA', name: 'Tesla' }, { id: 'NVDA', name: 'NVIDIA' },
    { id: 'MSFT', name: 'Microsoft' }, { id: 'AMZN', name: 'Amazon' }, { id: 'META', name: 'Meta' },
    { id: 'GOOGL', name: 'Alphabet' }, { id: 'EURUSD', name: 'Euro/Dollar' }, { id: 'GBPUSD', name: 'Pound/Dollar' },
    { id: 'USDJPY', name: 'Dollar/Yen' }, { id: 'GOLD', name: 'Gold' }, { id: 'SILVER', name: 'Silver' },
    { id: 'OIL', name: 'Crude Oil' }, { id: 'SPX', name: 'S&P 500' }, { id: 'NDX', name: 'Nasdaq 100' },
    { id: 'DJI', name: 'Dow Jones' }, { id: 'SPY', name: 'SPDR S&P 500' }, { id: 'QQQ', name: 'Invesco QQQ' },
    { id: 'IWM', name: 'iShares Russell 2000' }, { id: 'DIA', name: 'SPDR Dow Jones' }, { id: 'GLD', name: 'SPDR Gold Trust' },
    { id: 'VTI', name: 'Vanguard Total Mkt' }, { id: 'EEM', name: 'iShares Emerging Mkts' }, { id: 'ARKK', name: 'ARK Innovation' },
    { id: 'MATIC', name: 'Polygon' }, { id: 'UNI', name: 'Uniswap' }, { id: 'AAVE', name: 'Aave' },
    { id: 'DOGE', name: 'Dogecoin' }, { id: 'TRON', name: 'TRON' }, { id: 'USDT', name: 'Tether' },
  ];

  function ensureMarketFeed() {
    if (typeof MarketData === 'undefined') return;
    if (!MarketData.getAsset('BTC') && typeof MarketData.init === 'function') MarketData.init();
  }

  function marketCatalog() {
    ensureMarketFeed();
    const extras = [
      { id: 'USDT', name: 'Tether', pair: null, mark: '₮', stable: true },
      { id: 'DOGE', name: 'Dogecoin', pair: 'DOGEUSDT', mark: 'D' },
      { id: 'TRON', name: 'TRON', pair: 'TRXUSDT', mark: 'T' },
    ];
    const live = (typeof MarketData !== 'undefined' && typeof MarketData.getAllAssets === 'function')
      ? MarketData.getAllAssets().filter((asset) => asset && asset.id)
      : [];
    const listed = (live.length ? live : FULL_MARKETS).map((asset) => ({ id: asset.id, name: asset.name, pair: null, mark: String(asset.id || '?').charAt(0) }));
    const seen = {};
    const rows = [];
    listed.concat(extras).forEach((item) => {
      if (!item || !item.id || seen[item.id]) return;
      seen[item.id] = true;
      rows.push(item);
    });
    return rows;
  }

  let chainTab = 'tradable';
  let chainRows = [];
  const chainTape = [];

  function formatPrice(value) {
    if (value == null || value === '') return '—';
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
    const existing = list.querySelectorAll('.chain-row');
    if (existing.length === rows.length) {
      rows.forEach((row, index) => {
        const priceEl = existing[index].querySelector('.chain-price');
        const chgEl = existing[index].querySelector('.chain-chg');
        const next = formatPrice(row.price);
        if (priceEl && priceEl.textContent !== next) {
          const prev = Number(String(priceEl.textContent).replace(/[^0-9.]/g, ''));
          priceEl.textContent = next;
          priceEl.classList.remove('live-up', 'live-down');
          void priceEl.offsetWidth;
          priceEl.classList.add(row.price >= prev ? 'live-up' : 'live-down');
        }
        if (chgEl) {
          const up = row.change > 0;
          const down = row.change < 0;
          chgEl.textContent = row.change == null ? '—' : ((up ? '+' : '') + row.change.toFixed(2) + '%');
          chgEl.classList.toggle('is-up', up);
          chgEl.classList.toggle('is-down', down);
        }
      });
    } else {
    list.innerHTML = rows.map((row) => {
      const up = row.change > 0;
      const down = row.change < 0;
      const chg = row.change == null ? '—' : ((up ? '+' : '') + row.change.toFixed(2) + '%');
      const logo = window.ZenMarks ? ZenMarks.html(row.id, row.name, 48) : '<img src="assets/coins/' + String(row.id).toLowerCase() + '.svg?v=239" alt="" width="48" height="48" />';
      return (
        '<button type="button" class="chain-row" data-begin-earn data-asset-id="' + row.id + '" role="listitem">' +
          '<span class="chain-mark">' + logo + '</span>' +
          '<span class="chain-name"><strong>' + row.name + '</strong><em>' + row.id + '</em></span>' +
          '<span class="chain-price" data-live-price="' + row.id + '">' + formatPrice(row.price) + '</span>' +
          '<span class="chain-chg' + (up ? ' is-up' : down ? ' is-down' : '') + '" data-live-chg="' + row.id + '">' + chg + '</span>' +
        '</button>'
      );
    }).join('') || '<p class="chain-empty">Live prices load when the market feed is available. Currency is USD.</p>';
    list.querySelectorAll('[data-begin-earn]').forEach((el) => {
      el.addEventListener('click', openAccountPath);
    });
    }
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
    const catalog = marketCatalog();
    try {
      const byId = {};
      if (typeof APIProxy !== 'undefined' && APIProxy.fetchMarketQuotes) {
        const quotes = await APIProxy.fetchMarketQuotes();
        quotes.forEach((quote) => { if (quote && quote.id) byId[quote.id] = quote; });
      }
      chainRows = catalog.map((item) => {
        ensureMarketFeed();
        const quote = byId[item.id];
        if (quote && quote.price != null) {
          if (typeof MarketData !== 'undefined' && MarketData._injectRealPrice) {
            MarketData._injectRealPrice(item.id, {
              price: Number(quote.price),
              high24h: Number(quote.high24h),
              low24h: Number(quote.low24h),
              vol24h: Number(quote.vol24h),
              chg24h: Number(quote.chg24h),
              pct24h: Number(quote.pct24h),
              bid: Number(quote.bid),
              ask: Number(quote.ask),
            });
          }
          return { id: item.id, name: item.name, mark: item.mark, price: Number(quote.price), change: Number(quote.pct24h) };
        }
        const live = (typeof MarketData !== 'undefined' && MarketData.getAsset) ? MarketData.getAsset(item.id) : null;
        if (live && live.price != null) {
          return { id: item.id, name: item.name, mark: item.mark, price: Number(live.price), change: Number(live.pct24h) };
        }
        return { id: item.id, name: item.name, mark: item.mark, price: null, change: null };
      });
      chainRows.forEach((row) => {
        if (row.price == null) return;
        chainTape.unshift({ id: row.id, price: row.price, up: row.change > 0, down: row.change < 0 });
      });
      while (chainTape.length > 16) chainTape.pop();
      paintChain();
    } catch (err) {
      if (!chainRows.length) {
        chainRows = marketCatalog().map((item) => ({ id: item.id, name: item.name, mark: item.mark, price: item.stable ? 1 : null, change: item.stable ? 0 : null }));
        paintChain();
      }
    }
  }

  function bindDeposit() {
    const form = document.getElementById('desk-deposit-form');
    if (!form) return;
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const note = document.getElementById('desk-deposit-note');
      try {
        const result = await getJson('/wallet/deposit', {
          method: 'POST',
          auth: true,
          body: {
            amount: Number(document.getElementById('desk-deposit-amount').value),
            method: document.getElementById('desk-deposit-method').value,
            reference: document.getElementById('desk-deposit-reference').value,
          },
        });
        note.textContent = result.message || 'Deposit request submitted. Balance stays pending until the desk confirms it.';
        loadAccount();
      } catch (err) {
        note.textContent = err.message;
      }
    });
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
        note.textContent = 'Investment recorded as pending. Report the deposit below. Balance and invested amount stay pending until the desk confirms the deposit.';
        const depositAmount = document.getElementById('desk-deposit-amount');
        if (depositAmount && !depositAmount.value) depositAmount.value = document.getElementById('desk-open-amount').value;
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
    setInterval(loadChain, 4000);
    if (typeof MarketData !== 'undefined' && typeof MarketData.on === 'function') {
      MarketData.on('tick', () => {
        if (!chainRows.length) return;
        chainRows = chainRows.map((row) => {
          const live = MarketData.getAsset(row.id);
          if (!live || live.price == null) return row;
          return { id: row.id, name: row.name, mark: row.mark, price: Number(live.price), change: Number(live.pct24h) };
        });
        paintChain();
      });
    }
    bindOpen();
    bindDeposit();
    bindNext();
    paintPlaceholders();
    loadAccount();
    setInterval(() => {
      if (document.getElementById('app') && document.getElementById('app').classList.contains('app-visible')) loadAccount();
    }, 15000);
    const app = document.getElementById('app');
    if (app) {
      const watch = new MutationObserver(() => {
        if (app.classList.contains('app-visible')) {
          markKnownAccount();
          loadAccount();
        }
      });
      watch.observe(app, { attributes: true, attributeFilter: ['class'] });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
