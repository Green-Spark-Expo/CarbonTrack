/* Dashboard pages: Overview, Live GIS Map, Air Quality, Monitoring Stations, Alerts, Reports, Community, Settings. */
(function () {
  var AT = window.AT, F = AT.fmt, P = AT.pages;
  var $ = function (id) { return document.getElementById(id); };
  var isStaff = function () { return AT.auth.isStaff(AT.profile); };
  var isAdmin = function () { return AT.auth.isAdmin(AT.profile); };
  var opts = function (obj, sel) { return Object.keys(obj).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + F.esc(obj[k]) + '</option>'; }).join(''); };
  var segOn = function (box, b) { box.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); };
  AT.live = null;

  /* ---------- Overview ---------- */
  P.overview = async function (main) {
    var D = AT.data, S = AT.settings.get(), mp = null;
    main.innerHTML = '<div class="kpis" id="kpis"></div><div class="dash"><section class="card c8"><header class="card-h"><h2>Air quality trend, last 24 hours</h2><span class="muted">Network mean</span></header><div class="chart"><canvas id="trend"></canvas></div></section>' +
      '<section class="card c4"><h2 class="card-h">Quick actions</h2><div class="actions"><a class="btn" href="live-map.html">Open live map</a><a class="btn ghost" href="pollution.html">Mark a polluted place</a><a class="btn ghost" href="devices.html">Connect a sensor</a><a class="btn ghost" href="alerts.html">Review alerts</a><a class="btn ghost" href="community.html">Report an observation</a><a class="btn ghost" href="reports.html">Reports and export</a></div></section>' +
      '<section class="card c4"><h2 class="card-h">Latest alerts</h2><ul class="list" id="alertList"></ul></section>' +
      '<section class="card c4"><h2 class="card-h">Station status</h2><ul class="list" id="statusList"></ul></section>' +
      (S.showActivity ? '<section class="card c4"><h2 class="card-h">Recent monitoring activity</h2><ul class="list" id="activity"></ul></section>' : '') +
      (S.showPreview ? '<section class="card c12"><header class="card-h"><h2>Map preview</h2><a class="btn ghost sm" href="live-map.html">Open full map</a></header><div id="prev" class="map"></div></section>' : '') + '</div>' +
      '<p class="note" id="srcNote"></p>';
    function paint() {
      var k = D.kpis(), a = F.level(k.pm25), b = F.level(k.pm10, 'pm10');
      var K = [['PM2.5', F.num(k.pm25), 'µg/m³', a.l, a.k], ['PM10', F.num(k.pm10), 'µg/m³', b.l, b.k], ['Active stations', k.online + ' / ' + k.total, '', 'Reporting now', 'ok'], ['Active alerts', k.alerts, '', k.alerts ? 'Awaiting review' : 'All reviewed', k.alerts ? 'high' : 'ok'], ['Temperature', k.temp == null ? '--' : F.temp(k.temp), '', 'Network mean', 'ok'], ['Relative humidity', F.num(k.rh, 0), '%', 'Network mean', 'ok']];
      $('kpis').innerHTML = K.map(function (c) { return '<article class="kpi ' + c[4] + '"><span class="kpi-l">' + c[0] + '</span><strong>' + c[1] + '<small>' + c[2] + '</small></strong><span class="kpi-n">' + c[3] + '</span></article>'; }).join('');
      var al = AT.alerts.all().slice(0, 4);
      $('alertList').innerHTML = al.length ? al.map(function (x) { return '<li><span>' + F.esc(x.alert_type) + '<br><span class="muted">' + x.sensor_id + ' · ' + F.dt(x.timestamp) + '</span></span>' + F.badge(x.severity, x.severity) + '</li>'; }).join('') : '<li class="muted">No alerts yet.</li>';
      $('statusList').innerHTML = D.latestAll().map(function (x) { return '<li><span><i class="sdot ' + x.s.status + '"></i> ' + x.s.sensor_id + '<br><span class="muted">' + x.s.status + '</span></span><b>' + (x.r ? F.num(x.r.pm25) + ' µg/m³' : '--') + '</b></li>'; }).join('');
      if ($('activity')) $('activity').innerHTML = D.recent(6).map(function (r) { return '<li><span>' + r.sensor_id + ' reported PM2.5 ' + F.num(r.pm25) + '<br><span class="muted">' + F.dt(r.timestamp) + '</span></span></li>'; }).join('');
      $('srcNote').textContent = D.source() === 'live' ? 'Readings come from connected AIRTRACK stations. They are not official air quality assessments.' : 'Readings are simulated demonstration values until real stations post data. They are not live sensor readings or official assessments.';
    }
    async function trend() {
      var rs = await D.series('all', 24);
      AT.charts.draw('trend', rs.map(function (r) { return F.tl(r._t, 24); }), [{ label: 'PM2.5', data: rs.map(function (r) { return +r.pm25.toFixed(1); }), color: '--brand' }, { label: 'PM10', data: rs.map(function (r) { return +r.pm10.toFixed(1); }), color: '#0ea5e9', dash: [5, 4] }], { unit: 'µg/m³' });
    }
    paint(); await trend();
    if (S.showPreview) mp = AT.map.create('prev', { preview: true });
    AT.live = function () { paint(); trend().catch(function () {}); if (mp) mp.refresh(); };
  };

  /* ---------- Live GIS map ---------- */
  P['live-map'] = async function (main) {
    var p = new URLSearchParams(location.search);
    main.innerHTML = '<div class="toolbar"><form id="sf" class="toolbar" style="margin:0;flex:1"><input class="input" id="sq" placeholder="Search a station or place" aria-label="Search locations"><button class="btn" type="submit">Find</button></form></div>' +
      '<div class="map-wrap"><div id="bigmap" class="map lg"></div><aside class="card" id="info"><h2 class="card-h">Station details</h2><p class="muted">Select a station marker to see its latest reading. Layers can be toggled with the control on the map. Facility locations are illustrative.</p></aside></div>';
    var m = AT.map.create('bigmap', { onSelect: function (s, r) {
      var l = F.level(r && r.pm25);
      $('info').innerHTML = '<h2 class="card-h">' + F.esc(s.sensor_name) + '</h2>' + F.badge(s.status, s.status) + ' ' + F.badge(l.l + ' PM2.5', l.k) + '<dl class="dl"><dt>Station</dt><dd>' + s.sensor_id + '</dd><dt>Location</dt><dd>' + F.esc(s.location) + '</dd><dt>PM2.5</dt><dd>' + (r ? F.num(r.pm25) + ' µg/m³' : '--') + '</dd><dt>PM10</dt><dd>' + (r ? F.num(r.pm10) + ' µg/m³' : '--') + '</dd><dt>Temp</dt><dd>' + (r ? F.temp(r.temperature) : '--') + '</dd><dt>Humidity</dt><dd>' + (r ? F.num(r.humidity, 0) + '%' : '--') + '</dd><dt>Time</dt><dd>' + (r ? F.dt(r.timestamp) : '--') + '</dd></dl><a class="btn ghost sm" href="air-quality.html?sensor=' + s.sensor_id + '">View trends</a><div class="note">Not an official assessment.</div>';
    } });
    if (!m) return;
    $('sf').onsubmit = function (e) { e.preventDefault(); var q = $('sq').value.trim(); if (q && !m.find(q)) AT.toast('No station or place matches "' + q + '".', true); };
    if (p.get('sensor')) m.find(p.get('sensor'));
    AT.live = function () { m.refresh(); };
  };

  /* ---------- Air quality ---------- */
  P['air-quality'] = async function (main) {
    var D = AT.data, p = new URLSearchParams(location.search), id = p.get('sensor') || 'all', h = 24;
    main.innerHTML = '<div class="toolbar"><select class="input" id="st" aria-label="Station"><option value="all">Network mean (all stations)</option>' + D.sensors().map(function (s) { return '<option value="' + s.sensor_id + '">' + F.esc(s.sensor_id + ' - ' + s.sensor_name) + '</option>'; }).join('') + '</select>' +
      '<div class="seg" id="rg">' + Object.keys(AT.C.RANGES).map(function (k) { var v = AT.C.RANGES[k]; return '<button data-h="' + v + '" class="' + (v === 24 ? 'on' : '') + '">' + k + '</button>'; }).join('') + '</div></div><div id="out"></div>' +
      '<section class="card" style="margin-top:16px"><h2 class="card-h">About particulate matter</h2><p>PM2.5 and PM10 are airborne particles smaller than 2.5 and 10 micrometres. They come from vehicles, burning, dust and industry, and can reach deep into the lungs, which is why communities and health planners track them.</p><div class="note">Readings come from low-cost sensors (or simulated demonstration values). They indicate local patterns and are not an official air quality assessment or regulatory measurement.</div></section>';
    var st = $('st'); st.value = D.sensor(id) ? id : 'all'; id = st.value;
    async function draw() {
      var out = $('out'), rs;
      out.innerHTML = '<div class="state"><span class="spinner"></span></div>';
      try { rs = await D.series(id, h); } catch (e) { out.innerHTML = '<div class="state err">' + F.esc(e.message) + '</div>'; return; }
      if (!rs.length) { out.innerHTML = F.empty('No readings in this period for this station. It may be offline or in maintenance.'); return; }
      out.innerHTML = '<div class="dash"><section class="card c6"><h2 class="card-h">PM2.5</h2><div class="chart sm"><canvas id="c1"></canvas></div></section><section class="card c6"><h2 class="card-h">PM10</h2><div class="chart sm"><canvas id="c2"></canvas></div></section><section class="card c6"><h2 class="card-h">Temperature</h2><div class="chart sm"><canvas id="c3"></canvas></div></section><section class="card c6"><h2 class="card-h">Relative humidity</h2><div class="chart sm"><canvas id="c4"></canvas></div></section>' +
        '<section class="card c12"><h2 class="card-h">Latest measurements</h2><div class="table-wrap"><table class="table"><thead><tr><th>Timestamp</th><th>PM2.5</th><th>PM10</th><th>Temp</th><th>Humidity</th></tr></thead><tbody>' + rs.slice(-8).reverse().map(function (r) { return '<tr><td>' + F.dt(r.timestamp) + '</td><td>' + F.num(r.pm25) + '</td><td>' + F.num(r.pm10) + '</td><td>' + F.temp(r.temperature) + '</td><td>' + F.num(r.humidity, 0) + '%</td></tr>'; }).join('') + '</tbody></table></div></section></div>';
      var imp = AT.settings.get().units === 'imperial', L = rs.map(function (r) { return F.tl(r._t, h); });
      var cv = function (cid, l, k, c, u) { AT.charts.draw(cid, L, [{ label: l, data: rs.map(function (r) { return k === 'temperature' && imp ? +(r[k] * 9 / 5 + 32).toFixed(1) : +r[k].toFixed(1); }), color: c }], { unit: u }); };
      cv('c1', 'PM2.5 (µg/m³)', 'pm25', '--brand', 'µg/m³'); cv('c2', 'PM10 (µg/m³)', 'pm10', '#0ea5e9', 'µg/m³'); cv('c3', 'Temperature', 'temperature', '#ea580c', imp ? '°F' : '°C'); cv('c4', 'Humidity', 'humidity', '#64748b', '%');
    }
    st.onchange = function () { id = st.value; draw(); };
    $('rg').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; h = +b.dataset.h; segOn($('rg'), b); draw(); };
    await draw();
  };

  /* ---------- Monitoring stations ---------- */
  P.stations = async function (main) {
    var D = AT.data, p = new URLSearchParams(location.search);
    main.innerHTML = '<section class="card"><div class="toolbar"><input class="input" id="f" placeholder="Search by ID, name or location" aria-label="Search stations" value="' + F.esc(p.get('q') || '') + '"><select class="input" id="stf" aria-label="Status"><option value="">All statuses</option><option>online</option><option>offline</option><option>maintenance</option></select><span class="muted" id="n"></span>' + (isStaff() ? '<button class="btn" id="add">' + AT.icon('plus', 16) + ' Add station</button>' : '') + '</div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Name</th><th>Location</th><th>Coordinates</th><th>Status</th><th>Last communication</th><th>PM2.5</th><th>PM10</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></section>';
    function draw() {
      var q = $('f').value.toLowerCase(), l = D.latestAll().filter(function (x) { return (!$('stf').value || x.s.status === $('stf').value) && (x.s.sensor_id + x.s.sensor_name + x.s.location).toLowerCase().indexOf(q) >= 0; });
      $('n').textContent = l.length + ' stations';
      $('tb').innerHTML = l.length ? l.map(function (x) { var s = x.s, r = x.r; return '<tr><td>' + F.esc(s.sensor_id) + '</td><td>' + F.esc(s.sensor_name) + '</td><td>' + F.esc(s.location) + '</td><td>' + s.latitude + ', ' + s.longitude + '</td><td>' + F.badge(s.status, s.status) + '</td><td>' + (s.last_seen ? F.dt(s.last_seen) : 'never') + '</td><td>' + (r ? F.num(r.pm25) : '--') + '</td><td>' + (r ? F.num(r.pm10) : '--') + '</td><td><button class="btn sm ghost" data-id="' + F.esc(s.sensor_id) + '">Details</button></td></tr>'; }).join('') : '<tr><td colspan="9">' + F.empty('No stations match your search.') + '</td></tr>';
    }
    function form(s) {
      s = s || { sensor_id: '', sensor_name: '', county: '', location: '', latitude: '', longitude: '', station_type: 'background', status: 'online' };
      var edit = !!s.id, fld = function (id, l, v, t) { return '<div class="field"><label for="' + id + '">' + l + '</label><input class="input" id="' + id + '" ' + (t || '') + ' value="' + F.esc(v) + '"></div>'; };
      AT.modal.open('<div class="form-modal"><h2>' + (edit ? 'Edit station' : 'Add station') + '</h2>' + fld('fn', 'Name', s.sensor_name) + '<div class="form-grid">' + fld('fc', 'Code (unique)', s.sensor_id) + fld('fy', 'County', s.county || '') + '</div>' + fld('fl', 'Location description', s.location) + '<div class="form-grid">' + fld('fa', 'Latitude', s.latitude, 'inputmode="decimal"') + fld('fo', 'Longitude', s.longitude, 'inputmode="decimal"') + '</div><div class="form-grid"><div class="field"><label for="ft">Type</label><select class="input" id="ft">' + opts(AT.C.STATION_TYPES, s.station_type) + '</select></div><div class="field"><label for="fs">Status</label><select class="input" id="fs">' + opts({ online: 'online', offline: 'offline', maintenance: 'maintenance' }, s.status) + '</select></div></div><p class="err" id="fe" style="color:var(--danger);font-size:13px"></p>' +
        '<div class="modal-actions">' + (edit && isAdmin() ? '<button class="btn danger" id="fd">Delete</button>' : '') + '<button class="btn" id="fsv">Save station</button></div></div>');
      $('fsv').onclick = async function () {
        var row = { name: $('fn').value.trim(), code: $('fc').value.trim(), county: $('fy').value.trim() || null, location: $('fl').value.trim() || null, latitude: +$('fa').value, longitude: +$('fo').value, station_type: $('ft').value, status: $('fs').value };
        var er = AT.val.station({ name: row.name, code: row.code, latitude: row.latitude, longitude: row.longitude });
        if (er.length) { $('fe').textContent = er.join(' '); return; }
        var r = edit ? await AT.sb.from('stations').update(row).eq('id', s.id) : await AT.sb.from('stations').insert(row);
        if (r.error) { $('fe').textContent = r.error.message; return; }
        await D.refresh(); AT.shell.badge(); AT.modal.close(); draw(); AT.toast('Station saved');
      };
      if ($('fd')) $('fd').onclick = async function () {
        if (!confirm('Delete this station and all its readings?')) return;
        var r = await AT.sb.from('stations').delete().eq('id', s.id);
        if (r.error) { $('fe').textContent = r.error.message; return; }
        await D.refresh(); AT.shell.badge(); AT.modal.close(); draw(); AT.toast('Station deleted');
      };
    }
    $('f').oninput = draw; $('stf').onchange = draw; draw();
    if ($('add')) $('add').onclick = function () { form(); };
    $('tb').onclick = function (e) {
      var b = e.target.closest('button[data-id]'); if (!b) return;
      var s = D.sensor(b.dataset.id), r = D.latest(s.sensor_id);
      AT.modal.open('<h2>' + F.esc(s.sensor_name) + '</h2><p>' + F.badge(s.status, s.status) + '</p><dl class="dl"><dt>Station ID</dt><dd>' + F.esc(s.sensor_id) + '</dd><dt>Location</dt><dd>' + F.esc(s.location) + '</dd><dt>Type</dt><dd>' + F.esc(AT.C.STATION_TYPES[s.station_type] || s.station_type || '--') + '</dd><dt>Coordinates</dt><dd>' + s.latitude + ', ' + s.longitude + '</dd><dt>Last seen</dt><dd>' + (s.last_seen ? F.dt(s.last_seen) : 'never') + '</dd><dt>PM2.5 / PM10</dt><dd>' + (r ? F.num(r.pm25) + ' / ' + F.num(r.pm10) + ' µg/m³' : '--') + '</dd><dt>AQI</dt><dd>' + (r ? r.aqi + ' (' + F.esc(r.category) + ')' : '--') + '</dd><dt>Data source</dt><dd>' + (r ? F.esc(r.data_source) : '--') + '</dd></dl><div class="toolbar"><a class="btn" href="live-map.html?sensor=' + encodeURIComponent(s.sensor_id) + '">Show on map</a><a class="btn ghost" href="air-quality.html?sensor=' + encodeURIComponent(s.sensor_id) + '">View trends</a>' + (isStaff() ? '<button class="btn ghost" id="ed">' + AT.icon('edit', 15) + ' Edit</button>' : '') + '</div>');
      if ($('ed')) $('ed').onclick = function () { form(s); };
    };
    AT.live = draw;
  };

  /* ---------- Alerts ---------- */
  P.alerts = async function (main) {
    var S = AT.settings.get(), types = Array.from(new Set(AT.alerts.all().map(function (a) { return a.alert_type; })));
    main.innerHTML = '<section class="card"><h2 class="card-h">Screening thresholds</h2><p>PM2.5 <b>' + S.pm25 + '</b> µg/m³ and PM10 <b>' + S.pm10 + '</b> µg/m³. <a href="settings.html">Change in Settings</a></p><p class="muted">' + F.esc(AT.C.REF) + '</p></section>' +
      '<section class="card" style="margin-top:16px"><div class="toolbar"><select class="input" id="fs"><option value="">All priorities</option><option>high</option><option>medium</option><option>low</option></select><select class="input" id="fa"><option value="">All statuses</option><option>open</option><option>reviewed</option></select><select class="input" id="ft"><option value="">All categories</option>' + types.map(function (t) { return '<option>' + F.esc(t) + '</option>'; }).join('') + '</select><span class="muted" id="n"></span></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Priority</th><th>Category</th><th>Station</th><th>Description</th><th>Time</th><th>Status</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></section>';
    function draw() {
      var l = AT.alerts.all().filter(function (a) { return (!$('fs').value || a.severity === $('fs').value) && (!$('fa').value || a.status === $('fa').value) && (!$('ft').value || a.alert_type === $('ft').value); });
      $('n').textContent = l.length + ' alerts';
      $('tb').innerHTML = l.length ? l.map(function (a) { var s = AT.data.sensor(a.sensor_id); return '<tr><td>' + F.badge(a.severity, a.severity) + '</td><td>' + F.esc(a.alert_type) + '</td><td>' + F.esc(a.sensor_id) + '<br><span class="muted">' + F.esc(s ? s.location : '') + '</span></td><td>' + F.esc(a.description) + '</td><td>' + F.dt(a.timestamp) + '</td><td>' + F.badge(a.status, a.status === 'open' ? 'mod' : 'reviewed') + '</td><td>' + (a.status === 'open' ? '<button class="btn sm" data-id="' + F.esc(a.alert_id) + '">Mark reviewed</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="7">' + F.empty('No alerts match these filters.') + '</td></tr>';
    }
    ['fs', 'fa', 'ft'].forEach(function (i) { $(i).onchange = draw; });
    $('tb').onclick = async function (e) { var b = e.target.closest('button[data-id]'); if (!b) return; b.disabled = true; await AT.alerts.review(b.dataset.id); AT.shell.badge(); draw(); AT.toast('Alert marked as reviewed'); };
    draw(); AT.live = draw;
  };

  /* ---------- Reports and analytics ---------- */
  P.reports = async function (main) {
    var h = 24, rows = [];
    main.innerHTML = '<div class="toolbar no-print"><div class="seg" id="pr">' + [['Daily', 24], ['Weekly', 168], ['Monthly', 720]].map(function (x) { return '<button data-h="' + x[1] + '" class="' + (x[1] === 24 ? 'on' : '') + '">' + x[0] + '</button>'; }).join('') + '</div><button class="btn ghost" id="csv">Export CSV</button><button class="btn" id="pt">Print report</button></div><div id="out"></div>';
    async function draw() {
      var out = $('out'), st;
      out.innerHTML = '<div class="state"><span class="spinner"></span></div>';
      try { st = await AT.data.stats(h); } catch (e) { out.innerHTML = '<div class="state err">' + F.esc(e.message) + '</div>'; return; }
      var mx = Math.max.apply(null, st.map(function (x) { return x.readings; }).concat([1])), al = AT.alerts.all(), ty = {};
      al.forEach(function (a) { ty[a.alert_type] = (ty[a.alert_type] || 0) + 1; });
      rows = [['Station', 'Name', 'Readings', 'Mean PM2.5', 'Max PM2.5', 'Mean PM10', 'Readings above PM2.5 threshold', 'Data completeness %']].concat(st.map(function (x) { return [x.code, x.name, x.readings, F.num(x.mean_pm25), F.num(x.max_pm25), F.num(x.mean_pm10), x.above_threshold, Math.round(100 * x.readings / mx)]; }));
      out.innerHTML = '<div class="dash"><section class="card c6"><h2 class="card-h">Mean PM2.5 by station</h2><div class="chart sm"><canvas id="b1"></canvas></div></section><section class="card c6"><h2 class="card-h">Alerts by category</h2><div class="chart sm"><canvas id="b2"></canvas></div></section>' +
        '<section class="card c12"><h2 class="card-h">Station comparison and operational performance</h2><div class="table-wrap"><table class="table"><thead><tr>' + rows[0].map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.slice(1).map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + F.esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div><p class="muted" style="margin-top:10px">Completeness compares each station with the most complete station in the period. Not an official assessment.</p></section>' +
        '<section class="card c12"><h2 class="card-h">Alert statistics</h2><p>' + al.length + ' alerts in total: ' + al.filter(function (a) { return a.status === 'open'; }).length + ' open, ' + al.filter(function (a) { return a.status === 'reviewed'; }).length + ' reviewed.</p></section></div>';
      AT.charts.draw('b1', st.map(function (x) { return x.code; }), [{ label: 'Mean PM2.5 (µg/m³)', data: st.map(function (x) { return x.mean_pm25 ? +Number(x.mean_pm25).toFixed(1) : 0; }), color: '--brand' }], { type: 'bar', unit: 'µg/m³' });
      AT.charts.draw('b2', Object.keys(ty), [{ label: 'Alerts', data: Object.keys(ty).map(function (k) { return ty[k]; }), color: '#0ea5e9' }], { type: 'bar' });
    }
    $('pr').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; h = +b.dataset.h; segOn($('pr'), b); draw(); };
    $('csv').onclick = function () { var t = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = 'airtrack-report-' + h + 'h.csv'; a.click(); AT.toast('CSV exported'); };
    $('pt').onclick = function () { window.print(); };
    await draw();
  };

  /* ---------- Community reports ---------- */
  P.community = async function (main) {
    var D = AT.data, mp = null, now = new Date();
    var f = function (id, l, x) { return '<div class="field"><label for="' + id + '">' + l + '</label>' + x + '<span class="err" id="e_' + id + '"></span></div>'; };
    main.innerHTML = '<div class="dash"><section class="card c5"><h2 class="card-h">Report an observation</h2><form id="rf" novalidate>' +
      f('category', 'Incident category', '<select class="input" id="category"><option value="">Choose a category</option>' + opts(AT.C.CATEGORIES) + '</select>') +
      f('description', 'Description', '<textarea class="input" id="description" rows="3"></textarea>') + f('location', 'Location', '<input class="input" id="location" placeholder="Place or landmark">') +
      '<div class="form-grid">' + f('lat', 'Latitude', '<input class="input" id="lat" inputmode="decimal">') + f('lng', 'Longitude', '<input class="input" id="lng" inputmode="decimal">') + '</div><button class="btn ghost sm" type="button" id="gps" style="margin-bottom:14px">' + AT.icon('locate', 14) + ' Use my location</button>' +
      f('time', 'Date and time', '<input class="input" id="time" type="datetime-local">') + f('photo', 'Photo (optional)', '<input class="input" id="photo" type="file" accept="image/*">') + '<button class="btn" type="submit" id="rsub">Submit report</button></form><div class="note" id="ok" hidden></div></section>' +
      '<section class="card c7"><h2 class="card-h">Community reports</h2><div id="rm" class="map" style="margin-bottom:14px"></div><div id="rl"></div><p class="muted">Citizen reports are unverified observations, not confirmed pollution incidents.</p></section></div>';
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset()); $('time').value = now.toISOString().slice(0, 16);
    function list() {
      var l = D.reports();
      $('rl').innerHTML = '<ul class="list">' + (l.length ? l.map(function (r) {
        return '<li><span><b>' + F.esc(r.category) + '</b><br>' + F.esc(r.description) + '<br><span class="muted">' + F.esc(r.location) + ' · ' + F.dt(r.timestamp) + ' · ' + F.esc(r.reporter) + '</span>' + (r.photo_url ? '<br><a href="' + F.esc(r.photo_url) + '" target="_blank" rel="noopener">View photo</a>' : '') + '</span><span style="text-align:right">' +
          (isAdmin() ? '<select class="input inline-select" data-rid="' + r.db_id + '" aria-label="Report status">' + opts(AT.C.REPORT_STATUS, r.status_key) + '</select>' : F.badge(r.status, 'mod')) + '<br><button class="btn ghost sm" data-ll="' + r.latitude + ',' + r.longitude + '" style="margin-top:6px">Map</button></span></li>';
      }).join('') : '<li class="muted">No reports yet.</li>') + '</ul>';
      if (mp) mp.remove(); mp = AT.map.create('rm', { preview: true, only: ['reports', 'sensors'] });
    }
    list();
    $('rl').onclick = function (e) { var b = e.target.closest('button[data-ll]'); if (b && mp) { mp.fly(b.dataset.ll.split(',').map(Number)); $('rm').scrollIntoView({ behavior: 'smooth', block: 'center' }); } };
    $('rl').onchange = async function (e) { var s = e.target.closest('select[data-rid]'); if (!s) return; try { await D.setReportStatus(+s.dataset.rid, s.value); list(); AT.toast('Report status updated'); } catch (er) { AT.toast(er.message, true); } };
    $('gps').onclick = function () { if (!navigator.geolocation) return AT.toast('Location is not available in this browser.', true); navigator.geolocation.getCurrentPosition(function (p) { $('lat').value = p.coords.latitude.toFixed(5); $('lng').value = p.coords.longitude.toFixed(5); }, function () { AT.toast('Location permission was denied. Enter coordinates manually.', true); }); };
    $('rf').onsubmit = async function (e) {
      e.preventDefault();
      var v = { category: $('category').value, description: $('description').value, location: $('location').value, lat: $('lat').value, lng: $('lng').value, time: $('time').value, photo: $('photo').files[0] }, er = AT.val.report(v);
      ['category', 'description', 'location', 'lat', 'time', 'photo'].forEach(function (k) { $('e_' + k).textContent = er[k] || ''; });
      if (Object.keys(er).length) return AT.toast('Fix the highlighted fields.', true);
      $('rsub').disabled = true;
      try {
        var url = v.photo ? await D.uploadPhoto(v.photo, AT.profile.id) : null;
        await D.addReport({ user_id: AT.profile.id, reporter_name: AT.profile.full_name || 'Anonymous', category: v.category, description: v.description.trim(), location: v.location.trim(), county: AT.profile.county || null, latitude: +v.lat, longitude: +v.lng, photo_url: url, status: 'pending' });
        $('ok').hidden = false; $('ok').textContent = 'Report submitted with status Unverified. An administrator will review it.'; $('rf').reset(); $('time').value = now.toISOString().slice(0, 16); AT.toast('Report submitted'); list();
      } catch (err) { AT.toast(err.message || 'The report could not be saved.', true); }
      $('rsub').disabled = false;
    };
    AT.live = list;
  };

  /* ---------- Settings, account and users ---------- */
  P.settings = async function (main) {
    var S = AT.settings.get(), pr = AT.profile, host = AT.cfg.SUPABASE_URL.replace(/^https?:\/\//, '');
    var ck = function (id, v, l) { return '<label class="row-check"><input type="checkbox" id="' + id + '" ' + (v ? 'checked' : '') + '> ' + l + '</label>'; };
    main.innerHTML = '<div class="dash"><section class="card c6"><h2 class="card-h">Appearance and units</h2><div class="field"><label for="th">Theme</label><select class="input" id="th"><option value="system">Follow my device</option><option value="light">Light</option><option value="dark">Dark</option></select></div>' +
      '<div class="field"><label for="un">Temperature units</label><select class="input" id="un"><option value="metric">Celsius</option><option value="imperial">Fahrenheit</option></select></div><h3>Dashboard</h3>' + ck('sp', S.showPreview, 'Show map preview on Overview') + ck('sa', S.showActivity, 'Show recent monitoring activity') + ck('nt', S.notify, 'Show in-app confirmation messages') + '</section>' +
      '<section class="card c6"><h2 class="card-h">Map layers shown by default</h2>' + Object.keys(AT.C.LAYER_NAMES).map(function (k) { return ck('l_' + k, S.layers[k], AT.C.LAYER_NAMES[k]); }).join('') + '</section>' +
      '<section class="card c6"><h2 class="card-h">Alert thresholds</h2><p class="muted">Reference: ' + F.esc(AT.C.REF) + '</p><div class="form-grid" style="margin-top:12px"><div class="field"><label for="t25">PM2.5 (µg/m³)</label><input class="input" id="t25" type="number" min="1" step=".1" value="' + S.pm25 + '"></div><div class="field"><label for="t10">PM10 (µg/m³)</label><input class="input" id="t10" type="number" min="1" step=".1" value="' + S.pm10 + '"></div></div></section>' +
      '<section class="card c6"><h2 class="card-h">Supabase connection</h2><dl class="dl"><dt>Project</dt><dd>' + F.esc(host) + '</dd><dt>Signed in as</dt><dd>' + F.esc(pr.email) + '</dd><dt>Role</dt><dd>' + F.esc(AT.ROLES[pr.role] || pr.role) + '</dd></dl><p class="muted" id="as">Status: connected</p><button class="btn ghost sm" id="tp" type="button" style="margin-top:10px">Test connection</button></section>' +
      '<section class="card c6"><h2 class="card-h">Your account</h2><div class="field"><label for="an">Full name</label><input class="input" id="an" value="' + F.esc(pr.full_name || '') + '"></div><div class="field"><label for="ap">Phone</label><input class="input" id="ap" placeholder="+254 7XX XXX XXX" value="' + F.esc(pr.phone || '') + '"></div><div class="field"><label for="ac">County</label><select class="input" id="ac">' + AT.COUNTIES.map(function (c) { return '<option' + (c === pr.county ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
      (pr.requested_role && pr.requested_role !== 'community' && pr.role === 'community' ? '<p class="muted">Requested role: ' + F.esc(AT.ROLES[pr.requested_role] || pr.requested_role) + ' (waiting for an administrator).</p>' : '') + '<button class="btn ghost sm" id="sa2" type="button">Save account</button></section>' +
      (isAdmin() ? '<section class="card c12"><h2 class="card-h">Users and roles</h2><div class="table-wrap"><table class="table"><thead><tr><th>Name</th><th>Email</th><th>County</th><th>Role</th><th>Requested</th><th>Access</th></tr></thead><tbody id="ut"><tr><td colspan="6">Loading users...</td></tr></tbody></table></div></section>' : '') + '</div>' +
      '<div class="toolbar" style="margin-top:16px"><button class="btn" id="sv">Save settings</button><button class="btn ghost" id="rs">Reset to defaults</button><span class="muted">Display settings are kept in this browser and with your account.</span></div>';
    $('th').value = window.ATTheme.get(); $('un').value = S.units;
    $('th').onchange = function () { window.ATTheme.set($('th').value); };
    $('sv').onclick = function () {
      var a = +$('t25').value, b = +$('t10').value; if (!(a > 0 && b > 0)) return AT.toast('Enter thresholds greater than zero.', true);
      var layers = {}; Object.keys(AT.C.LAYER_NAMES).forEach(function (k) { layers[k] = $('l_' + k).checked; });
      AT.settings.set({ units: $('un').value, showPreview: $('sp').checked, showActivity: $('sa').checked, notify: $('nt').checked, layers: layers, pm25: a, pm10: b });
      window.ATTheme.set($('th').value); AT.settings.push(); AT.shell.badge(); AT.toast('Settings saved');
    };
    $('rs').onclick = function () { AT.store.set('settings', {}); window.ATTheme.set('system'); AT.settings.push(); AT.toast('Defaults restored'); P.settings(main); };
    $('tp').onclick = async function () { $('as').textContent = 'Testing...'; var r = await AT.sb.from('stations').select('id', { count: 'exact', head: true }); $('as').textContent = r.error ? 'Status: ' + r.error.message : 'Status: connected (' + r.count + ' stations readable)'; };
    $('sa2').onclick = async function () {
      var r = await AT.sb.from('profiles').update({ full_name: $('an').value.trim(), phone: $('ap').value.trim() || null, county: $('ac').value }).eq('id', pr.id);
      if (r.error) return AT.toast(r.error.message, true);
      await AT.auth.profile(true); AT.profile = await AT.auth.profile(); AT.toast('Account saved');
    };
    if (isAdmin()) {
      var load = async function () {
        var r = await AT.sb.from('profiles').select('*').order('created_at', { ascending: false });
        if (r.error) { $('ut').innerHTML = '<tr><td colspan="6">' + F.esc(r.error.message) + '</td></tr>'; return; }
        $('ut').innerHTML = r.data.map(function (u) {
          var self = u.id === pr.id;
          return '<tr><td>' + F.esc(u.full_name || '-') + '</td><td>' + F.esc(u.email) + '</td><td>' + F.esc(u.county || '-') + '</td><td><select class="input inline-select" data-uid="' + u.id + '" data-f="role"' + (self ? ' disabled' : '') + '>' + opts(AT.ROLES, u.role) + '</select></td><td>' + (u.requested_role && u.requested_role !== u.role ? F.badge(AT.ROLES[u.requested_role] || u.requested_role, 'mod') : '-') + '</td><td><button class="btn sm ghost" data-uid="' + u.id + '" data-active="' + (u.active !== false) + '"' + (self ? ' disabled' : '') + '>' + (u.active !== false ? 'Active' : 'Suspended') + '</button></td></tr>';
        }).join('');
      };
      $('ut').onchange = async function (e) { var s = e.target.closest('select[data-uid]'); if (!s) return; var r = await AT.sb.from('profiles').update({ role: s.value }).eq('id', s.dataset.uid); AT.toast(r.error ? r.error.message : 'Role updated', !!r.error); load(); };
      $('ut').onclick = async function (e) { var b = e.target.closest('button[data-uid]'); if (!b) return; var r = await AT.sb.from('profiles').update({ active: b.dataset.active !== 'true' }).eq('id', b.dataset.uid); AT.toast(r.error ? r.error.message : 'Access updated', !!r.error); load(); };
      load();
    }
  };
})();
