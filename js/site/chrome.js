/* Public site chrome: navbar and footer, with a sign-in aware right-hand side. */
(function () {
  var AT = (window.AT = window.AT || { pages: {} });
  AT.site = AT.site || {};
  var root = function () { return AT.root || ''; };

  function themeBtn() {
    return '<button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch between light and dark mode" title="Switch between light and dark mode">' +
      '<span class="ic-sun">' + AT.icon('sun', 18) + '</span><span class="ic-moon">' + AT.icon('moon', 18) + '</span></button>';
  }

  AT.site.nav = function () {
    var host = document.getElementById('site-nav');
    if (!host) return;
    var r = root();
    host.innerHTML =
      '<header class="nav"><div class="container nav-in">' +
      '<a class="logo" href="' + r + 'index.html" aria-label="AIRTRACK home"><span class="logo-mark">' + AT.icon('leaf', 20) + '</span><span class="logo-name">AIRTRACK</span></a>' +
      '<div class="nav-end"><div class="nav-cta" id="navAuth" style="gap:12px;align-items:center"></div>' + themeBtn() +
      '<button class="nav-burger" id="navBurger" type="button" aria-label="Open menu" aria-expanded="false">' + AT.icon('menu', 24) + '</button></div>' +
      '</div><div class="nav-panel" id="navPanel" hidden></div></header>';

    var burger = document.getElementById('navBurger'), panel = document.getElementById('navPanel');
    burger.onclick = function () {
      var open = panel.hidden;
      panel.hidden = !open;
      burger.setAttribute('aria-expanded', String(open));
      burger.innerHTML = AT.icon(open ? 'x' : 'menu', 24);
    };

    function paint(user, profile) {
      var auth = document.getElementById('navAuth');
      var name = profile ? (profile.full_name || AT.ROLES[profile.role] || 'Account') : '';
      if (user) {
        auth.innerHTML =
          '<span class="nav-user"><span class="av">' + AT.icon('user', 14) + '</span><span>' + AT.esc(name) + '</span></span>' +
          '<a class="btn-solid" href="' + r + 'dashboard/overview.html">Open dashboard</a>' +
          '<button class="btn-line" type="button" data-signout>' + AT.icon('logout', 14) + ' Sign out</button>';
        panel.innerHTML = '<div class="stack"><a class="btn-solid" href="' + r + 'dashboard/overview.html">Open dashboard</a>' +
          '<button class="btn-line" type="button" data-signout>' + AT.icon('logout', 14) + ' Sign out</button></div>';
      } else {
        auth.innerHTML =
          '<a class="btn-ghost" href="' + r + 'login.html">Sign in</a>' +
          '<a class="btn-solid" href="' + r + 'signup.html">Get Started</a>';
        panel.innerHTML = '<div class="stack"><a class="btn-line btn-block" href="' + r + 'login.html">Sign in</a>' +
          '<a class="btn-solid btn-block" href="' + r + 'signup.html">Get Started</a></div>';
      }
    }
    paint(null, null);
    if (AT.configured) {
      AT.auth.session().then(function (s) {
        if (!s) return;
        paint(s.user, { full_name: (s.user.user_metadata || {}).full_name });
        AT.auth.profile().then(function (p) { if (p) paint(s.user, p); }).catch(function () {});
      });
    }
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-signout]')) {
        AT.auth.signOut().then(function () { location.href = r + 'index.html'; });
      }
    });
  };

  AT.site.foot = function () {
    var host = document.getElementById('site-foot');
    if (!host) return;
    host.innerHTML =
      '<footer class="foot-site"><div class="container foot-in"><div class="foot-grid">' +
      '<div><div class="logo"><span class="logo-mark">' + AT.icon('leaf', 18) + '</span><span class="logo-name">AIRTRACK</span></div>' +
      '<p>A national IoT + GIS + AI platform for real-time air quality monitoring, analysis, and community-driven environmental action across Kenya.</p></div>' +
      '<div><h4>Platform</h4><ul><li>Real-time Dashboard</li><li>GIS Pollution Map</li><li>Community Reporting</li><li>AIRTRACK AI Assistant</li><li>Historical Analytics</li></ul></div>' +
      '<div><h4>Technology</h4><ul><li>ESP32 + PMS5003 + DHT22</li><li>Wi-Fi / HTTPS Telemetry</li><li>Supabase (PostgreSQL)</li><li>HTML, CSS and JavaScript</li><li>Role-based Access Control</li></ul></div>' +
      '<div><h4>Contact</h4><ul><li class="row">' + AT.icon('pin', 14) + ' Nairobi, Kenya</li><li class="row">' + AT.icon('mail', 14) + ' info@airtrackkenya.africa</li><li class="row">' + AT.icon('phone', 14) + ' +254 700 000 000</li></ul></div>' +
      '</div><div class="foot-base">&copy; ' + new Date().getFullYear() + ' AIRTRACK. Building clean air intelligence for every Kenyan community.</div></div></footer>';
  };

  /* Small shared helpers */
  AT.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  AT.site.init = function () { AT.site.nav(); AT.site.foot(); AT.hydrate(); };
})();
