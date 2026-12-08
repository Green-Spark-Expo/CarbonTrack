-- OPTIONAL: creates the four demo accounts shown on the sign-in page (password: AirTrack2026!).
-- Skip this if those accounts already exist in your project. Delete them before going public.
do $$
declare r record; uid uuid;
begin
  for r in select * from (values
    ('admin@airtrackkenya.africa','Demo Administrator','admin'),
    ('researcher@airtrackkenya.africa','Demo Researcher','researcher'),
    ('operator@airtrackkenya.africa','Demo Station Operator','operator'),
    ('community@airtrackkenya.africa','Demo Community Member','community')) as t(email, name, role)
  loop
    if exists (select 1 from auth.users where email = r.email) then continue; end if;
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', r.email, crypt('AirTrack2026!', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', r.name, 'county', 'Nairobi'), now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', r.email, 'email_verified', true), 'email', now(), now(), now());
    update public.profiles set role = r.role where id = uid;
  end loop;
end $$;
