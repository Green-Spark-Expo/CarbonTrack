/* AIRTRACK configuration.
   The Supabase URL and the anon (publishable) key are safe to ship in the browser because
   Row Level Security protects the data (see supabase/schema.sql).
   NEVER put the service_role key in this file or in any other front-end file. */
window.AIRTRACK_CONFIG = {
  SUPABASE_URL: 'https://duzfrtrlvrajknwnxqlc.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_iPBJTpNHwRrwpD0BafB0lg_Bk9pUh6f',

  /* While no real ESP32 stations are posting data, an open dashboard asks the database
     to add simulated readings (labelled "simulated") so charts and alerts stay alive.
     Set to false once real devices are connected. */
  SIMULATE: true,
  SIMULATE_EVERY_MS: 60000,

  /* How often open dashboard pages re-read the database. */
  REFRESH_MS: 20000
};
