/* Chart.js wrapper that re-themes when light or dark mode changes. */
(function () {
  var AT = window.AT;
  AT.charts = {
    _a: {}, _c: {},
    css: function (v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); },
    draw: function (id, labels, sets, o) {
      o = o || {};
      var c = document.getElementById(id); if (!c) return;
      this._a[id] = [id, labels, sets, o];
      if (typeof Chart === 'undefined') { c.parentNode.innerHTML = '<div class="state err">Charts could not load. Check your internet connection.</div>'; return; }
      if (this._c[id]) this._c[id].destroy();
      var tx = this.css('--text-3'), gr = this.css('--border');
      Chart.defaults.font.family = 'Inter,system-ui,sans-serif';
      var self = this;
      this._c[id] = new Chart(c, {
        type: o.type || 'line',
        data: { labels: labels, datasets: sets.map(function (s) { var col = s.color.charAt(0) === '#' ? s.color : self.css(s.color); return { label: s.label, data: s.data, borderColor: col, backgroundColor: col, borderWidth: 2, pointRadius: 0, tension: 0.3, borderDash: s.dash || [], borderRadius: o.type === 'bar' ? 6 : 0 }; }) },
        options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: sets.length > 1, labels: { color: tx, boxWidth: 12 } } }, scales: { x: { ticks: { color: tx, maxTicksLimit: 8 }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: tx }, grid: { color: gr }, title: { display: !!o.unit, text: o.unit, color: tx } } } }
      });
    }
  };
  window.addEventListener('at:theme', function () { Object.keys(AT.charts._a).forEach(function (k) { AT.charts.draw.apply(AT.charts, AT.charts._a[k]); }); });
})();
