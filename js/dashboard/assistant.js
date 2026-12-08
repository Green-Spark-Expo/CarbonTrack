/* AIRTRACK AI: a rule-based assistant that answers from the live data already loaded in the page. */
(function () {
  var AT = window.AT, F = AT.fmt;
  function cat(a) { return a <= 50 ? 'Good' : a <= 100 ? 'Moderate' : a <= 150 ? 'Unhealthy for Sensitive Groups' : a <= 200 ? 'Unhealthy' : a <= 300 ? 'Very Unhealthy' : 'Hazardous'; }
  function tips(a) {
    if (a <= 50) return 'Air quality is good - a great time for outdoor activity and ventilating indoor spaces.';
    if (a <= 100) return 'Air quality is acceptable. Unusually sensitive people should consider reducing prolonged outdoor exertion.';
    if (a <= 150) return 'Sensitive groups (children, elderly, asthma/respiratory patients) should limit prolonged outdoor exertion, and consider a well-fitted mask (N95/KN95) outdoors.';
    if (a <= 200) return 'Everyone should reduce prolonged outdoor exertion. Wear a mask outdoors, close windows, and run an air purifier if available.';
    if (a <= 300) return 'Avoid outdoor activity. Keep windows closed, use air purifiers, wear a well-fitted N95 mask if you must go outside, and keep children/elderly indoors.';
    return 'Hazardous conditions: stay indoors, seal windows/doors, use air purifiers, avoid any physical exertion outdoors, and seek medical help if experiencing breathing difficulty.';
  }
  function reply(message) {
    var m = message.toLowerCase(), D = AT.data, st = D.sensors(), rd = D.latestAll().filter(function (x) { return x.r; });
    var named = st.find(function (s) { return m.indexOf(s.sensor_name.toLowerCase()) >= 0 || m.indexOf(s.sensor_id.toLowerCase()) >= 0 || (s.county && m.indexOf(s.county.toLowerCase()) >= 0); });
    if (/hello|hi there|^hi$|good morning|good afternoon|habari|mambo/.test(m)) return "Hello! I'm AIRTRACK AI, your environmental assistant. Ask me about PM2.5/PM10 readings, pollution hotspots, a specific station, trends, or how to protect yourself from air pollution.";
    if (/pm2\.?5/.test(m) && /what|mean|explain|define/.test(m)) return 'PM2.5 refers to fine particulate matter smaller than 2.5 micrometres in diameter - about 30x thinner than a human hair. These particles penetrate deep into the lungs and bloodstream and come from vehicle exhaust, biomass/charcoal burning, industrial emissions, and dust. WHO guidelines recommend an annual average below 5 ug/m3.';
    if (/pm10/.test(m) && /what|mean|explain|define/.test(m)) return 'PM10 refers to inhalable particulate matter up to 10 micrometres in diameter, including dust, pollen, mould, and construction/road debris alongside combustion particles. It mainly affects the upper respiratory tract and can aggravate asthma. WHO recommends an annual average below 15 ug/m3.';
    if (/how many station|list station|all station|stations? (do you have|available)/.test(m)) return 'AIRTRACK currently has ' + st.length + ' monitoring stations, ' + st.filter(function (s) { return s.status === 'online'; }).length + ' online right now: ' + st.slice(0, 8).map(function (s) { return s.sensor_name; }).join(', ') + (st.length > 8 ? '...' : '') + '.';
    if (named) {
      var r = D.latest(named.sensor_id);
      if (!r) return "I don't have recent readings for " + named.sensor_name + ' yet. It may be newly installed or currently offline.';
      return named.sensor_name + ' - AQI ' + r.aqi + ' (' + cat(r.aqi) + '). PM2.5: ' + r.pm25 + ' ug/m3, PM10: ' + r.pm10 + ' ug/m3, Temperature: ' + r.temperature + '°C, Humidity: ' + r.humidity + '%. ' + tips(r.aqi);
    }
    if (/hotspot|worst|highest pollution|most polluted|elevated pollution|dirtiest/.test(m)) {
      var top = rd.slice().sort(function (a, b) { return b.r.aqi - a.r.aqi; }).slice(0, 3);
      return 'Current pollution hotspots in the network:\n' + top.map(function (x) { return x.s.sensor_name + ' - AQI ' + x.r.aqi + ' (' + cat(x.r.aqi) + ')'; }).join('\n') + '\nThese areas likely need reduced outdoor exertion and closer monitoring.';
    }
    if (/alert|warning/.test(m)) {
      var o = AT.alerts.open();
      if (!o.length) return 'There are no open alerts right now. Air quality is within your screening thresholds at all online stations.';
      return 'There ' + (o.length === 1 ? 'is' : 'are') + ' ' + o.length + ' open alert(s):\n' + o.slice(0, 5).map(function (a) { return a.sensor_id + ': ' + a.alert_type + ' (' + a.severity + ')'; }).join('\n');
    }
    if (/trend|history|improv|worse|getting (better|worse)/.test(m)) {
      if (!rd.length) return 'I do not have enough data yet to describe a trend.';
      var avg = rd.reduce(function (s, x) { return s + x.r.aqi; }, 0) / rd.length;
      return 'Across the network, the current average AQI is ' + avg.toFixed(0) + ' (' + cat(avg) + '). Open Air Quality or Reports and Analytics for 24-hour, 7-day and 30-day trends.';
    }
    if (/reduce|protect|exposure|mask|avoid|tips|advice|safe/.test(m)) {
      var av = rd.length ? rd.reduce(function (s, x) { return s + x.r.aqi; }, 0) / rd.length : 50;
      return 'General guidance based on current conditions (average AQI ' + av.toFixed(0) + '): ' + tips(av) + ' Additional tips: avoid burning waste, use clean cooking fuel, ventilate when outdoor air is clean, and check AIRTRACK before outdoor exercise.';
    }
    if (/thank/.test(m)) return "You're welcome! Stay safe and keep checking AIRTRACK for the latest air quality updates.";
    return "I can help with: explaining PM2.5/PM10, live readings for a specific station, pollution hotspots, open alerts, trends, and tips to reduce exposure. Try asking 'What is the air quality at Town Centre?' or 'Which areas have the worst pollution right now?'";
  }

  AT.assistant = {
    mount: function () {
      if (document.getElementById('aiFab')) return;
      var fab = document.createElement('button'); fab.id = 'aiFab'; fab.className = 'ai-fab'; fab.setAttribute('aria-label', 'Open AIRTRACK AI chat'); fab.innerHTML = AT.icon('message', 24);
      var panel = document.createElement('div'); panel.className = 'ai-panel'; panel.hidden = true;
      panel.innerHTML = '<div class="ai-head">' + AT.icon('leaf', 18) + '<div><b>AIRTRACK AI</b><small>Environmental intelligence assistant</small></div></div><div class="ai-body" id="aiBody" aria-live="polite"></div><div class="ai-foot"><input id="aiIn" placeholder="Ask about air quality..." aria-label="Message AIRTRACK AI"><button id="aiSend" aria-label="Send">' + AT.icon('send', 15) + '</button></div>';
      document.body.appendChild(panel); document.body.appendChild(fab);
      var body = panel.querySelector('#aiBody'), input = panel.querySelector('#aiIn');
      function add(role, text) { var d = document.createElement('div'); d.className = 'ai-msg ' + (role === 'user' ? 'me' : 'bot'); d.textContent = text; body.appendChild(d); body.scrollTop = body.scrollHeight; }
      add('bot', "Hi, I'm AIRTRACK AI! Ask me about PM2.5/PM10, station readings, pollution hotspots, or tips to reduce exposure.");
      function send() {
        var t = input.value.trim(); if (!t) return; input.value = ''; add('user', t);
        var r = reply(t); setTimeout(function () { add('bot', r); }, 250);
        if (AT.profile && AT.sb) AT.sb.from('chat_messages').insert([{ user_id: AT.profile.id, role: 'user', content: t }, { user_id: AT.profile.id, role: 'assistant', content: r }]).then(function () {}, function () {});
      }
      panel.querySelector('#aiSend').onclick = send;
      input.onkeydown = function (e) { if (e.key === 'Enter') send(); };
      fab.onclick = function () { panel.hidden = !panel.hidden; fab.innerHTML = AT.icon(panel.hidden ? 'message' : 'x', 24); if (!panel.hidden) input.focus(); };
    }
  };
})();
