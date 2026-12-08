/* Data layer: every page reads AIRTRACK data from Supabase through this module. */
(function () {
  var AT = window.AT, C = AT.C;
  var SEV = { unhealthy: 'medium', very_unhealthy: 'high', hazardous: 'high' };

  function fail(what, err) {
    var m = (err && err.message) || String(err);
    var e = new Error('Could not load ' + what + ': ' + m + '. If the tables are missing, run supabase/schema.sql in the Supabase SQL editor.');
    e.cause = err; return e;
  }
  async function q(what, p) { var r = await p; if (r.error) throw fail(what, r.error); return r.data || []; }

  AT.data = {
    _d: null, loadedAt: 0,
    async load() { if (!this._d) await this.refresh(); return this._d; },
    async refresh() {
      var sb = AT.sb;
      var res = await Promise.all([
        q('stations', sb.from('stations').select('*').order('code')),
        q('readings', sb.from('latest_readings').select('*')),
        q('alerts', sb.from('alerts').select('*').order('created_at', { ascending: false }).limit(100)),
        q('facilities', sb.from('facilities').select('*')),
        q('reports', sb.from('reports').select('*').order('created_at', { ascending: false }).limit(200)),
        q('pollution zones', sb.from('pollution_sites').select('*').order('created_at', { ascending: false }))
      ]);
      var byId = {};
      var sensors = res[0].map(function (s) {
        var o = { id: s.id, sensor_id: s.code, sensor_name: s.name, latitude: Number(s.latitude), longitude: Number(s.longitude), location: s.location || s.description || s.county || '', status: s.status, last_seen: s.last_seen, county: s.county, station_type: s.station_type };
        byId[s.id] = o; return o;
      });
      var latest = {};
      res[1].forEach(function (r) {
        var s = byId[r.station_id]; if (!s) return;
        latest[s.sensor_id] = { sensor_id: s.sensor_id, pm25: Number(r.pm25), pm10: Number(r.pm10), temperature: Number(r.temperature), humidity: Number(r.humidity), aqi: r.aqi, category: r.category, timestamp: r.recorded_at, _t: Date.parse(r.recorded_at), data_source: r.source || 'sensor' };
      });
      var alerts = res[2].map(function (a) {
        var s = byId[a.station_id];
        return { alert_id: 'DB-' + a.id, db_id: a.id, sensor_id: s ? s.sensor_id : '--', alert_type: 'Air quality alert', severity: SEV[a.severity] || 'medium', description: a.message, timestamp: a.created_at, status: a.status === 'active' ? 'open' : 'reviewed' };
      });
      var facilities = res[3].map(function (f) { return { facility_id: f.id, facility_name: f.facility_name, facility_type: f.facility_type, latitude: f.latitude == null ? null : Number(f.latitude), longitude: f.longitude == null ? null : Number(f.longitude), path: f.path }; });
      var reports = res[4].map(function (r) {
        return { report_id: 'CR-' + r.id, db_id: r.id, category: C.CATEGORIES[r.category] || r.category, category_key: r.category, description: r.description, location: r.location || r.county || '', latitude: Number(r.latitude), longitude: Number(r.longitude), timestamp: r.created_at, status: C.REPORT_STATUS[r.status] || r.status, status_key: r.status, reporter: r.reporter_name || 'Anonymous', photo_url: r.photo_url };
      });
      var zones = res[5].map(function (z) { return { id: z.id, name: z.name, category: z.category, severity: z.severity, description: z.description || '', latitude: Number(z.latitude), longitude: Number(z.longitude), buffer_m: Number(z.buffer_m), status: z.status, created_by: z.created_by, created_by_name: z.created_by_name || 'Unknown', created_at: z.created_at }; });
      this._d = { sensors: sensors, latest: latest, alerts: alerts, facilities: facilities, reports: reports, zones: zones };
      this.loadedAt = Date.now();
      return this._d;
    },
    sensors: function () { return this._d.sensors; },
    sensor: function (id) { return this._d.sensors.find(function (s) { return s.sensor_id === id; }); },
    latest: function (id) { return this._d.latest[id] || null; },
    latestAll: function () { var t = this; return this._d.sensors.map(function (s) { return { s: s, r: t.latest(s.sensor_id) }; }); },
    facilities: function () { return this._d.facilities; },
    reports: function () { return this._d.reports; },
    zones: function () { return this._d.zones; },
    async addZone(row) { var r = await AT.sb.from('pollution_sites').insert(row).select().single(); if (r.error) throw r.error; await this.refresh(); return r.data; },
    async updateZone(id, patch) { var r = await AT.sb.from('pollution_sites').update(patch).eq('id', id); if (r.error) throw r.error; await this.refresh(); },
    async deleteZone(id) { var r = await AT.sb.from('pollution_sites').delete().eq('id', id); if (r.error) throw r.error; await this.refresh(); },
    recent: function (n) { return Object.values(this._d.latest).sort(function (a, b) { return b._t - a._t; }).slice(0, n); },
    /* "demonstration" when every latest reading is simulated or seeded, "live" when any comes from a device. */
    source: function () { var v = Object.values(this._d.latest); return v.some(function (r) { return r.data_source === 'sensor'; }) ? 'live' : 'demo'; },
    kpis: function () {
      var on = this.latestAll().filter(function (x) { return x.s.status === 'online' && x.r; });
      var m = function (k) { return on.length ? on.reduce(function (s, x) { return s + x.r[k]; }, 0) / on.length : null; };
      return { pm25: m('pm25'), pm10: m('pm10'), temp: m('temperature'), rh: m('humidity'), online: on.length, total: this.sensors().length, alerts: AT.alerts.open().length };
    },
    /* Time series: one station, or 'all' for the network mean. Aggregated in the database. */
    async series(id, h) {
      var r = await AT.sb.rpc('readings_series', { p_code: id === 'all' ? null : id, p_hours: h, p_points: 120 });
      if (r.error) throw fail('readings', r.error);
      return (r.data || []).map(function (x) { return { _t: Date.parse(x.bucket), timestamp: x.bucket, pm25: Number(x.pm25), pm10: Number(x.pm10), temperature: Number(x.temperature), humidity: Number(x.humidity), n: x.n }; });
    },
    async stats(h) {
      var r = await AT.sb.rpc('station_stats', { p_hours: h, p_pm25_threshold: AT.settings.get().pm25 });
      if (r.error) throw fail('station statistics', r.error);
      return r.data || [];
    },
    /* Community reports */
    async addReport(row) { var r = await AT.sb.from('reports').insert(row).select().single(); if (r.error) throw r.error; await this.refresh(); return r.data; },
    async setReportStatus(id, status) { var r = await AT.sb.from('reports').update({ status: status }).eq('id', id); if (r.error) throw r.error; await this.refresh(); },
    async uploadPhoto(file, uid) {
      var path = uid + '/' + Date.now() + '-' + file.name.replace(/[^A-Za-z0-9._-]/g, '_');
      var up = await AT.sb.storage.from('report-photos').upload(path, file, { contentType: file.type || 'image/jpeg' });
      if (up.error) throw up.error;
      return AT.sb.storage.from('report-photos').getPublicUrl(path).data.publicUrl;
    }
  };

  /* Alerts: shared alerts raised by the database plus screening alerts from this user's thresholds. */
  AT.alerts = {
    derive: function () {
      var t = AT.settings.get(), out = [];
      AT.data.latestAll().forEach(function (x) {
        var s = x.s, r = x.r;
        if (s.status === 'offline') out.push({ alert_id: 'AUTO-' + s.sensor_id + '-offline', sensor_id: s.sensor_id, alert_type: 'Sensor offline', severity: 'high', description: 'No data is being received from this station.', timestamp: s.last_seen || new Date().toISOString(), status: 'open' });
        if (!r || s.status !== 'online') return;
        [['pm25', 'Elevated PM2.5'], ['pm10', 'Elevated PM10']].forEach(function (p) {
          if (r[p[0]] > t[p[0]]) out.push({ alert_id: 'AUTO-' + s.sensor_id + '-' + p[0], sensor_id: s.sensor_id, alert_type: p[1], severity: r[p[0]] > 2 * t[p[0]] ? 'high' : 'medium', description: 'Latest reading ' + r[p[0]] + ' µg/m³ is above your configured threshold of ' + t[p[0]] + ' µg/m³.', timestamp: r.timestamp, status: 'open' });
        });
      });
      return out;
    },
    all: function () {
      var rev = new Set(AT.store.get('reviewed', []));
      var l = AT.data._d.alerts.map(function (a) { return Object.assign({}, a); }).concat(this.derive());
      l.forEach(function (a) { if (rev.has(a.alert_id)) a.status = 'reviewed'; });
      return l.sort(function (a, b) { return String(b.timestamp).localeCompare(String(a.timestamp)); });
    },
    open: function () { return this.all().filter(function (a) { return a.status === 'open'; }); },
    async review(id) {
      var a = AT.data._d.alerts.find(function (x) { return x.alert_id === id; });
      if (a) {
        var r = await AT.sb.from('alerts').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('id', a.db_id);
        if (!r.error) { await AT.data.refresh(); return; }
      }
      var l = AT.store.get('reviewed', []); if (l.indexOf(id) < 0) l.push(id); AT.store.set('reviewed', l);
    }
  };
})();
