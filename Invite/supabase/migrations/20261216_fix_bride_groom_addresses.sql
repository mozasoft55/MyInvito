-- =========================================================================
-- Migration: 20261216_fix_bride_groom_addresses.sql
-- Purpose: Ensure bride_address & groom_address columns exist, are saved
--          during onboarding and save_order_media, are synced between
--          weddings & wedding_details, and are never masked by empty strings.
-- =========================================================================

begin;

-- 1. Guarantee schema columns exist before any RPC writes
alter table if exists public.weddings
  add column if not exists bride_parents text,
  add column if not exists groom_parents text,
  add column if not exists bride_father text,
  add column if not exists groom_father text,
  add column if not exists bride_address text,
  add column if not exists groom_address text;

alter table if exists public.wedding_details
  add column if not exists bride_parents text,
  add column if not exists groom_parents text,
  add column if not exists bride_father text,
  add column if not exists groom_father text,
  add column if not exists bride_address text,
  add column if not exists groom_address text;

-- 2. Backfill across weddings <-> wedding_details when either side holds the address
update public.wedding_details wd
set
  bride_address = nullif(btrim(w.bride_address), ''),
  groom_address = coalesce(nullif(btrim(wd.groom_address), ''), nullif(btrim(w.groom_address), ''))
from public.weddings w
where w.id = wd.wedding_id
  and nullif(btrim(wd.bride_address), '') is null
  and nullif(btrim(w.bride_address), '') is not null;

update public.wedding_details wd
set groom_address = nullif(btrim(w.groom_address), '')
from public.weddings w
where w.id = wd.wedding_id
  and nullif(btrim(wd.groom_address), '') is null
  and nullif(btrim(w.groom_address), '') is not null;

update public.weddings w
set bride_address = nullif(btrim(wd.bride_address), '')
from public.wedding_details wd
where wd.wedding_id = w.id
  and nullif(btrim(w.bride_address), '') is null
  and nullif(btrim(wd.bride_address), '') is not null;

update public.weddings w
set groom_address = nullif(btrim(wd.groom_address), '')
from public.wedding_details wd
where wd.wedding_id = w.id
  and nullif(btrim(w.groom_address), '') is null
  and nullif(btrim(wd.groom_address), '') is not null;

-- 3. Ensure private.wedding_card_payload never lets empty string mask non-null address
create or replace function private.wedding_card_payload(p_wedding_id text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select
    jsonb_build_object(
      'id', w.id,
      'couple_name', w.couple_name,
      'bride_name', w.bride_name,
      'groom_name', w.groom_name,
      'event_date', w.event_date,
      'date', w.event_date,
      'time', case
        when nullif(btrim(d.ceremony_time::text), '') is null then ''
        else to_char(nullif(btrim(d.ceremony_time::text), '')::time, 'HH24:MI')
      end,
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
      'bride_parents', coalesce(nullif(btrim(d.bride_parents), ''), nullif(btrim(d.bride_father), ''), nullif(btrim(w.bride_parents), ''), nullif(btrim(w.bride_father), ''), ''),
      'groom_parents', coalesce(nullif(btrim(d.groom_parents), ''), nullif(btrim(d.groom_father), ''), nullif(btrim(w.groom_parents), ''), nullif(btrim(w.groom_father), ''), ''),
      'bride_father', coalesce(nullif(btrim(d.bride_parents), ''), nullif(btrim(d.bride_father), ''), nullif(btrim(w.bride_parents), ''), nullif(btrim(w.bride_father), ''), ''),
      'groom_father', coalesce(nullif(btrim(d.groom_parents), ''), nullif(btrim(d.groom_father), ''), nullif(btrim(w.groom_parents), ''), nullif(btrim(w.groom_father), ''), ''),
      'bride_address', coalesce(nullif(btrim(d.bride_address), ''), nullif(btrim(w.bride_address), ''), ''),
      'groom_address', coalesce(nullif(btrim(d.groom_address), ''), nullif(btrim(w.groom_address), ''), ''),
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
      'frame_image', d.frame_image
    )
    ||
    jsonb_build_object(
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
grant execute on function private.wedding_card_payload(text) to service_role;

commit;
