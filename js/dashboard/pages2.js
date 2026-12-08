/* Pollution Zones (geolocate a polluted place and draw a buffer) and Connect a Sensor. */
(function () {
  var AT = window.AT, F = AT.fmt, P = AT.pages, C = AT.C;
  var $ = function (id) { return document.getElementById(id); };
  var opts = function (obj, sel) { return Object.keys(obj).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + F.esc(obj[k]) + '</option>'; }).join(''); };
  var copy = function (t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { AT.toast('Copied'); }, function () { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); AT.toast('Copied'); } catch (e) { AT.toast('Select the text and copy it manually.', true); } a.remove(); }); };

  /* ================= Pollution zones ================= */
  P.pollution = async function (main) {
    var D = AT.data, me = AT.profile, draft = null, prev = null, pin = null, selId = null;
    var canAdd = ['admin', 'operator', 'researcher'].indexOf(me.role) >= 0;
    var canEdit = function (z) { return AT.auth.isStaff(me) || z.created_by === me.id; };
    var catFromReport = { smoke: 'smoke', dust: 'dust', burning_waste: 'burning_waste', industrial_emission: 'industrial_emission', other: 'other' };

    main.innerHTML = '<div class="toolbar"><form id="gf" class="toolbar" style="margin:0;flex:1"><input class="input" id="gq" placeholder="Search a place in Kenya (town, estate, landmark)" aria-label="Search a place"><button class="btn" type="submit">Find place</button></form><button class="btn ghost" id="loc" type="button">' + AT.icon('locate', 15) + ' Use my location</button><button class="btn ghost" id="gj" type="button">' + AT.icon('download', 15) + ' Export GeoJSON</button></div>' +
      '<div class="map-wrap wide"><div id="pzmap" class="map lg"></div><aside class="stack-gap">' +
      (canAdd ? '<section class="card"><h2 class="card-h">Mark a polluted place</h2><p class="muted" style="margin-bottom:12px">Click the map, search a place or use your location. The blue circle is the buffer zone.</p>' +
        '<div class="field"><label for="zn">Name</label><input class="input" id="zn" placeholder="e.g. Waste burning behind the market"></div>' +
        '<div class="form-grid"><div class="field"><label for="zc">Type</label><select class="input" id="zc">' + opts(C.ZONE_CATEGORIES) + '</select></div><div class="field"><label for="zs">Severity</label><select class="input" id="zs">' + opts(C.ZONE_SEVERITY, 'moderate') + '</select></div></div>' +
        '<div class="field"><label for="zr">Buffer radius: <b id="zrl">500 m</b></label><input class="range" id="zr" type="range" min="50" max="5000" step="50" value="500"></div>' +
        '<div class="form-grid"><div class="field"><label for="zlat">Latitude</label><input class="input" id="zlat" inputmode="decimal"></div><div class="field"><label for="zlng">Longitude</label><input class="input" id="zlng" inputmode="decimal"></div></div>' +
        '<div class="field"><label for="zd">Notes</label><textarea class="input" id="zd" rows="2" placeholder="What is happening here?"></textarea></div>' +
        '<div class="field"><label for="zrep">Start from a community report</label><select class="input" id="zrep"><option value="">Choose a report (optional)</option>' + D.reports().filter(function (r) { return isFinite(r.latitude); }).map(function (r) { return '<option value="' + r.db_id + '">' + F.esc(r.category + ' - ' + r.location) + '</option>'; }).join('') + '</select></div>' +
        '<div id="zprev" class="note" style="margin:0 0 12px">Set a location to preview what falls inside the buffer.</div><button class="btn" id="zsave" type="button">Save zone</button><span class="err" id="zerr" style="color:var(--danger);font-size:13px;margin-left:8px"></span></section>'
        : '<section class="card"><h2 class="card-h">Pollution zones</h2><p class="muted">Everyone can view buffer zones. Researchers, station operators and administrators can add them.</p></section>') +
      '<section class="card" id="an" hidden></section><section class="card"><h2 class="card-h">Zones <span class="muted" id="zc2"></span></h2><div id="zl"></div></section></aside></div>' +
      '<p class="note">A buffer is a planning distance around a polluted place (outer ring 100%, middle 50%, inner 25%). It is not a dispersion model or an official exposure assessment.</p>';

    var mp = AT.map.create('pzmap', { onClick: function (la, ln) { if (canAdd) setDraft(la, ln); else AT.toast('You can view zones. Ask an administrator to enable zone creation for your role.'); } });
    if (!mp) return;
    var map = mp.map;

    function impactHtml(z) {
      var im = AT.geo.impact(z), peak = im.stations.filter(function (x) { return x.r; }).reduce(function (a, x) { return Math.max(a, x.r.pm25); }, 0);
      var by = function (t) { return im.facilities.filter(function (x) { return x.f.facility_type === t; }); };
      return '<div class="stat-row"><div><b>' + im.stations.length + '</b><span>stations</span></div><div><b>' + by('school').length + '</b><span>schools</span></div><div><b>' + by('health').length + '</b><span>health sites</span></div><div><b>' + by('settlement').length + '</b><span>settlements</span></div><div><b>' + im.reports.length + '</b><span>citizen reports</span></div><div><b>' + AT.geo.area(z.buffer_m) + '</b><span>area</span></div></div>' +
        (im.stations.length ? '<p class="muted">Highest PM2.5 inside the buffer now: <b>' + F.num(peak) + ' µg/m³</b></p>' : (im.nearest ? '<p class="muted">No station inside the buffer. Nearest: <b>' + F.esc(im.nearest.s.sensor_name) + '</b>, ' + AT.geo.fmtDist(im.nearest.d) + ' away (PM2.5 ' + F.num(im.nearest.r.pm25) + ' µg/m³).</p>' : ''));
    }
    function setDraft(la, ln) {
      draft = { lat: la, lng: ln };
      $('zlat').value = la.toFixed(5); $('zlng').value = ln.toFixed(5);
      if (prev) { map.removeLayer(prev); map.removeLayer(pin); }
      prev = L.circle([la, ln], { radius: +$('zr').value, color: '#0ea5e9', weight: 2, dashArray: '6 5', fillColor: '#0ea5e9', fillOpacity: 0.14 }).addTo(map);
      pin = L.circleMarker([la, ln], { radius: 7, color: '#fff', weight: 2, fillColor: '#0ea5e9', fillOpacity: 1 }).addTo(map);
      map.fitBounds(prev.getBounds(), { maxZoom: 16, padding: [30, 30] });
      $('zprev').innerHTML = '<b>Inside this buffer</b>' + impactHtml({ latitude: la, longitude: ln, buffer_m: +$('zr').value });
    }
    function refreshDraft() { if (!draft) return; var la = +$('zlat').value, ln = +$('zlng').value; if (AT.val.coords(la, ln)) setDraft(la, ln); }

    function list() {
      var z = D.zones();
      $('zc2').textContent = '(' + z.length + ')';
      $('zl').innerHTML = z.length ? z.map(function (x) {
        var col = C.ZONE_COLORS[x.severity] || '#ea580c';
        return '<div class="zone-item"><div class="row"><span><i class="zone-sw" style="background:' + col + '"></i><b>' + F.esc(x.name) + '</b><br><span class="muted">' + F.esc(C.ZONE_CATEGORIES[x.category] || x.category) + ' · ' + F.esc(C.ZONE_SEVERITY[x.severity] || x.severity) + ' · ' + AT.geo.fmtDist(x.buffer_m) + ' buffer</span></span>' + F.badge(C.ZONE_STATUS[x.status] || x.status, x.status === 'resolved' ? 'reviewed' : x.status === 'monitoring' ? 'mod' : 'high') + '</div>' +
          '<div class="chips"><button class="btn sm ghost" data-view="' + x.id + '">View buffer</button>' + (canEdit(x) ? '<select class="input inline-select" data-st="' + x.id + '" aria-label="Zone status">' + opts(C.ZONE_STATUS, x.status) + '</select><button class="btn sm danger" data-del="' + x.id + '">Delete</button>' : '') + '</div><span class="muted">Added by ' + F.esc(x.created_by_name) + ' · ' + F.ago(x.created_at) + '</span></div>';
      }).join('') : F.empty('No pollution zones yet. Click the map to mark the first one.');
    }
    function show(id) {
      var z = D.zones().find(function (x) { return x.id === +id; }); if (!z) return;
      selId = z.id;
      map.fitBounds(L.latLng(z.latitude, z.longitude).toBounds(z.buffer_m * 2.6), { maxZoom: 17 });
      $('an').hidden = false;
      $('an').innerHTML = '<h2 class="card-h">' + F.esc(z.name) + '</h2><p>' + F.badge(C.ZONE_SEVERITY[z.severity] || z.severity, z.severity === 'low' ? 'ok' : z.severity === 'moderate' ? 'mod' : 'high') + ' ' + F.badge(C.ZONE_CATEGORIES[z.category] || z.category) + '</p><p class="muted" style="margin:8px 0">' + F.esc(z.description || 'No notes.') + '</p><p class="muted">Centre ' + z.latitude.toFixed(5) + ', ' + z.longitude.toFixed(5) + ' · buffer ' + AT.geo.fmtDist(z.buffer_m) + '</p><h3 style="font-size:14px;margin-top:10px">Inside the buffer</h3>' + impactHtml(z) +
        (function () { var im = AT.geo.impact(z); var names = im.facilities.slice(0, 6).map(function (x) { return F.esc(x.f.facility_name) + ' (' + AT.geo.fmtDist(x.d) + ')'; }); return names.length ? '<p class="muted">' + names.join(', ') + '</p>' : ''; })() +
        '<div class="chips" style="margin-top:8px"><button class="btn sm ghost" id="anc" type="button">Close</button></div>';
      $('anc').onclick = function () { $('an').hidden = true; };
    }

    $('gf').onsubmit = async function (e) {
      e.preventDefault(); var q = $('gq').value.trim(); if (!q) return;
      if (mp.find(q)) return;
      try { var r = await AT.geo.search(q); if (!r) return AT.toast('No place found for "' + q + '".', true); if (canAdd) setDraft(r.lat, r.lng); else map.flyTo([r.lat, r.lng], 15); } catch (er) { AT.toast(er.message, true); }
    };
    $('loc').onclick = async function () { try { var p = await AT.geo.locate(); if (canAdd) setDraft(p.lat, p.lng); else map.flyTo([p.lat, p.lng], 15); AT.toast('Located within about ' + Math.round(p.acc) + ' m'); } catch (er) { AT.toast(er.message, true); } };
    $('gj').onclick = function () {
      var fc = { type: 'FeatureCollection', features: D.zones().map(function (z) { return { type: 'Feature', properties: { name: z.name, category: z.category, severity: z.severity, status: z.status, buffer_m: z.buffer_m }, geometry: { type: 'Polygon', coordinates: [AT.geo.ring(z.latitude, z.longitude, z.buffer_m)] } }; }) };
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(fc, null, 1)], { type: 'application/geo+json' })); a.download = 'airtrack-pollution-buffers.geojson'; a.click(); AT.toast('GeoJSON exported');
    };
    if (canAdd) {
      $('zr').oninput = function () { $('zrl').textContent = AT.geo.fmtDist(+$('zr').value); if (prev) { prev.setRadius(+$('zr').value); $('zprev').innerHTML = '<b>Inside this buffer</b>' + impactHtml({ latitude: draft.lat, longitude: draft.lng, buffer_m: +$('zr').value }); } };
      $('zlat').onchange = $('zlng').onchange = refreshDraft;
      $('zrep').onchange = function () { var r = D.reports().find(function (x) { return x.db_id === +$('zrep').value; }); if (!r) return; $('zn').value = r.category + ' near ' + r.location; $('zd').value = r.description; $('zc').value = catFromReport[r.category_key] || 'other'; setDraft(r.latitude, r.longitude); };
      $('zsave').onclick = async function () {
        var row = { name: $('zn').value.trim(), category: $('zc').value, severity: $('zs').value, description: $('zd').value.trim(), latitude: +$('zlat').value, longitude: +$('zlng').value, buffer_m: +$('zr').value, status: 'active', created_by: me.id, created_by_name: me.full_name || me.email };
        $('zerr').textContent = '';
        if (row.name.length < 3) return ($('zerr').textContent = 'Give the zone a name.');
        if (!AT.val.coords(row.latitude, row.longitude)) return ($('zerr').textContent = 'Set a location inside Kenya first.');
        $('zsave').disabled = true;
        try { var z = await D.addZone(row); if (prev) { map.removeLayer(prev); map.removeLayer(pin); prev = pin = draft = null; } ['zn', 'zd', 'zlat', 'zlng'].forEach(function (i) { $(i).value = ''; }); $('zprev').textContent = 'Zone saved. Set another location to add more.'; mp.refresh(); list(); show(z.id); AT.toast('Pollution zone saved'); }
        catch (er) { $('zerr').textContent = er.message || 'Could not save the zone.'; }
        $('zsave').disabled = false;
      };
    }
    $('zl').onclick = async function (e) { var v = e.target.closest('[data-view]'), d = e.target.closest('[data-del]'); if (v) show(v.dataset.view); if (d && confirm('Delete this pollution zone?')) { try { await D.deleteZone(+d.dataset.del); mp.refresh(); list(); $('an').hidden = true; AT.toast('Zone deleted'); } catch (er) { AT.toast(er.message, true); } } };
    $('zl').onchange = async function (e) { var s = e.target.closest('[data-st]'); if (!s) return; try { await D.updateZone(+s.dataset.st, { status: s.value }); mp.refresh(); list(); AT.toast('Zone status updated'); } catch (er) { AT.toast(er.message, true); } };
    list();
    var zp = new URLSearchParams(location.search).get('zone'); if (zp) show(zp);
    AT.live = function () { mp.refresh(); list(); };
  };

  /* ================= Connect a sensor ================= */
  AT.snippets = function (token) {
    var url = AT.cfg.SUPABASE_URL + '/rest/v1/rpc/ingest_by_token', key = AT.cfg.SUPABASE_ANON_KEY, tk = token || 'PASTE_YOUR_DEVICE_KEY';
    return {
      esp32: '// AIRTRACK ESP32 + PMS5003 + DHT22 sensor. Board: ESP32 Dev Module. Library: "DHT sensor library" by Adafruit.\n' +
        '// Wiring: PMS5003 TX -> GPIO16 (RX2), PMS5003 VCC -> 5V, GND -> GND. DHT22 data -> GPIO4.\n#include <WiFi.h>\n#include <WiFiClientSecure.h>\n#include <HTTPClient.h>\n#include <DHT.h>\n\n' +
        'const char* WIFI_SSID = "YOUR_WIFI_NAME";\nconst char* WIFI_PASS = "YOUR_WIFI_PASSWORD";\nconst char* URL = "' + url + '";\nconst char* API_KEY = "' + key + '";\nconst char* DEVICE_KEY = "' + tk + '";\nconst unsigned long EVERY_MS = 60000;\n\n' +
        'DHT dht(4, DHT22);\nuint8_t buf[32];\n\nbool readPMS(int &pm25, int &pm10) {\n  unsigned long t = millis();\n  while (millis() - t < 3000) {\n    if (Serial2.available() && Serial2.peek() != 0x42) { Serial2.read(); continue; }\n    if (Serial2.available() >= 32) {\n      Serial2.readBytes(buf, 32);\n      uint16_t sum = 0;\n      for (int i = 0; i < 30; i++) sum += buf[i];\n      if (buf[1] != 0x4D || sum != (uint16_t)((buf[30] << 8) | buf[31])) continue;\n      pm25 = (buf[12] << 8) | buf[13];\n      pm10 = (buf[14] << 8) | buf[15];\n      return true;\n    }\n  }\n  return false;\n}\n\n' +
        'void setup() {\n  Serial.begin(115200);\n  Serial2.begin(9600, SERIAL_8N1, 16, -1);\n  dht.begin();\n  WiFi.begin(WIFI_SSID, WIFI_PASS);\n  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }\n  Serial.println("\\nWiFi connected");\n}\n\n' +
        'void loop() {\n  if (WiFi.status() != WL_CONNECTED) { WiFi.reconnect(); delay(5000); return; }\n  int pm25 = 0, pm10 = 0;\n  if (readPMS(pm25, pm10)) {\n    float t = dht.readTemperature(), h = dht.readHumidity();\n    String body = String("{\\"p_token\\":\\"") + DEVICE_KEY + "\\",\\"p_pm25\\":" + pm25 + ",\\"p_pm10\\":" + pm10;\n    if (!isnan(t)) body += ",\\"p_temperature\\":" + String(t, 1);\n    if (!isnan(h)) body += ",\\"p_humidity\\":" + String(h, 1);\n    body += "}";\n    WiFiClientSecure client;\n    client.setInsecure();  // quick start; pin the certificate for production\n    HTTPClient http;\n    http.begin(client, URL);\n    http.addHeader("Content-Type", "application/json");\n    http.addHeader("apikey", API_KEY);\n    int code = http.POST(body);\n    Serial.printf("PM2.5=%d PM10=%d -> HTTP %d\\n", pm25, pm10, code);\n    http.end();\n  } else {\n    Serial.println("PMS5003 not responding");\n  }\n  delay(EVERY_MS);\n}\n',
      curl: 'curl -X POST "' + url + '" \\\n  -H "apikey: ' + key + '" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"p_token":"' + tk + '","p_pm25":18.2,"p_pm10":31.0,"p_temperature":22.4,"p_humidity":61}\'\n',
      python: '# pip install requests\nimport requests\n\nURL = "' + url + '"\nAPI_KEY = "' + key + '"\nDEVICE_KEY = "' + tk + '"\n\ndef send(pm25, pm10, temperature=None, humidity=None):\n    r = requests.post(URL, timeout=15,\n        headers={"apikey": API_KEY, "Content-Type": "application/json"},\n        json={"p_token": DEVICE_KEY, "p_pm25": pm25, "p_pm10": pm10,\n              "p_temperature": temperature, "p_humidity": humidity})\n    r.raise_for_status()\n    return r.json()\n\nprint(send(18.2, 31.0, 22.4, 61))\n'
    };
  };

  P.devices = async function (main) {
    var D = AT.data, staff = AT.auth.isStaff(AT.profile), code = null, token = null, tab = 'esp32', opened = Date.now(), timer = null;
    var fleet = function () {
      return '<section class="card"><h2 class="card-h">Station connectivity</h2><div class="table-wrap"><table class="table"><thead><tr><th>Station</th><th>Status</th><th>Last reading</th><th>Source</th><th>Connection</th></tr></thead><tbody>' + D.latestAll().map(function (x) {
        var live = x.r && Date.now() - x.r._t < 15 * 60000;
        return '<tr><td>' + F.esc(x.s.sensor_id) + '<br><span class="muted">' + F.esc(x.s.sensor_name) + '</span></td><td>' + F.badge(x.s.status, x.s.status) + '</td><td>' + (x.r ? F.ago(x.r.timestamp) : 'never') + '</td><td>' + (x.r ? F.esc(x.r.data_source) : '--') + '</td><td>' + (live ? F.badge('Receiving', 'ok') : F.badge('Silent', 'mod')) + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';
    };
    if (!staff) { main.innerHTML = '<section class="card"><h2 class="card-h">Connect a sensor</h2><p>Station operators and administrators create device keys and connect sensors. Ask one of them to open this page, or request the Station Operator role from an administrator.</p></section><div style="margin-top:16px">' + fleet() + '</div>'; return; }

    main.innerHTML = '<div class="steps-list">' +
      '<section class="card step-card"><h2>Choose or add the station</h2><p class="muted">Each sensor belongs to one station on the map.</p><div class="toolbar" style="margin-top:12px"><select class="input" id="dst" aria-label="Station"></select></div>' +
      '<div id="newst" hidden><div class="form-grid"><div class="field"><label for="nn">Station name</label><input class="input" id="nn" placeholder="e.g. Karatina Market"></div><div class="field"><label for="nc">Code</label><input class="input" id="nc"></div></div><div class="form-grid"><div class="field"><label for="na">Latitude</label><input class="input" id="na" inputmode="decimal"></div><div class="field"><label for="no">Longitude</label><input class="input" id="no" inputmode="decimal"></div></div><div class="toolbar"><button class="btn ghost" type="button" id="nl">' + AT.icon('locate', 15) + ' Use my location</button><button class="btn" type="button" id="ns">Create station</button><span id="ne" style="color:var(--danger);font-size:13px"></span></div></div></section>' +
      '<section class="card step-card"><h2>Create the device key</h2><p class="muted">The key is the only secret the sensor needs. Keep it private.</p><div class="toolbar" style="margin-top:12px"><button class="btn" id="mk" type="button">Create a new key</button></div><div id="keys"></div></section>' +
      '<section class="card step-card"><h2>Copy the code to your sensor</h2><div class="seg" id="tabs"><button data-t="esp32" class="on">ESP32 (Arduino)</button><button data-t="curl">cURL</button><button data-t="python">Python</button></div><div class="code-head"><span class="muted" id="kuse"></span><button class="btn sm ghost" id="cp" type="button">Copy code</button></div><pre class="code" id="code" tabindex="0"></pre></section>' +
      '<section class="card step-card"><h2>Check that data arrives</h2><p class="muted">Power the sensor, or send a test reading from here.</p><div class="toolbar" style="margin-top:12px"><button class="btn ghost" id="tst" type="button">Send a test reading</button></div><div class="wait" id="wait">' + AT.icon('loader', 18, 'spin') + ' Waiting for the first reading...</div></section></div><div style="margin-top:16px">' + fleet() + '</div>';

    function fillStations(sel) {
      $('dst').innerHTML = D.sensors().map(function (s) { return '<option value="' + F.esc(s.sensor_id) + '">' + F.esc(s.sensor_id + ' - ' + s.sensor_name) + '</option>'; }).join('') + '<option value="__new">+ Add a new station</option>';
      if (sel) $('dst').value = sel;
      code = $('dst').value; $('newst').hidden = code !== '__new';
    }
    function showCode() { $('code').textContent = AT.snippets(token)[tab]; $('kuse').textContent = token ? 'Using key ' + token.slice(0, 8) + '...' : 'Create or choose a key above and it fills in here.'; }
    async function loadKeys() {
      if (!code || code === '__new') { $('keys').innerHTML = ''; return; }
      var s = D.sensor(code), r = await AT.sb.from('device_tokens').select('*').eq('station_id', s.id).order('created_at', { ascending: false });
      var rows = r.data || [];
      if (!token && rows.length) token = rows[0].token;
      $('keys').innerHTML = rows.length ? '<div class="table-wrap" style="margin-top:12px"><table class="table"><thead><tr><th>Key</th><th>Label</th><th>Last used</th><th></th></tr></thead><tbody>' + rows.map(function (k) { return '<tr><td><code>' + F.esc(k.token.slice(0, 10)) + '...</code></td><td>' + F.esc(k.label || '') + '</td><td>' + (k.last_used_at ? F.ago(k.last_used_at) : 'never') + '</td><td><div class="chips"><button class="btn sm" data-use="' + F.esc(k.token) + '">' + (k.token === token ? 'In use' : 'Use') + '</button><button class="btn sm ghost" data-cp="' + F.esc(k.token) + '">Copy key</button><button class="btn sm danger" data-rv="' + F.esc(k.token) + '">Revoke</button></div></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted" style="margin-top:10px">No keys for this station yet.</p>';
      showCode();
    }
    async function poll() {
      if (!code || code === '__new') return;
      var s = D.sensor(code); if (!s) return;
      var r = await AT.sb.from('readings').select('pm25,pm10,source,recorded_at').eq('station_id', s.id).order('recorded_at', { ascending: false }).limit(1);
      var x = r.data && r.data[0], w = $('wait'); if (!w) return;
      if (x && x.source === 'sensor' && Date.parse(x.recorded_at) > opened) { w.className = 'wait good'; w.innerHTML = AT.icon('checkc', 18) + ' <span>Your sensor is connected. Last reading ' + F.ago(x.recorded_at) + ': PM2.5 ' + F.num(x.pm25) + ', PM10 ' + F.num(x.pm10) + ' µg/m³.</span>'; }
      else if (x && x.source === 'test' && Date.parse(x.recorded_at) > opened) { w.className = 'wait good'; w.innerHTML = AT.icon('checkc', 18) + ' <span>The test reading arrived (PM2.5 ' + F.num(x.pm25) + '). The connection works. Now power on the sensor.</span>'; }
      else { w.className = 'wait'; w.innerHTML = AT.icon('loader', 18, 'spin') + ' Waiting for the first reading from this station...'; }
    }
    fillStations(); await loadKeys(); showCode();
    $('dst').onchange = async function () { code = $('dst').value; token = null; $('newst').hidden = code !== '__new'; if (code === '__new') { $('nc').value = 'ST' + String(D.sensors().length + 1).padStart(3, '0'); } opened = Date.now(); await loadKeys(); showCode(); poll(); };
    $('nl').onclick = async function () { try { var p = await AT.geo.locate(); $('na').value = p.lat.toFixed(5); $('no').value = p.lng.toFixed(5); } catch (e) { AT.toast(e.message, true); } };
    $('ns').onclick = async function () {
      var row = { name: $('nn').value.trim(), code: $('nc').value.trim(), latitude: +$('na').value, longitude: +$('no').value, station_type: 'background', status: 'online', county: AT.profile.county || null };
      var er = AT.val.station({ name: row.name, code: row.code, latitude: row.latitude, longitude: row.longitude }); if (er.length) { $('ne').textContent = er.join(' '); return; }
      var r = await AT.sb.from('stations').insert(row); if (r.error) { $('ne').textContent = r.error.message; return; }
      await D.refresh(); AT.shell.badge(); fillStations(row.code); token = null; opened = Date.now(); await loadKeys(); AT.toast('Station created');
    };
    $('mk').onclick = async function () {
      if (!code || code === '__new') return AT.toast('Create or choose a station first.', true);
      $('mk').disabled = true;
      var r = await AT.sb.rpc('create_device_token', { p_station_code: code, p_label: 'device for ' + code });
      $('mk').disabled = false;
      if (r.error) return AT.toast(r.error.message, true);
      token = r.data; opened = Date.now(); await loadKeys(); showCode(); AT.toast('Device key created');
    };
    $('keys').onclick = async function (e) {
      var u = e.target.closest('[data-use]'), c = e.target.closest('[data-cp]'), v = e.target.closest('[data-rv]');
      if (u) { token = u.dataset.use; await loadKeys(); showCode(); }
      if (c) copy(c.dataset.cp);
      if (v && confirm('Revoke this key? Any sensor using it will stop sending data.')) { var r = await AT.sb.from('device_tokens').delete().eq('token', v.dataset.rv); if (r.error) return AT.toast(r.error.message, true); if (token === v.dataset.rv) token = null; await loadKeys(); showCode(); AT.toast('Key revoked'); }
    };
    $('tabs').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.dataset.t; $('tabs').querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); showCode(); };
    $('cp').onclick = function () { copy($('code').textContent); };
    $('tst').onclick = async function () {
      if (!token) return AT.toast('Create or choose a device key first.', true);
      var r = await AT.sb.rpc('ingest_by_token', { p_token: token, p_pm25: 12.5, p_pm10: 21.0, p_temperature: 22, p_humidity: 58, p_source: 'test' });
      if (r.error) return AT.toast(r.error.message, true);
      AT.toast('Test reading sent'); poll();
    };
    poll(); timer = setInterval(poll, 5000);
    AT.live = null;
  };
})();
