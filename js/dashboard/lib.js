/* Constants, formatters, validators, local storage and user settings for the dashboard. */
(function () {
  var AT = (window.AT = window.AT || { pages: {} });

  AT.C = {
    PAGES: [['overview', 'Overview', 'grid'], ['live-map', 'Live GIS Map', 'map'], ['air-quality', 'Air Quality', 'wind'], ['stations', 'Monitoring Stations', 'cpu'], ['alerts', 'Alerts and Notifications', 'bell'], ['reports', 'Reports and Analytics', 'chart'], ['community', 'Community Reports', 'users'], ['settings', 'Settings', 'gear']],
    MAP_CENTER: [0.0236, 37.9062], MAP_ZOOM: 6,
    RANGES: { '24 hours': 24, '7 days': 168, '30 days': 720 },
    CATEGORIES: { smoke: 'Visible smoke', dust: 'Dust pollution', burning_waste: 'Burning waste', industrial_emission: 'Industrial emissions concern', other: 'Odour or other observation' },
    REPORT_STATUS: { pending: 'Unverified', reviewing: 'Under review', resolved: 'Resolved' },
    STATION_TYPES: { urban_traffic: 'Urban traffic', industrial: 'Industrial', residential: 'Residential', background: 'Background', school: 'School' },
    REF: 'WHO global air quality guidelines 2021, interim target 4, 24-hour mean (PM2.5 37.5, PM10 75 ug/m3). Guidance only, not a Kenyan regulatory limit. Applied here to individual readings as a screening level.',
    DEFAULTS: { units: 'metric', pm25: 37.5, pm10: 75, notify: true, showPreview: true, showActivity: true, layers: { sensors: true, industrial: true, settlement: true, school: true, health: true, road: true, hotspot: true, reports: true } },
    LAYER_NAMES: { sensors: 'Sensor stations', industrial: 'Industrial facilities', settlement: 'Residential settlements', school: 'Schools', health: 'Health facilities', road: 'Roads', hotspot: 'Potential hotspots (illustrative)', reports: 'Community reports (unverified)' }
  };

  AT.fmt = {
    esc: AT.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    num: function (v, d) { d = d == null ? 1 : d; return v == null || isNaN(v) ? '--' : Number(v).toFixed(d); },
    temp: function (v) { return AT.settings.get().units === 'imperial' ? (v * 9 / 5 + 32).toFixed(1) + ' °F' : Number(v).toFixed(1) + ' °C'; },
    dt: function (s) { return new Date(s).toLocaleString('en-KE', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); },
    tl: function (t, h) { var d = new Date(t); return h <= 24 ? d.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }) + (h <= 168 ? ' ' + d.getHours() + ':00' : ''); },
    ago: function (s) { if (!s) return 'never'; var m = Math.floor((Date.now() - new Date(s).getTime()) / 60000); if (m < 1) return 'just now'; if (m < 60) return m + 'm ago'; var h = Math.floor(m / 60); return h < 24 ? h + 'h ago' : Math.floor(h / 24) + 'd ago'; },
    /* Screening level relative to the configured threshold (not an official index). */
    level: function (v, key) {
      var t = AT.settings.get()[key || 'pm25'];
      if (v == null) return { k: 'off', l: 'No data' };
      return v <= t * 0.4 ? { k: 'ok', l: 'Low' } : v <= t ? { k: 'mod', l: 'Moderate' } : v <= t * 2 ? { k: 'high', l: 'High' } : { k: 'vhigh', l: 'Very high' };
    },
    badge: function (t, k) { return '<span class="badge ' + (k || '') + '">' + AT.fmt.esc(t) + '</span>'; },
    empty: function (m) { return '<div class="state"><strong>' + m + '</strong></div>'; }
  };

  AT.val = {
    coords: function (lat, lng) { lat = +lat; lng = +lng; return isFinite(lat) && isFinite(lng) && lat >= -5 && lat <= 5.5 && lng >= 33.5 && lng <= 42; },
    report: function (f) {
      var e = {};
      if (!AT.C.CATEGORIES[f.category]) e.category = 'Choose an incident category.';
      if ((f.description || '').trim().length < 10) e.description = 'Describe what you saw, in at least 10 characters.';
      if (!(f.location || '').trim()) e.location = 'Enter a place name or landmark.';
      if (!AT.val.coords(f.lat, f.lng)) e.lat = 'Enter coordinates inside Kenya (latitude -5 to 5.5, longitude 33.5 to 42).';
      if (!f.time) e.time = 'Choose the date and time.'; else if (Date.parse(f.time) > Date.now() + 6e4) e.time = 'The time cannot be in the future.';
      if (f.photo && f.photo.size > 3e6) e.photo = 'Choose a photo under 3 MB.';
      return e;
    },
    station: function (f) {
      var e = [];
      if (!f.name) e.push('Name is required.');
      if (!f.code) e.push('Code is required.');
      if (!AT.val.coords(f.latitude, f.longitude)) e.push('Coordinates must be inside Kenya.');
      return e;
    }
  };

  AT.store = {
    get: function (k, d) { try { var v = localStorage.getItem('airtrack.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('airtrack.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  AT.settings = {
    get: function () { var s = AT.store.get('settings', {}), D = AT.C.DEFAULTS; return Object.assign({}, D, s, { layers: Object.assign({}, D.layers, s.layers || {}) }); },
    set: function (p) { AT.store.set('settings', Object.assign({}, this.get(), p)); },
    /* Keep preferences with the account so they follow the user across devices. */
    async push() {
      try {
        var p = await AT.auth.profile();
        if (!p || !AT.sb) return;
        await AT.sb.from('profiles').update({ preferences: Object.assign({}, this.get(), { theme: window.ATTheme.get() }) }).eq('id', p.id);
      } catch (e) {}
    },
    pull: function (profile) {
      var pr = profile && profile.preferences;
      if (!pr || typeof pr !== 'object') return;
      if (!AT.store.get('settings', null)) { var c = Object.assign({}, pr); delete c.theme; AT.store.set('settings', c); }
      if (pr.theme && !window.ATTheme.has()) window.ATTheme.set(pr.theme);
    }
  };

  AT.toast = function (m, err) {
    if (!err && AT.settings.get().notify === false) return;
    var t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = m;
    document.getElementById('toasts').appendChild(t); setTimeout(function () { t.remove(); }, 3400);
  };
  AT.modal = {
    open: function (h) { document.getElementById('modalBody').innerHTML = h; document.getElementById('modal').hidden = false; },
    close: function () { document.getElementById('modal').hidden = true; }
  };
})();
