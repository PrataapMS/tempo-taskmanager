// Runs before anything else. External rather than inline because the CSP forbids inline scripts.

// Trusted Types (see the CSP in vite.config.ts): only same-origin script URLs are allowed,
// which the service worker registration needs. HTML and script strings are always refused.
if (window.trustedTypes && window.trustedTypes.createPolicy) {
  window.trustedTypes.createPolicy('default', {
    createScriptURL: function (url) {
      var parsed = new URL(url, document.baseURI);
      if (parsed.origin !== location.origin) throw new TypeError('Blocked cross-origin script URL');
      return parsed.href;
    },
  });
}

// Applies the saved theme before first paint so there is no flash (spec §9). The setting is
// mirrored here by src/ui/theme/theme.ts; IndexedDB stays the source of truth.
(function () {
  var MODES = ['dark', 'light', 'system', 'amoled'];
  var ACCENTS = ['violet', 'coral', 'mint', 'sky', 'pink', 'lime', 'amber', 'red'];
  var THEME_COLOR = { dark: '#0E0F14', light: '#F6F7FB', amoled: '#000000' };
  var prefs;
  try {
    prefs = JSON.parse(localStorage.getItem('tempo.theme')) || {};
  } catch {
    prefs = {};
  }
  var mode = MODES.indexOf(prefs.mode) >= 0 ? prefs.mode : 'dark';
  var accent = ACCENTS.indexOf(prefs.accent) >= 0 ? prefs.accent : 'violet';
  var scale = typeof prefs.textScale === 'number' ? Math.min(1.3, Math.max(0.9, prefs.textScale)) : 1;
  var root = document.documentElement;
  root.setAttribute('data-mode', mode);
  root.setAttribute('data-accent', accent);
  root.style.setProperty('--text-scale', String(scale));
  if (mode === 'system') {
    mode = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  document.querySelector('meta[name="theme-color"]').setAttribute('content', THEME_COLOR[mode]);
})();
