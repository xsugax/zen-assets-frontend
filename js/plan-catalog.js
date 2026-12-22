/* Published plans. The copy engine still runs on bronze, silver, gold, platinum, diamond. */
(function (root) {
  var PLANS = [
    { id: 'gold-access', name: 'Access', durationMonths: 1, exampleTarget: 25000, customModel: false, tier: 'gold' },
    { id: 'starter-gold', name: 'Starter', durationMonths: 2, exampleTarget: 50000, customModel: false, tier: 'gold' },
    { id: 'gold-growth', name: 'Growth', durationMonths: 4, exampleTarget: 200000, customModel: false, tier: 'gold' },
    { id: 'gold-elite', name: 'Elite', durationMonths: 6, exampleTarget: 560000, customModel: false, tier: 'gold' },
    { id: 'gold-reserve', name: 'Reserve', durationMonths: null, exampleTarget: null, targetMin: 1000000, targetMax: 5000000, customModel: false, tier: 'gold' },
    { id: 'gold-prestige', name: 'Prestige', durationMonths: 8, exampleTarget: null, customModel: true, tier: 'gold' },
    { id: 'gold-legacy', name: 'Legacy', durationMonths: 12, exampleTarget: null, customModel: true, tier: 'gold' }
  ];

  function resolve(planId) {
    if (!planId) return null;
    var key = String(planId).trim().toLowerCase().replace(/^zen-/, '');
    for (var i = 0; i < PLANS.length; i++) {
      if (PLANS[i].id === key) return PLANS[i];
    }
    return null;
  }

  root.ZenPlans = { PLANS: PLANS, resolve: resolve };
})(window);
