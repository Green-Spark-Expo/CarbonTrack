/* Supabase client plus the authentication helpers shared by every page. */
(function () {
  var AT = (window.AT = window.AT || { pages: {} });
  var cfg = window.AIRTRACK_CONFIG || {};
  AT.cfg = cfg;
  AT.root = (document.body && document.body.dataset.root) || '';
  AT.configured = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && cfg.SUPABASE_URL.indexOf('YOUR') < 0 && window.supabase && window.supabase.createClient);
  AT.sb = AT.configured
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
    : null;
  AT.NOT_CONFIGURED = 'Supabase is not configured. Add your project URL and anon key to js/config.js.';

  AT.ROLES = {
    admin: 'Administrator',
    researcher: 'Environmental Researcher',
    operator: 'Station Operator',
    community: 'Community Member'
  };
  AT.COUNTIES = ['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Uasin Gishu', 'Kiambu', 'Nyeri', 'Machakos', 'Kakamega', 'Garissa', 'Kisii', 'Other'];

  /* Only allow redirects to pages inside this site. */
  AT.safeNext = function (next, fallback) {
    return typeof next === 'string' && /^[A-Za-z0-9_\-\/]+\.html(\?[A-Za-z0-9_=&\-]*)?$/.test(next) && next.indexOf('//') < 0 ? next : fallback;
  };

  AT.auth = {
    _profile: null,
    async session() {
      if (!AT.sb) return null;
      try { var r = await AT.sb.auth.getSession(); return r.data.session || null; } catch (e) { return null; }
    },
    async user() { var s = await this.session(); return s ? s.user : null; },
    /* The signed-in user's profile row. Creates it when the database trigger has not (older accounts). */
    async profile(force) {
      if (this._profile && !force) return this._profile;
      var u = await this.user();
      if (!u) return null;
      var r = await AT.sb.from('profiles').select('*').eq('id', u.id).maybeSingle();
      var p = r.data;
      if (!p) {
        var meta = u.user_metadata || {};
        var ins = await AT.sb.from('profiles').insert({
          id: u.id, email: u.email,
          full_name: meta.full_name || (u.email || '').split('@')[0],
          county: meta.county || null
        }).select().maybeSingle();
        p = ins.data;
      }
      this._profile = p || { id: u.id, email: u.email, full_name: (u.email || '').split('@')[0], role: 'community' };
      return this._profile;
    },
    isStaff: function (p) { return !!p && (p.role === 'admin' || p.role === 'operator'); },
    isAdmin: function (p) { return !!p && p.role === 'admin'; },
    async signOut() {
      try { if (AT.sb) await AT.sb.auth.signOut(); } catch (e) {}
      this._profile = null;
    },
    /* Dashboard pages call this first: it redirects visitors who are not signed in. */
    async require() {
      if (!AT.configured) return null;
      var s = await this.session();
      if (!s) {
        var here = location.pathname.split('/').pop() || 'overview.html';
        location.replace(AT.root + 'login.html?next=' + encodeURIComponent('dashboard/' + here));
        return null;
      }
      return this.profile();
    }
  };
})();
