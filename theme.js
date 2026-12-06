/* Runs before the stylesheet so a saved theme never flashes. */
(function () {
  'use strict';
  var KEY = 'overloadlog:theme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function get() {
    try {
      var v = localStorage.getItem(KEY);
      if (v === 'light' || v === 'dark' || v === 'system') return v;
    } catch (e) { /* storage blocked */ }
    return 'system';
  }

  function apply() {
    var mode = get();
    var resolved = mode === 'system' ? (mq && mq.matches ? 'dark' : 'light') : mode;
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.style.colorScheme = resolved;
  }

  apply();
  if (mq && mq.addEventListener) mq.addEventListener('change', apply);

  window.OverloadTheme = {
    get: get,
    apply: apply,
    set: function (mode) {
      try { localStorage.setItem(KEY, mode); } catch (e) { /* storage blocked */ }
      apply();
    }
  };
})();
