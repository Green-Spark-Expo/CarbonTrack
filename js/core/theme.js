/* AIRTRACK theme: light, dark or follow the system. Loaded in <head> so there is no flash.
   Stored in localStorage under "airtrack.theme" ("light" | "dark" | "system"). */
(function () {
  var KEY = 'airtrack.theme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function pref() { try { return localStorage.getItem(KEY) || 'system'; } catch (e) { return 'system'; } }
  function resolve(p) { return p === 'light' || p === 'dark' ? p : (mq && mq.matches ? 'dark' : 'light'); }
  function apply() {
    var r = resolve(pref()), root = document.documentElement;
    root.setAttribute('data-theme', r);
    root.style.colorScheme = r;
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', r === 'dark' ? '#020617' : '#ffffff');
    return r;
  }
  function announce(r) { try { window.dispatchEvent(new CustomEvent('at:theme', { detail: { theme: r } })); } catch (e) {} }
  var Theme = {
    get: pref,
    resolved: function () { return resolve(pref()); },
    set: function (p) {
      if (p !== 'light' && p !== 'dark' && p !== 'system') p = 'system';
      try { localStorage.setItem(KEY, p); } catch (e) {}
      announce(apply());
    },
    toggle: function () { Theme.set(resolve(pref()) === 'dark' ? 'light' : 'dark'); },
    has: function () { try { return localStorage.getItem(KEY) !== null; } catch (e) { return false; } }
  };
  window.ATTheme = Theme;
  apply();
  if (mq) {
    var onChange = function () { if (pref() === 'system') announce(apply()); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) announce(apply()); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (b) { Theme.toggle(); }
  });
})();
