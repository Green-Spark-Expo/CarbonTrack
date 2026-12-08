/* Dashboard shell (sidebar, top bar, notifications, user menu) and boot sequence. */
(function () {
  var AT = window.AT, F = AT.fmt;
  var $ = function (id) { return document.getElementById(id); };

  AT.shell = {
    render: function (page, profile) {
      var P = AT.C.PAGES, cur = P.find(function (p) { return p[0] === page; }) || P[0], r = AT.root;
      var name = profile.full_name || profile.email || 'Account', initials = name.split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
      $('shell').innerHTML =
        '<a class="skip" href="#main">Skip to content</a>' +
        '<aside class="sidebar" id="sidebar" aria-label="Main navigation"><a class="brand logo" href="' + r + 'index.html"><span class="logo-mark">' + AT.icon('leaf', 20) + '</span><span class="logo-name">AIRTRACK</span></a>' +
        '<nav>' + P.map(function (p) { return '<a href="' + p[0] + '.html" class="' + (p[0] === page ? 'active' : '') + '"' + (p[0] === page ? ' aria-current="page"' : '') + '>' + AT.icon(p[2], 18) + '<span>' + p[1] + '</span><em class="nav-badge" data-badge="' + p[0] + '" hidden></em></a>'; }).join('') + '</nav>' +
        '<div class="side-foot">A Carbon Track project<br>Local air. Local data. Local action.</div></aside><div class="scrim" id="scrim"></div>' +
        '<div class="content"><header class="topbar"><button class="icon-btn menu-btn" id="menuBtn" aria-label="Open navigation">' + AT.icon('menu', 20) + '</button>' +
        '<div class="titles"><nav class="crumbs" aria-label="Breadcrumb">AIRTRACK / <span>' + cur[1] + '</span></nav><h1>' + cur[1] + '</h1></div>' +
        '<form class="search" id="searchForm" role="search">' + AT.icon('search', 16) + '<input id="q" type="search" placeholder="Search stations" aria-label="Search stations"></form>' +
        '<span class="pill" id="srcPill"></span><time class="clock" id="clock"></time>' +
        '<button class="icon-btn" id="bellBtn" aria-label="Notifications" aria-expanded="false">' + AT.icon('bell', 18) + '<i class="dot" id="bellDot" hidden></i></button>' +
        '<button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch between light and dark mode" title="Switch between light and dark mode"><span class="ic-sun">' + AT.icon('sun', 18) + '</span><span class="ic-moon">' + AT.icon('moon', 18) + '</span></button>' +
        '<div class="usermenu"><button class="avatar" id="userBtn" aria-label="Account menu" aria-expanded="false">' + F.esc(initials || 'U') + '</button>' +
        '<div class="menu" id="userMenu" hidden><div class="who"><b>' + F.esc(name) + '</b><span>' + F.esc(AT.ROLES[profile.role] || profile.role) + '</span></div>' +
        '<a href="settings.html">' + AT.icon('gear', 16) + ' Settings and account</a><a href="' + r + 'index.html">' + AT.icon('home', 16) + ' Home page</a>' +
        '<button class="out" id="signOut">' + AT.icon('logout', 16) + ' Sign out</button></div></div></header>' +
        '<div class="notif" id="notif" hidden></div><main id="main" tabindex="-1"></main>' +
        '<footer class="foot">AIRTRACK prototype by Green Guard. Values are sensor readings or clearly labelled demonstration data, not official air quality assessments.</footer></div>' +
        '<div class="toasts" id="toasts" aria-live="polite"></div>' +
        '<div class="modal" id="modal" hidden><div class="modal-card" role="dialog" aria-modal="true"><button class="icon-btn modal-x" id="modalX" aria-label="Close">&times;</button><div id="modalBody"></div></div></div>';

      $('menuBtn').onclick = function () { document.body.classList.add('nav-open'); };
      $('scrim').onclick = function () { document.body.classList.remove('nav-open'); };
      $('modalX').onclick = AT.modal.close;
      $('modal').onclick = function (e) { if (e.target.id === 'modal') AT.modal.close(); };
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { AT.modal.close(); $('notif').hidden = true; $('userMenu').hidden = true; } });
      $('searchForm').onsubmit = function (e) { e.preventDefault(); location.href = 'stations.html?q=' + encodeURIComponent($('q').value); };
      $('bellBtn').onclick = function () { var n = $('notif'); n.hidden = !n.hidden; $('userMenu').hidden = true; $('bellBtn').setAttribute('aria-expanded', String(!n.hidden)); };
      $('userBtn').onclick = function () { var m = $('userMenu'); m.hidden = !m.hidden; $('notif').hidden = true; $('userBtn').setAttribute('aria-expanded', String(!m.hidden)); };
      $('signOut').onclick = function () { AT.auth.signOut().then(function () { location.href = r + 'login.html'; }); };
      document.addEventListener('click', function (e) { if (!e.target.closest('.usermenu')) $('userMenu').hidden = true; });
      var tick = function () { $('clock').textContent = new Date().toLocaleString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
      tick(); setInterval(tick, 30000);
    },
    /* Notification bell, nav badge and the data-source pill. */
    badge: function () {
      var o = AT.alerts.open();
      $('bellDot').hidden = !o.length;
      var nb = document.querySelector('[data-badge=alerts]'); nb.hidden = !o.length; nb.textContent = o.length;
      $('notif').innerHTML = '<strong>Open alerts</strong>' + (o.length ? o.slice(0, 5).map(function (a) { return '<a href="alerts.html"><b>' + F.esc(a.alert_type) + '</b><br><span class="muted">' + F.esc(a.sensor_id) + ' · ' + F.dt(a.timestamp) + '</span></a>'; }).join('') : '<p class="muted">No open alerts.</p>');
      var live = AT.data.source() === 'live', p = $('srcPill');
      p.textContent = live ? 'Live sensor data' : 'Demonstration data'; p.className = 'pill' + (live ? '' : ' warn');
      p.title = live ? 'Latest readings come from connected stations' : 'Readings are simulated demonstration values until real stations post data';
    }
  };

  AT.boot = async function () {
    var page = document.body.dataset.page, main;
    if (!AT.configured) { $('shell').innerHTML = '<div class="state err" style="min-height:100vh;justify-content:center"><strong>' + AT.NOT_CONFIGURED + '</strong></div>'; return; }
    var profile = await AT.auth.require();
    if (!profile) return;
    if (profile.active === false) { await AT.auth.signOut(); location.replace(AT.root + 'login.html'); return; }
    AT.settings.pull(profile);
    AT.shell.render(page, profile);
    AT.profile = profile;
    main = $('main');
    main.innerHTML = '<div class="state"><span class="spinner"></span>Loading AIRTRACK data</div>';
    try {
      await AT.data.load();
      AT.shell.badge();
      await AT.pages[page](main);
      if (AT.assistant) AT.assistant.mount();
    } catch (e) {
      console.error(e);
      main.innerHTML = '<div class="state err"><strong>This page could not load.</strong><p>' + F.esc(e.message || e) + '</p><button class="btn" onclick="location.reload()">Reload</button></div>';
      return;
    }
    var cfg = AT.cfg, rt = null;
    /* Instant updates when a sensor posts: Supabase Realtime, with the timer below as a fallback. */
    try {
      var refresh = function () { clearTimeout(rt); rt = setTimeout(async function () { try { await AT.data.refresh(); AT.shell.badge(); if (AT.live) AT.live(); } catch (e) {} }, 1500); };
      AT.sb.channel('airtrack-live').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'readings' }, refresh).on('postgres_changes', { event: '*', schema: 'public', table: 'pollution_sites' }, refresh).on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, refresh).subscribe();
    } catch (e) { /* polling continues */ }
    setInterval(async function () {
      try { await AT.data.refresh(); AT.shell.badge(); if (AT.live) AT.live(); } catch (e) { /* keep last good data */ }
    }, cfg.REFRESH_MS || 20000);
    if (cfg.SIMULATE) {
      var tick = function () { AT.sb.rpc('simulate_tick').then(function () {}, function () {}); };
      tick(); setInterval(tick, cfg.SIMULATE_EVERY_MS || 60000);
    }
  };
  window.addEventListener('load', function () { AT.boot(); });
})();
