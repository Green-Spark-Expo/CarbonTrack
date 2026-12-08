# AIRTRACK

Real-time air quality intelligence for Kenya. **HTML, CSS, JavaScript and Supabase.** No framework, no build step, no server of your own. Flat colours only (no gradients), light and dark mode on every page.

## Set up (about 10 minutes)

`js/config.js` already points to your new Supabase project (`iygnpeksxgletqabdqej`) with its publishable key.

1. **Create the database.** Supabase Dashboard > *SQL Editor* > *New query*, paste all of `supabase/schema.sql`, press *Run*. It creates every table, security rule, function, realtime channel, the photo bucket and demonstration data (12 stations, 30 days of readings, 3 pollution zones). Safe to run again.
2. **Create the demo logins (recommended).** Run `supabase/demo-users.sql` the same way. Then sign in as `admin@airtrackkenya.africa` / `AirTrack2026!`. Delete these accounts before going public.
3. **Allow sign-in.** *Authentication > URL Configuration*: add your site URL and `http://localhost:8000`. For instant sign-up without email links, switch off *Confirm email* under *Authentication > Providers > Email*. For Google sign-in enable the Google provider.
4. **Run it.** `python3 -m http.server 8000` inside this folder, open http://localhost:8000. (Do not open the files with `file://`.) To publish, upload the folder to Netlify, Vercel, GitHub Pages or Cloudflare Pages.
5. **Make yourself administrator** (if you signed up yourself): `update public.profiles set role = 'admin' where email = 'you@example.com';`

Never put the `service_role` key in any file of this project.

## Connect a sensor (dashboard > Connect a Sensor)

1. Choose a station or add a new one (type the coordinates or press *Use my location*).
2. Press *Create a new key*. Each key is tied to one station, so the sensor only sends the key and its readings.
3. Copy the ready-made code (ESP32 Arduino sketch, cURL or Python). The URL, API key and device key are already filled in.
4. Press *Send a test reading* or power the sensor. The page shows a green confirmation as soon as data arrives, and the station table shows *Receiving* or *Silent*.

Any device that can send an HTTPS POST works:

```
POST https://iygnpeksxgletqabdqej.supabase.co/rest/v1/rpc/ingest_by_token
apikey: <publishable key>
Content-Type: application/json

{"p_token":"at_xxxxxxxx","p_pm25":18.2,"p_pm10":31.0,"p_temperature":22.4,"p_humidity":61}
```

Readings are labelled `sensor`, `test`, `simulated` or `demonstration`. When real devices report, set `SIMULATE: false` in `js/config.js`; the top bar then reads *Live sensor data*.

## Pollution zones and buffers (dashboard > Pollution Zones)

- Click the map, search a place in Kenya, or press *Use my location* to geolocate a polluted place.
- Drag the radius slider (50 m to 5 km) to draw the buffer. Three rings show the outer (100%), middle (50%) and inner (25%) distance.
- A live panel counts what falls inside: stations (and their highest PM2.5), schools, health sites, settlements and citizen reports. You can start a zone from a community report.
- Saved zones show on the Live GIS Map and the Overview map for everyone, with an impact analysis, status (active, monitoring, resolved) and *Export GeoJSON*.
- Administrators, station operators and researchers can add zones; everyone can view them.
- A buffer is a planning distance, not a dispersion model or an official exposure assessment.

## Roles

| Role | Can |
|---|---|
| Community Member | View everything, submit community reports, use the assistant |
| Researcher | Also add pollution zones |
| Station Operator | Also add and edit stations, create device keys, mark alerts reviewed |
| Administrator | Everything, plus delete stations, moderate reports, manage users and roles |

Sign-up always creates a community member; the chosen role is a request that an administrator approves in *Settings > Users and roles*. Role changes are enforced inside the database.

## Files

`index.html`, `login.html`, `signup.html`, `404.html` public site | `dashboard/*.html` ten dashboard pages | `css/tokens.css` colours and light/dark themes | `js/core/` theme, icons, Supabase auth | `js/dashboard/` data layer, maps, pages | `supabase/schema.sql` database | `supabase/demo-users.sql` optional demo accounts.

Libraries (pinned): supabase-js 2.99.1, Chart.js 4.4.1, Leaflet 1.9.4. Place search uses OpenStreetMap Nominatim; keep it to light use.
