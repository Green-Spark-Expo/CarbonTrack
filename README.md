# AIRTRACK

Real-time air quality intelligence for Kenya. **HTML, CSS, JavaScript and Supabase.** No build step, no framework, no server of your own.

## What is in the box

| Area | Files |
|---|---|
| Public site and sign-in (original UI) | `index.html`, `login.html`, `signup.html`, `404.html`, `css/site.css`, `js/site/` |
| Dashboard (8 modules) | `dashboard/*.html`, `css/dashboard.css`, `js/dashboard/` |
| Light and dark mode, whole site | `css/tokens.css`, `js/core/theme.js` |
| Supabase client and auth | `js/config.js`, `js/core/supabase.js` |
| Database, security, seed data | `supabase/schema.sql` |

Dashboard modules: Overview, Live GIS Map, Air Quality, Monitoring Stations, Alerts and Notifications, Reports and Analytics, Community Reports, Settings (with account and, for admins, users and roles). The floating **AIRTRACK AI** assistant is available on every dashboard page.

## Set up (10 minutes)

1. **Database.** In Supabase open *SQL Editor*, paste all of `supabase/schema.sql` and run it. It creates the tables, Row Level Security, the live-data functions and 12 demonstration stations with 30 days of readings. Safe to run again.
2. **Config.** `js/config.js` already holds the project URL and anon key from your original `.env`. Change them there if you use another project. Never put the `service_role` key in any front-end file.
3. **Auth.** *Authentication > URL configuration*: add your site URL (and `http://localhost:8000`) to the allowed redirect URLs. For Google sign-in enable the Google provider under *Authentication > Providers*.
4. **First administrator.** Sign up, then run: `update public.profiles set role = 'admin' where email = 'you@example.com';`
5. **Run it.** Serve the folder over HTTP (`python3 -m http.server 8000`, then open http://localhost:8000). Opening files directly with `file://` will not work for sign-in. Deploy to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages) by uploading the folder.

## Light and dark mode

A sun/moon button sits in every navbar and in the dashboard top bar. The choice is stored in `localStorage` (`airtrack.theme`), defaults to your device setting, is applied before the page paints (no flash) and also switches charts and the map. *Settings > Appearance* offers Follow my device, Light and Dark, and saves the choice to your account.

## Roles

| Role | Can |
|---|---|
| Community Member | View everything, submit community reports, use the assistant |
| Researcher | Same as community, plus reports and exports |
| Station Operator | Add and edit stations, mark shared alerts reviewed |
| Administrator | Everything, plus delete stations, change report status, manage users and roles |

People who pick Researcher or Operator at sign-up start as community members; an administrator approves them in *Settings > Users and roles*. Roles cannot be changed from the browser by anyone else (enforced in the database).

## Connect real ESP32 stations

Create a device token (SQL editor): `insert into public.device_tokens (label) values ('esp32-field') returning token;`
Then post readings over HTTPS (the anon key is public by design; the token is the device secret):

```
POST https://YOUR-PROJECT.supabase.co/rest/v1/rpc/ingest_reading
apikey: YOUR_ANON_KEY
Content-Type: application/json

{"p_token":"DEVICE_TOKEN","p_station_code":"ATK001","p_pm25":18.2,"p_pm10":31.0,"p_temperature":22.4,"p_humidity":61}
```

Add stations in *Monitoring Stations* (operator or admin). Once real devices report, set `SIMULATE: false` in `js/config.js`; the top bar then shows "Live sensor data" instead of "Demonstration data". Readings are labelled `sensor`, `simulated` or `demonstration` in the database.

## Notes

- The platform name is **AIRTRACK** everywhere. The email domain in the footer (`@airtrackkenya.africa`) is a contact detail, not the name; change it if you like.
- Alerts: the database raises shared alerts when AQI reaches Unhealthy or worse; the dashboard also shows screening alerts from your own PM2.5 and PM10 thresholds (Settings). Values are screening aids, not official assessments.
- Libraries load from CDNs with pinned versions: supabase-js 2.99.1, Chart.js 4.4.1, Leaflet 1.9.4. Icons are inline Lucide (ISC).
