/* Leaflet GIS module used by the Live GIS Map, Overview preview and Community pages. */
(function () {
  var AT = window.AT, F = AT.fmt;
  AT.map = {
    create: function (id, o) {
      o = o || {};
      var el = document.getElementById(id);
      if (typeof L === 'undefined') { el.innerHTML = '<div class="state err">Map could not load. Check your internet connection.</div>'; return null; }
      var S = AT.settings.get(), D = AT.data;
      var on = function (k) { return (!o.only || o.only.indexOf(k) >= 0) && S.layers[k] !== false; };
      var map = L.map(id, { scrollWheelZoom: !o.preview }).setView(AT.C.MAP_CENTER, AT.C.MAP_ZOOM);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
      var G = {}, idx = [];
      var grp = function (k) { return G[k] = G[k] || L.layerGroup(); };
      var pin = function (c, t) { return L.divIcon({ className: '', html: '<div class="pin ' + c + '" title="' + F.esc(t) + '"></div>', iconSize: [16, 16] }); };

      function sensors() {
        var g = grp('sensors'); g.clearLayers(); idx = idx.filter(function (i) { return !i.sensor; });
        D.latestAll().forEach(function (x) {
          var s = x.s, r = x.r, lv = s.status === 'offline' || !r ? { k: 'off' } : F.level(r.pm25);
          var m = L.marker([s.latitude, s.longitude], { icon: L.divIcon({ className: '', html: '<div class="s-pin ' + lv.k + '">' + (r ? F.num(r.pm25, 0) : '--') + '</div>', iconSize: [38, 38] }) })
            .bindPopup('<b>' + F.esc(s.sensor_name) + '</b><br>' + F.esc(s.location) + '<br>Status: ' + s.status + '<br>' + (r ? 'PM2.5 ' + F.num(r.pm25) + ' / PM10 ' + F.num(r.pm10) + ' µg/m³<br>' + F.temp(r.temperature) + ', ' + F.num(r.humidity, 0) + '% RH<br>' + F.dt(r.timestamp) + '<br><i>' + (r.data_source === 'sensor' ? 'Sensor reading' : 'Demonstration data') + '</i>' : 'No data'));
          m.on('click', function () { if (o.onSelect) o.onSelect(s, r); });
          m.addTo(g); idx.push({ n: s.sensor_name + ' ' + s.sensor_id, m: m, ll: [s.latitude, s.longitude], sensor: true });
        });
      }
      if (on('sensors')) sensors();
      D.facilities().forEach(function (f) {
        var k = f.facility_type; if (!on(k)) return; var l;
        if (k === 'road') l = L.polyline(f.path, { color: '#4a5650', weight: 4, opacity: 0.8 });
        else if (k === 'hotspot') l = L.circle([f.latitude, f.longitude], { radius: 350, color: '#dc2626', weight: 2, fillColor: '#dc2626', fillOpacity: 0.18 });
        else l = L.marker([f.latitude, f.longitude], { icon: pin(k, f.facility_name) });
        l.bindPopup('<b>' + F.esc(f.facility_name) + '</b><br>' + k + ' (illustrative)').addTo(grp(k));
        if (f.latitude != null) idx.push({ n: f.facility_name, m: l, ll: [f.latitude, f.longitude] });
      });
      if (on('reports')) D.reports().forEach(function (r) {
        if (!isFinite(r.latitude) || !isFinite(r.longitude)) return;
        L.marker([r.latitude, r.longitude], { icon: pin('reports', r.category) }).bindPopup('<b>' + F.esc(r.category) + '</b><br>' + F.esc(r.description) + '<br><i>' + F.esc(r.status) + ': not a verified incident</i>').addTo(grp('reports'));
      });
      function zones() {
        var g = grp('zones'); g.clearLayers();
        D.zones().forEach(function (z) {
          if (z.status === 'resolved') return;
          var col = AT.C.ZONE_COLORS[z.severity] || '#ea580c';
          [[1, 0.1, 2, '6 5'], [0.5, 0.16, 1, null], [0.25, 0.28, 1, null]].forEach(function (k) { L.circle([z.latitude, z.longitude], { radius: z.buffer_m * k[0], color: col, weight: k[2], dashArray: k[3], fillColor: col, fillOpacity: k[1] }).addTo(g); });
          L.marker([z.latitude, z.longitude], { icon: L.divIcon({ className: '', html: '<div class="z-pin" style="background:' + col + '"></div>', iconSize: [18, 18] }) })
            .bindPopup('<b>' + F.esc(z.name) + '</b><br>' + F.esc(AT.C.ZONE_CATEGORIES[z.category] || z.category) + ' · ' + F.esc(AT.C.ZONE_SEVERITY[z.severity] || z.severity) + '<br>Buffer: ' + AT.geo.fmtDist(z.buffer_m) + ' (' + AT.geo.area(z.buffer_m) + ')<br><a href="pollution.html?zone=' + z.id + '">Impact analysis</a>').addTo(g);
          idx.push({ n: z.name, m: g, ll: [z.latitude, z.longitude], zone: true });
        });
      }
      if (on('zones')) zones();
      Object.keys(G).forEach(function (k) { G[k].addTo(map); });
      if (o.onClick) map.on('click', function (e) { o.onClick(e.latlng.lat, e.latlng.lng); });
      if (!o.preview) {
        L.control.layers(null, Object.keys(G).reduce(function (a, k) { a[AT.C.LAYER_NAMES[k]] = G[k]; return a; }, {}), { collapsed: true }).addTo(map);
        var lg = L.control({ position: 'bottomleft' });
        lg.onAdd = function () { var d = L.DomUtil.create('div', 'legend'); d.innerHTML = '<i style="background:#16a34a;border-radius:50%"></i>Low <i style="background:#ca8a04;border-radius:50%"></i>Moderate <i style="background:#dc2626;border-radius:50%"></i>High <i style="background:#9333ea;border-radius:50%"></i>Very high <i style="background:#7b8a80;border-radius:50%"></i>Offline<br>Circle value is PM2.5 µg/m³ against your threshold'; return d; };
        lg.addTo(map);
      }
      var pts = D.sensors().map(function (s) { return [s.latitude, s.longitude]; }).filter(function (p) { return isFinite(p[0]) && isFinite(p[1]); });
      if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 14 });
      setTimeout(function () { map.invalidateSize(); }, 200);
      return {
        map: map, remove: function () { map.remove(); }, fly: function (ll) { map.flyTo(ll, 16); },
        refresh: function () { if (on('sensors')) sensors(); if (on('zones')) zones(); },
        find: function (q) { q = q.toLowerCase(); var h = idx.find(function (i) { return i.n.toLowerCase().indexOf(q) >= 0; }); if (!h) return false; map.flyTo(h.ll, 16); if (h.m.openPopup) h.m.openPopup(); return true; }
      };
    }
  };
})();
