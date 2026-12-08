/* Sign-in and sign-up pages. */
(function () {
  var AT = window.AT, $ = function (id) { return document.getElementById(id); };
  AT.site.init();
  var mode = document.body.dataset.page; // "login" | "signup"
  var params = new URLSearchParams(location.search);
  var next = AT.safeNext(params.get('next'), 'dashboard/overview.html');

  function show(kind, text) {
    var b = $('msg');
    b.className = 'msg ' + kind;
    b.innerHTML = AT.icon(kind === 'ok' ? 'checkc' : 'alert', 15) + '<span>' + AT.esc(text) + '</span>';
    b.hidden = false;
  }
  function hide() { $('msg').hidden = true; }
  function busy(on, label, icon) {
    var s = $('submit');
    s.disabled = on;
    s.innerHTML = on ? AT.icon('loader', 16, 'spin') + ' ' + label : AT.icon(icon, 16) + ' ' + label;
  }
  function friendly(m) {
    m = String(m || '');
    if (/invalid login/i.test(m)) return 'Incorrect email or password.';
    if (/not confirmed/i.test(m)) return 'Confirm your email first. Check your inbox for the confirmation link.';
    if (/already registered/i.test(m)) return 'An account with this email already exists. Sign in instead.';
    if (/password/i.test(m) && /6/.test(m)) return 'Password must be at least 6 characters.';
    return m || 'Something went wrong. Please try again.';
  }

  if (!AT.configured) { show('err', AT.NOT_CONFIGURED); }
  else AT.auth.session().then(function (s) { if (s) location.replace(AT.root + next); });

  var google = $('google');
  if (google) google.onclick = async function () {
    hide();
    if (!AT.configured) return show('err', AT.NOT_CONFIGURED);
    var r = await AT.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: new URL(next, location.href).href } });
    if (r.error) show('err', 'Google sign-in is not enabled for this project yet. Enable the Google provider in Supabase (Authentication, Providers), or use email and password.');
  };

  if (mode === 'login') {
    $('form').onsubmit = async function (e) {
      e.preventDefault(); hide();
      if (!AT.configured) return show('err', AT.NOT_CONFIGURED);
      var email = $('email').value.trim(), password = $('password').value;
      if (!email || !password) return show('err', 'Please enter your email and password.');
      busy(true, 'Signing in', 'login');
      var r = await AT.sb.auth.signInWithPassword({ email: email, password: password });
      busy(false, 'Sign in', 'login');
      if (r.error) return show('err', friendly(r.error.message));
      location.href = AT.root + next;
    };
    document.querySelectorAll('[data-demo]').forEach(function (b) {
      b.onclick = function () { $('email').value = b.dataset.demo; $('password').value = 'AirTrack2026!'; };
    });
  }

  if (mode === 'signup') {
    var role = 'community';
    document.querySelectorAll('.role-opt').forEach(function (b) {
      b.onclick = function () {
        role = b.dataset.role;
        document.querySelectorAll('.role-opt').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      };
    });
    $('form').onsubmit = async function (e) {
      e.preventDefault(); hide();
      if (!AT.configured) return show('err', AT.NOT_CONFIGURED);
      var name = $('name').value.trim(), email = $('email').value.trim(), password = $('password').value, county = $('county').value;
      if (!name || !email || !password) return show('err', 'Please fill in all required fields.');
      if (password.length < 6) return show('err', 'Password must be at least 6 characters.');
      busy(true, 'Creating account', 'userplus');
      var r = await AT.sb.auth.signUp({
        email: email, password: password,
        options: { data: { full_name: name, county: county, requested_role: role }, emailRedirectTo: new URL('login.html', location.href).href }
      });
      busy(false, 'Create account', 'userplus');
      if (r.error) return show('err', friendly(r.error.message));
      if (r.data && r.data.user && r.data.user.identities && r.data.user.identities.length === 0) return show('err', 'An account with this email already exists. Sign in instead.');
      if (r.data && r.data.session) { location.href = AT.root + 'dashboard/overview.html'; return; }
      $('form').reset();
      show('ok', 'Account created. Check your email for a confirmation link, then sign in.');
    };
  }
})();
