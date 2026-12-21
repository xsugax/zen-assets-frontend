(function () {
  'use strict';

  var NAMES = {
    en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano',
    pt: 'Português', nl: 'Nederlands', sv: 'Svenska', no: 'Norsk', da: 'Dansk',
    fi: 'Suomi', pl: 'Polski', cs: 'Čeština', ro: 'Română', hu: 'Magyar',
    el: 'Ελληνικά', tr: 'Türkçe', ru: 'Русский', uk: 'Українська', ar: 'العربية',
    he: 'עברית', hi: 'हिन्दी', bn: 'বাংলা', ur: 'اردو', fa: 'فارسی',
    zh: '中文', ja: '日本語', ko: '한국어', th: 'ไทย', vi: 'Tiếng Việt',
    id: 'Bahasa Indonesia', ms: 'Bahasa Melayu', tl: 'Filipino', sw: 'Kiswahili',
    af: 'Afrikaans', yo: 'Yorùbá', ig: 'Igbo', ha: 'Hausa'
  };

  function detect() {
    var list = [];
    try {
      if (navigator.languages && navigator.languages.length) {
        list = Array.prototype.slice.call(navigator.languages);
      }
    } catch (e) { /* ignore */ }
    if (!list.length && navigator.language) list = [navigator.language];
    if (!list.length) list = ['en'];
    var locale = String(list[0] || 'en').replace('_', '-');
    var code = locale.split('-')[0].toLowerCase() || 'en';
    return {
      locale: locale,
      code: code,
      name: NAMES[code] || locale,
      source: list.join(', ')
    };
  }

  function paint(info) {
    document.documentElement.lang = info.locale;
    document.documentElement.setAttribute('data-lang', info.code);
    document.documentElement.setAttribute('data-locale', info.locale);
    var nodes = document.querySelectorAll('[data-lang-chip]');
    for (var i = 0; i < nodes.length; i++) {
      var chip = nodes[i];
      var codeEl = chip.querySelector('[data-lang-code]');
      var nameEl = chip.querySelector('[data-lang-name]');
      if (codeEl) codeEl.textContent = info.code.toUpperCase();
      if (nameEl) nameEl.textContent = info.name;
      chip.setAttribute('title', 'Detected language: ' + info.name + ' (' + info.locale + ')');
      chip.setAttribute('aria-label', 'Detected language ' + info.name);
    }
  }

  var info = detect();
  paint(info);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { paint(detect()); });
  }

  window.ZenLang = { detect: detect, refresh: function () { paint(detect()); } };
})();
