-- ==============================================================================
-- Migration: 20261202_install_lookup_and_rsvp_rpcs.sql
-- Purpose:
--   Ensure Dev/Staging (and any fresh Supabase instance) has the complete
--   invitation lookup and RSVP RPCs in the PostgREST schema cache:
--     1. private.wedding_card_payload(text)
--     2. public.lookup_wedding(text)
--     3. public.lookup_invitation(text)
--     4. public.submit_invitation_rsvp(text, text, integer, text)
-- ==============================================================================

begin;

-- Ensure optional family/address columns exist before referencing them in SQL functions
alter table public.weddings
  add column if not exists bride_parents text,
  add column if not exists groom_parents text,
  add column if not exists bride_father text,
  add column if not exists groom_father text,
  add column if not exists bride_address text,
  add column if not exists groom_address text;

alter table public.wedding_details
  add column if not exists bride_father text,
  add column if not exists groom_father text,
  add column if not exists bride_address text,
  add column if not exists groom_address text;

alter table public.guests
  add column if not exists persons integer;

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
    'music_title', coalesce(d.share_message, 'Wedding Music'),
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
    ), ''),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'event_name', e.event_name,
        'event_date', e.event_date,
        'event_time', case when e.event_time is null then '' else to_char(e.event_time, 'HH24:MI') end,
        'note', coalesce(e.note, '')
      ) order by e.sort_order)
      from public.events e
      where e.wedding_id = w.id
    ), '[]'::jsonb)
  )
  from public.weddings w
  left join public.wedding_details d on d.wedding_id = w.id
  left join public.themes t on t.theme_name = w.theme_name
  where w.id = p_wedding_id
$$;

revoke all on function private.wedding_card_payload(text) from public, anon, authenticated;

create or replace function public.lookup_wedding(p_wedding_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'wedding', payload.value,
    'events', payload.value->'events'
  )
  from public.weddings w
  cross join lateral (
    select private.wedding_card_payload(w.id) as value
  ) payload
  where w.id = p_wedding_id
$$;

revoke all on function public.lookup_wedding(text) from public;
grant execute on function public.lookup_wedding(text) to anon, authenticated, service_role;

create or replace function public.lookup_invitation(p_invite_code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'guest', jsonb_build_object(
      'id', g.id,
      'wedding_id', g.wedding_id,
      'invite_code', g.invite_code,
      'guest_name', g.guest_name,
      'family_members', g.family_members,
      'phone', g.phone,
      'category', g.category,
      'city_address', g.city_address,
      'with_family', g.with_family
    ),
    'wedding', payload.value,
    'events', payload.value->'events'
  )
  from public.guests g
  cross join lateral (
    select private.wedding_card_payload(g.wedding_id) as value
  ) payload
  where p_invite_code is not null
    and lower(btrim(g.invite_code)) = lower(btrim(p_invite_code))
  limit 1
$$;

revoke all on function public.lookup_invitation(text) from public;
grant execute on function public.lookup_invitation(text) to anon, authenticated, service_role;

drop function if exists public.submit_invitation_rsvp(integer, text, text, text);

create or replace function public.submit_invitation_rsvp(
  p_invite_code text,
  p_status text,
  p_attending_count integer,
  p_wishes_message text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_guest record;
  v_status text;
  v_wishes_message text;
begin
  if p_invite_code is null or length(btrim(p_invite_code)) = 0 then
    raise exception 'A valid invitation code is required.';
  end if;

  if length(btrim(p_invite_code)) > 120 then
    raise exception 'Invitation code is too long.';
  end if;

  v_status := lower(btrim(coalesce(p_status, '')));
  if v_status not in ('attending', 'declined', 'tentative') then
    raise exception 'Choose attending, declined, or tentative.';
  end if;

  v_wishes_message := btrim(coalesce(p_wishes_message, ''));
  if char_length(v_wishes_message) > 1000 then
    raise exception 'Wishes message must be 1000 characters or fewer.';
  end if;

  select g.id, g.wedding_id, g.invite_code, g.family_members
    into v_guest
  from public.guests g
  where lower(btrim(g.invite_code)) = lower(btrim(p_invite_code))
  limit 1;

  if not found then
    raise exception 'Invitation code was not found.';
  end if;

  if v_status = 'attending' then
    if p_attending_count is null or p_attending_count < 1 then
      p_attending_count := 1;
    end if;
    if p_attending_count > 20 then
      p_attending_count := 20;
    end if;
    if p_attending_count > v_guest.family_members then
      update public.guests
      set family_members = p_attending_count,
          persons = p_attending_count,
          with_family = true
      where id = v_guest.id;
    end if;
  else
    p_attending_count := 0;
  end if;

  insert into public.rsvps (
    wedding_id,
    invite_code,
    status,
    attending_count,
    wishes_message
  )
  values (
    v_guest.wedding_id,
    v_guest.invite_code,
    v_status,
    p_attending_count,
    v_wishes_message
  )
  on conflict (wedding_id, (lower(btrim(invite_code))))
  do update set
    status = excluded.status,
    attending_count = excluded.attending_count,
    wishes_message = excluded.wishes_message,
    submitted_at = now(),
    updated_at = now();

  return jsonb_build_object(
    'success', true,
    'wedding_id', v_guest.wedding_id,
    'invite_code', v_guest.invite_code,
    'status', v_status,
    'attending_count', p_attending_count,
    'wishes_message', v_wishes_message
  );
end;
$$;

revoke all on function public.submit_invitation_rsvp(text, text, integer, text) from public;
grant execute on function public.submit_invitation_rsvp(text, text, integer, text) to anon, authenticated, service_role;

notify pgrst, 'reload schema';

commit;
