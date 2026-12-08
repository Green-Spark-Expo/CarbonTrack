/* Landing page: fills the "Live PM2.5" card from the database when it is reachable. */
(function () {
  var AT = window.AT;
  AT.site.init();
  var el = document.getElementById('livePm');
  if (!el || !AT.configured) return;
  function label(v) { return v <= 9 ? 'Good' : v <= 35.4 ? 'Moderate' : v <= 55.4 ? 'Unhealthy for sensitive groups' : v <= 125.4 ? 'Unhealthy' : v <= 225.4 ? 'Very unhealthy' : 'Hazardous'; }
  AT.sb.from('latest_readings').select('pm25,station_id').then(function (r) {
    var rows = (r && r.data) || [];
    if (!rows.length) return;
    var avg = rows.reduce(function (s, x) { return s + Number(x.pm25); }, 0) / rows.length;
    el.innerHTML = avg.toFixed(0) + ' &mu;g/m&sup3; &middot; ' + label(avg);
  }).catch(function () {});
})();
