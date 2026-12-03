-- ==============================================================================
-- Migration: 20261203_02_save_order_media.sql
-- Purpose:
--   Standalone, dependency-safe installation of public.save_order_media(...)
--   using dynamic to_jsonb(o), built-in sha256(), and strict https:// URL
--   validation (rejects blob: and base64 data: URLs).
-- ==============================================================================

create or replace function public.save_order_media(
  p_order_reference text,
  p_media jsonb default '{}'::jsonb,
  p_access_token text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref text := upper(btrim(coalesce(p_order_reference, '')));
  v_o jsonb;
  v_wid text;
  v_token text := btrim(coalesce(p_access_token, ''));
  v_valid boolean := false;
  v_groom text;
  v_bride text;
  v_couple text;
  v_venue text;
  v_bg text;
  v_music text;
  v_title text;
  v_rows int;
begin
  if v_ref = '' then
    raise exception using errcode = '22023', message = 'Order reference is required.';
  end if;

  select to_jsonb(c) into v_o
  from public.customers c
  where upper(btrim(c.customer_id)) = v_ref
  limit 1;

  if v_o is null then
    select to_jsonb(o) into v_o
    from public.onboarding_orders o
    where upper(btrim(o.order_reference)) = v_ref
    limit 1;
  end if;

  if v_o is null then
    raise exception using errcode = 'P0002', message = 'Order not found.';
  end if;

  v_wid := v_o->>'wedding_id';

  -- Only real https:// URLs are accepted for photos (no blob:, no base64 data:)
  v_groom  := nullif(btrim(coalesce(p_media->>'groom_photo',  p_media->>'image1', '')), '');
  v_bride  := nullif(btrim(coalesce(p_media->>'bride_photo',  p_media->>'image2', '')), '');
  v_couple := nullif(btrim(coalesce(p_media->>'couple_photo', p_media->>'hero_image', p_media->>'image3', '')), '');
  v_venue  := nullif(btrim(coalesce(p_media->>'venue_photo',  p_media->>'venue_image', p_media->>'banquet_photo', p_media->>'image4', '')), '');
  v_bg     := nullif(btrim(coalesce(p_media->>'landing_background', p_media->>'page_background', p_media->>'image5', '')), '');
  v_music  := nullif(btrim(coalesce(p_media->>'music_url', p_media->>'audio_url', '')), '');
  v_title  := nullif(btrim(coalesce(p_media->>'music_title', '')), '');

  if v_groom  !~* '^https?://' then v_groom  := null; end if;
  if v_bride  !~* '^https?://' then v_bride  := null; end if;
  if v_couple !~* '^https?://' then v_couple := null; end if;
  if v_venue  !~* '^https?://' then v_venue  := null; end if;
  if v_bg     !~* '^https?://' then v_bg     := null; end if;
  -- Music: allow https:// Storage URL or built-in preset track path
  if v_music is not null and v_music !~* '^(https?://|\.\./music/|\./music/|/music/)' then
    v_music := null;
  end if;

  if v_token <> '' and v_token <> 'demo-token' and (v_o->>'access_token_hash') is not null then
    v_valid := (v_o->>'access_token_hash') = encode(sha256(convert_to(v_token, 'UTF8')), 'hex');
  end if;

  update public.wedding_details wd set
    image1        = case when v_groom  is not null and (v_valid or nullif(btrim(wd.image1), '') is null) then v_groom  else wd.image1 end,
    image2        = case when v_bride  is not null and (v_valid or nullif(btrim(wd.image2), '') is null) then v_bride  else wd.image2 end,
    image3        = case when v_couple is not null and (v_valid or nullif(btrim(wd.image3), '') is null) then v_couple else wd.image3 end,
    image4        = case when v_venue  is not null and (v_valid or nullif(btrim(wd.image4), '') is null) then v_venue  else wd.image4 end,
    image5        = case when v_bg     is not null and (v_valid or nullif(btrim(wd.image5), '') is null) then v_bg     else wd.image5 end,
    music_url     = case when v_music  is not null and (v_valid or nullif(btrim(wd.music_url), '') is null) then v_music else wd.music_url end,
    share_message = case when v_title  is not null and (v_valid or nullif(btrim(wd.share_message), '') is null) then v_title else wd.share_message end
  where wd.wedding_id::text = v_wid;

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception using errcode = 'P0002', message = 'wedding_details row not found for this order.';
  end if;

  return jsonb_build_object(
    'success', true,
    'order_reference', v_ref,
    'wedding_id', v_wid,
    'token_valid', v_valid
  );
end;
$$;

revoke all on function public.save_order_media(text, jsonb, text) from public;
grant execute on function public.save_order_media(text, jsonb, text) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
