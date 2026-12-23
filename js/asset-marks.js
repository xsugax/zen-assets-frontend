(function () {
  'use strict';

  var FILES = {
    BTC: 'btc', ETH: 'eth', USDT: 'usdt', BNB: 'bnb', SOL: 'sol', XRP: 'xrp', DOGE: 'doge',
    ADA: 'ada', AVAX: 'avax', LINK: 'link',
    AAPL: 'aapl', TSLA: 'tsla', NVDA: 'nvda', MSFT: 'msft', AMZN: 'amzn', META: 'meta', GOOGL: 'googl',
    EURUSD: 'eurusd', GBPUSD: 'gbpusd', USDJPY: 'usdjpy',
    GOLD: 'gold', SILVER: 'silver', OIL: 'oil', XAU: 'gold', XAG: 'silver', WTI: 'oil',
    SPX: 'spx', NDX: 'ndx', DJI: 'dji',
    SPY: 'spy', QQQ: 'qqq', IWM: 'iwm', DIA: 'dia', GLD: 'gld', VTI: 'vti', EEM: 'eem', ARKK: 'arkk',
    MATIC: 'matic', UNI: 'uni', AAVE: 'aave',
    BOYER: 'boyer', NOVA: 'nova', AXIOM: 'axiom',
    ZENMINES: 'zenmines', ZENTECH: 'zentech',
    TRON: 'tron', TRX: 'tron'
  };

  function keyOf(id) {
    return String(id || '')
      .toUpperCase()
      .replace(/\/USD$/, '')
      .replace(/USD$/, '')
      .replace(/[^A-Z0-9]/g, '');
  }

  function fileOf(id) {
    var key = keyOf(id);
    if (FILES[key]) return FILES[key];
    if (FILES[String(id || '').toUpperCase()]) return FILES[String(id || '').toUpperCase()];
    return '';
  }

  function html(id, name, size) {
    var px = size || 28;
    var file = fileOf(id);
    if (file) {
      return '<img class="asset-mark" src="assets/coins/' + file + '.svg?v=239" alt="" width="' + px + '" height="' + px + '" />';
    }
    var letter = String(name || id || '?').trim().charAt(0).toUpperCase();
    return '<span class="asset-mark asset-mark-letter">' + letter + '</span>';
  }

  window.ZenMarks = { fileOf: fileOf, html: html, keyOf: keyOf };
})();
