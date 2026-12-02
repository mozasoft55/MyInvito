-- ==============================================================================
-- Migration: 20261203_media_storage_and_lookup_hydration.sql
-- Purpose:
--   1. Provision public Supabase Storage buckets ('wedding-photos' & 'wedding-music')
--      with idempotent read/insert policies so uploaded customer photos and audio
--      persist as public HTTPS URLs across all devices/browsers.
--   2. Ensure private.wedding_card_payload(text) and public.lookup_invitation(text)
--      always join public.wedding_details (image1..5, music_url, venue, address,
--      map_url, parents) so cross-device/incognito views never lose media.
-- ==============================================================================

begin;

-- 1. Storage buckets for customer photos and custom wedding music
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('wedding-photos', 'wedding-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('wedding-music',  'wedding-music',  true, 5242880, array['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/aac', 'audio/webm'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read wedding-photos" on storage.objects;
create policy "Public read wedding-photos"
  on storage.objects for select
  to public
  using (bucket_id = 'wedding-photos');

drop policy if exists "Anon upload wedding-photos" on storage.objects;
create policy "Anon upload wedding-photos"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'wedding-photos');

drop policy if exists "Public read wedding-music" on storage.objects;
create policy "Public read wedding-music"
  on storage.objects for select
  to public
  using (bucket_id = 'wedding-music');

drop policy if exists "Anon upload wedding-music" on storage.objects;
create policy "Anon upload wedding-music"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'wedding-music');

-- 2. Ensure lookup_invitation returns full wedding_details join (photos, music, venue)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.wedding_card_payload(p_wedding_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', w.id,
    'couple_name', w.couple_name,
    'bride_name', w.bride_name,
    'groom_name', w.groom_name,
    'event_date', w.event_date,
    'date', w.event_date,
    'time', case when d.ceremony_time is null then '' else to_char(d.ceremony_time, 'HH24:MI') end,
    'template_style', w.template_style,
    'template_id', w.template_style,
    'theme_name', w.theme_name,
    'theme', w.theme_name,
    'theme_color', coalesce(w.theme_color, t.primary_color),
    'theme_colors', jsonb_build_object(
      'primary', coalesce(w.theme_color, t.primary_color, '#7a1426'),
      'primary_dark', coalesce(t.primary_dark_color, '#3f0713'),
      'accent', coalesce(t.accent_color, '#b98a2f'),
      'paper_top', coalesce(t.paper_top_color, '#fffdf8'),
      'paper_bottom', coalesce(t.paper_bottom_color, '#f2dfbf'),
      'text', coalesce(t.text_color, '#3b1a1f')
    ),
    'bride_full', d.bride_full,
    'groom_full', d.groom_full,
    'bride_parents', coalesce(d.bride_parents, d.bride_father, w.bride_parents, w.bride_father, ''),
    'groom_parents', coalesce(d.groom_parents, d.groom_father, w.groom_parents, w.groom_father, ''),
    'bride_father', coalesce(d.bride_parents, d.bride_father, w.bride_parents, w.bride_father, ''),
    'groom_father', coalesce(d.groom_parents, d.groom_father, w.groom_parents, w.groom_father, ''),
    'bride_address', coalesce(d.bride_address, w.bride_address, ''),
    'groom_address', coalesce(d.groom_address, w.groom_address, ''),
    'host_name', d.host_name,
    'host_address', d.host_address,
    'ceremony_title', d.ceremony_title,
    'invocation', d.invocation,
    'message', d.message,
    'venue_title', d.venue_title,
    'venue', d.venue,
    'venue_name', d.venue,
    'banquet_name', d.venue,
    'address', d.address,
    'venue_address', d.address,
    'map_url', d.map_url,
    'compliments', d.compliments,
    'footer_text', d.footer_text,
    'frame_image', d.frame_image,
    'groom_photo', coalesce(d.image1, ''),
    'groom_photo_url', coalesce(d.image1, ''),
    'bride_photo', coalesce(d.image2, ''),
    'bride_photo_url', coalesce(d.image2, ''),
    'couple_photo', coalesce(d.image3, ''),
    'couple_photo_url', coalesce(d.image3, ''),
    'venue_photo', coalesce(d.image4, ''),
    'venue_photo_url', coalesce(d.image4, ''),
    'banquet_photo', coalesce(d.image4, ''),
    'image1', d.image1,
    'image2', d.image2,
    'image3', d.image3,
    'image4', d.image4,
    'image5', d.image5,
    'landing_background', coalesce(d.image5, ''),
    'page_background', coalesce(d.image5, ''),
    'slug', d.slug,
    'share_message', d.share_message,
    'music_url', d.music_url,
    'music_title', coalesce(nullif(d.share_message, ''), 'Wedding Music'),
    'rsvp_contacts', coalesce((
      select string_agg(
        concat_ws(': ', nullif(btrim(c.contact_name), ''), nullif(btrim(c.phone), '')),
        E'\n' order by c.sort_order
      )
      from public.rsvp_contacts c
      where c.wedding_id = w.id
    ), ''),
    'rsvp_number', coalesce((
      select c.phone
      from public.rsvp_contacts c
      where c.wedding_id = w.id and c.is_primary
      order by c.sort_order
      limit 1
    ), '')
  )
  from public.weddings w
  left join public.wedding_details d on d.wedding_id = w.id
  left join public.themes t on t.theme_name = w.theme_name
  where w.id = p_wedding_id;
$$;

revoke all on function private.wedding_card_payload(text) from public, anon, authenticated;

create or replace function public.lookup_invitation(p_invite_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_code text := btrim(coalesce(p_invite_code, ''));
  v_guest jsonb;
  v_wedding_id text;
  v_wedding jsonb;
  v_events jsonb;
begin
  if v_code = '' then
    return null;
  end if;

  select jsonb_build_object(
    'id', g.id,
    'wedding_id', g.wedding_id,
    'invite_code', g.invite_code,
    'guest_name', g.guest_name,
    'family_members', g.family_members,
    'persons', coalesce(g.persons, g.family_members, 1),
    'phone', g.phone,
    'category', g.category,
    'city_address', g.city_address,
    'with_family', g.with_family,
    'is_deleted', coalesce(to_jsonb(g) ->> 'is_deleted', 'false')::boolean,
    'status', coalesce(nullif(btrim(to_jsonb(g) ->> 'status'), ''), 'active'),
    'rsvp_status_manual', g.rsvp_status_manual
  ),
  g.wedding_id
  into v_guest, v_wedding_id
  from public.guests g
  where lower(btrim(g.invite_code)) = lower(v_code)
  limit 1;

  if v_guest is null or v_wedding_id is null then
    return null;
  end if;

  v_wedding := private.wedding_card_payload(v_wedding_id);
  if v_wedding is null then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'event_name', e.event_name,
    'event_date', e.event_date,
    'event_time', case when e.event_time is null then '' else to_char(e.event_time, 'HH24:MI') end,
    'note', coalesce(e.note, '')
  ) order by e.sort_order), '[]'::jsonb)
  into v_events
  from public.events e
  where e.wedding_id = v_wedding_id;

  return jsonb_build_object(
    'success', true,
    'guest', v_guest,
    'wedding', v_wedding,
    'events', v_events
  );
end;
$$;

revoke all on function public.lookup_invitation(text) from public;
grant execute on function public.lookup_invitation(text) to anon, authenticated, service_role;

notify pgrst, 'reload schema';

commit;
