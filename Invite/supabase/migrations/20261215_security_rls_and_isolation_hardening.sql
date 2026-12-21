-- ==============================================================================
-- Migration: 20261215_security_rls_and_isolation_hardening.sql
-- Purpose:
--   1. Storage bucket isolation for 'wedding-photos' and 'wedding-music':
--      - Drop anonymous UPDATE (prevents cross-customer file overwrites)
--      - Drop broad public SELECT enumeration on storage.objects (direct
--        /object/public/<bucket>/<path> URLs still work because public = true)
--      - Enforce write-once scoped path uploads (<scope>/<filename>)
--   2. Harden save_order_media(...) to require valid non-revoked access_token
--      (removes unauthenticated NULL-slot injection bypass).
--   3. Harden manage_customer_dashboard(...) with strict server-side
--      access_token OR owner-phone-only auth (never guest phones), full media
--      + RSVP attending_events hydration, and wedding_id-scoped add_guests.
--   4. Harden lookup_invitation(...) against Suspended cards / deleted guests
--      and clamp submit_invitation_rsvp(...) strictly to invited capacity.
--   5. Enforce admin MFA ('aal2') & whitelist toggle_card_status values.
-- ==============================================================================

begin;

-- 1. Lock down 'wedding-photos' & 'wedding-music' storage policies (write-once, scoped folder)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('wedding-photos', 'wedding-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('wedding-music',  'wedding-music',  true, 5242880, array['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/aac', 'audio/webm'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read wedding-photos" on storage.objects;
drop policy if exists "Anon upload wedding-photos" on storage.objects;
drop policy if exists "Anon update wedding-photos" on storage.objects;
drop policy if exists "Scoped upload wedding-photos" on storage.objects;
create policy "Scoped upload wedding-photos"
  on storage.objects for insert
  to anon, authenticated
  with check (
    bucket_id = 'wedding-photos'
    and name ~ '^[A-Za-z0-9_-]{8,72}/[A-Za-z0-9._-]+$'
  );

drop policy if exists "Public read wedding-music" on storage.objects;
drop policy if exists "Anon upload wedding-music" on storage.objects;
drop policy if exists "Anon update wedding-music" on storage.objects;
drop policy if exists "Scoped upload wedding-music" on storage.objects;
create policy "Scoped upload wedding-music"
  on storage.objects for insert
  to anon, authenticated
  with check (
    bucket_id = 'wedding-music'
    and name ~ '^[A-Za-z0-9_-]{8,72}/[A-Za-z0-9._-]+$'
  );

-- 2. Strict token-authenticated save_order_media (zero unauthenticated injection)
create or replace function public.save_order_media(
  p_order_reference text,
  p_media jsonb default '{}'::jsonb,
  p_access_token text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ref text := upper(btrim(coalesce(p_order_reference, '')));
  v_order public.onboarding_orders%rowtype;
  v_token text := btrim(coalesce(p_access_token, ''));
  v_token_hash text := '';
  v_token_valid boolean := false;
  v_groom text := nullif(btrim(coalesce(p_media->>'groom_photo', p_media->>'image1', '')), '');
  v_bride text := nullif(btrim(coalesce(p_media->>'bride_photo', p_media->>'image2', '')), '');
  v_couple text := nullif(btrim(coalesce(p_media->>'couple_photo', p_media->>'hero_image', p_media->>'image3', '')), '');
  v_venue text := nullif(btrim(coalesce(p_media->>'venue_photo', p_media->>'venue_image', p_media->>'banquet_photo', p_media->>'image4', '')), '');
  v_bg text := nullif(btrim(coalesce(p_media->>'landing_background', p_media->>'page_background', p_media->>'image5', '')), '');
  v_music text := nullif(btrim(coalesce(p_media->>'music_url', p_media->>'audio_url', '')), '');
  v_bride_addr text := left(nullif(btrim(coalesce(p_media->>'bride_address', p_media->>'bride_city', '')), ''), 250);
  v_groom_addr text := left(nullif(btrim(coalesce(p_media->>'groom_address', p_media->>'groom_city', '')), ''), 250);
begin
  if v_ref = '' then
    raise exception using errcode = '22023', message = 'Order reference is required.';
  end if;

  select * into v_order
  from public.onboarding_orders
  where upper(btrim(order_reference)) = v_ref
  limit 1;

  if not found then
    raise exception using errcode = 'P0002', message = 'Order not found.';
  end if;

  if v_token <> '' and v_token <> 'demo-token' then
    v_token_hash := encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex');
    v_token_valid := (v_order.access_token_hash = v_token_hash) or exists (
      select 1
      from public.onboarding_access_tokens t
      where t.order_reference = v_order.order_reference
        and t.token_hash = v_token_hash
        and t.revoked_at is null
        and (t.expires_at is null or t.expires_at > now())
    );
  end if;

  if not v_token_valid then
    raise exception using errcode = '28000', message = 'Valid dashboard authorization token is required to update media.';
  end if;

  -- Strictly permit https:// (and preset ./music/, ../music/, /music/ or 'none' for audio) without HTML/CSS chars
  if v_groom  is not null and (v_groom  !~* '^https?://' or v_groom  ~ '[''"<>;]') then v_groom  := null; end if;
  if v_bride  is not null and (v_bride  !~* '^https?://' or v_bride  ~ '[''"<>;]') then v_bride  := null; end if;
  if v_couple is not null and (v_couple !~* '^https?://' or v_couple ~ '[''"<>;]') then v_couple := null; end if;
  if v_venue  is not null and (v_venue  !~* '^https?://' or v_venue  ~ '[''"<>;]') then v_venue  := null; end if;
  if v_bg     is not null and (v_bg     !~* '^https?://' or v_bg     ~ '[''"<>;]') then v_bg     := null; end if;
  if v_music  is not null and ((v_music !~* '^(https?://|\.\./music/|\./music/|/music/|none$)') or v_music ~ '[''"<>;]') then
    v_music := null;
  end if;

  insert into public.wedding_details (wedding_id, status)
  values (v_order.wedding_id, 'draft')
  on conflict (wedding_id) do nothing;

  update public.wedding_details wd
  set
    image1        = coalesce(v_groom, wd.image1),
    image2        = coalesce(v_bride, wd.image2),
    image3        = coalesce(v_couple, wd.image3),
    image4        = coalesce(v_venue, wd.image4),
    image5        = coalesce(v_bg, wd.image5),
    music_url     = coalesce(v_music, wd.music_url),
    bride_address = coalesce(v_bride_addr, nullif(btrim(wd.bride_address), '')),
    groom_address = coalesce(v_groom_addr, nullif(btrim(wd.groom_address), ''))
  where wd.wedding_id = v_order.wedding_id;

  if v_bride_addr is not null or v_groom_addr is not null then
    update public.weddings w
    set
      bride_address = coalesce(v_bride_addr, nullif(btrim(w.bride_address), '')),
      groom_address = coalesce(v_groom_addr, nullif(btrim(w.groom_address), ''))
    where w.id = v_order.wedding_id;
  end if;

  return jsonb_build_object(
    'success', true,
    'order_reference', v_order.order_reference,
    'wedding_id', v_order.wedding_id
  );
end;
$$;

revoke all on function public.save_order_media(text, jsonb, text) from public;
grant execute on function public.save_order_media(text, jsonb, text) to anon, authenticated, service_role;

-- 3. Authenticated & tenant-isolated manage_customer_dashboard
drop function if exists public.manage_customer_dashboard(text, text, jsonb);
drop function if exists public.manage_customer_dashboard(text, text, jsonb, text);

create or replace function public.manage_customer_dashboard(
  p_order_reference text,
  p_action text default 'load',
  p_extra jsonb default '{}'::jsonb,
  p_access_token text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ref text := upper(btrim(coalesce(p_order_reference, '')));
  v_order public.onboarding_orders%rowtype;
  v_customer public.customers%rowtype;
  v_package public.onboarding_packages%rowtype;
  v_action text := lower(btrim(coalesce(p_action, 'load')));
  v_token text := btrim(coalesce(nullif(p_access_token, ''), nullif(p_extra->>'access_token', ''), ''));
  v_token_hash text := '';
  v_auth_phone text := right(regexp_replace(coalesce(p_extra->>'auth_phone', ''), '\D', '', 'g'), 10);
  v_owner_phone text := '';
  v_authorized boolean := false;
  v_result jsonb;
  v_guest_id uuid;
  v_guest_id_text text;
  v_guest_item jsonb;
  v_template_style text;
  v_inserted_guests jsonb := '[]'::jsonb;
  v_code text;
  v_existing_owner text;
  v_gid uuid;
  v_rsvp_item jsonb;
  v_rcode text;
  v_rstatus text;
  v_rcount int;
  v_rwishes text;
  v_revents jsonb;
  v_raw_events jsonb;
begin
  if v_ref = '' then
    raise exception using errcode = '22023', message = 'Order reference is required.';
  end if;

  select * into v_order
  from public.onboarding_orders
  where upper(btrim(order_reference)) = v_ref
  limit 1;

  if not found then
    raise exception using errcode = 'P0002', message = 'Order not found.';
  end if;

  select * into v_customer
  from public.customers
  where customer_id = v_order.customer_id
  limit 1;

  v_owner_phone := right(regexp_replace(coalesce(v_customer.phone, ''), '\D', '', 'g'), 10);

  if v_token <> '' and v_token <> 'demo-token' then
    v_token_hash := encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex');
    if v_order.access_token_hash = v_token_hash or exists (
      select 1
      from public.onboarding_access_tokens t
      where t.order_reference = v_order.order_reference
        and t.token_hash = v_token_hash
        and t.revoked_at is null
        and (t.expires_at is null or t.expires_at > now())
    ) then
      v_authorized := true;
    end if;
  end if;

  if not v_authorized and length(v_auth_phone) = 10 and v_owner_phone <> '' and v_auth_phone = v_owner_phone then
    v_authorized := true;
  end if;

  if not v_authorized then
    raise exception using errcode = '28000', message = 'Your secure dashboard link or phone verification is required.';
  end if;

  select * into v_package
  from public.onboarding_packages
  where package_code = v_order.package_code;

  if v_action = 'load' then
    select jsonb_build_object(
      'order_reference', v_order.order_reference,
      'wedding_id', v_order.wedding_id,
      'order_status', v_order.order_status,
      'payment_status', v_order.payment_status,
      'card_status', coalesce(to_jsonb(v_order)->>'card_status', 'Active'),
      'is_verified', coalesce(v_order.advance_verified_paise, 0) > 0 or lower(coalesce(v_order.payment_status, '')) in ('paid', 'partially paid', 'verified', 'settled'),
      'expires_at', to_jsonb(v_order)->>'expires_at',
      'activated_at', to_jsonb(v_order)->>'activated_at',
      'guest_goal', coalesce((to_jsonb(v_order)->>'guest_goal')::integer, 0),
      'customer_name', coalesce(v_customer.name, ''),
      'customer_phone', coalesce(v_customer.phone, ''),
      'package_code', v_order.package_code,
      'package_name', coalesce(v_package.display_name, 'Standard Package'),
      'created_at', v_order.created_at,
      'payment_submitted_at', (
        select p.submitted_at from public.onboarding_payments p
        where p.order_reference = v_order.order_reference
        order by p.submitted_at desc limit 1
      ),
      'template_style', (
        select w.template_style from public.weddings w
        where w.id = v_order.wedding_id
      ),
      'preview_guest_code', coalesce((
        select g.invite_code from public.guests g
        where g.wedding_id = v_order.wedding_id
        order by g.created_at asc limit 1
      ), ''),
      'music_url', coalesce((
        select wd.music_url from public.wedding_details wd
        where wd.wedding_id = v_order.wedding_id limit 1
      ), ''),
      'list_price_paise', coalesce(v_order.list_price_paise, v_package.list_price_paise, 400000),
      'discount_paise', coalesce(v_order.global_discount_paise + v_order.promo_discount_paise, 0),
      'applied_promo_code', v_order.applied_promo_code,
      'promo_discount_paise', coalesce(v_order.promo_discount_paise, 0),
      'payable_total_paise', v_order.payable_total_paise,
      'advance_expected_paise', v_order.advance_expected_paise,
      'advance_verified_paise', v_order.advance_verified_paise,
      'balance_paise', greatest(0, v_order.payable_total_paise - v_order.advance_verified_paise),
      'wedding', (
        select jsonb_build_object(
          'id', w.id,
          'couple_name', w.couple_name,
          'bride_name', w.bride_name,
          'groom_name', w.groom_name,
          'bride_parents', coalesce(nullif(btrim(wd.bride_parents), ''), nullif(btrim(wd.bride_father), ''), nullif(btrim(w.bride_parents), ''), nullif(btrim(w.bride_father), ''), ''),
          'groom_parents', coalesce(nullif(btrim(wd.groom_parents), ''), nullif(btrim(wd.groom_father), ''), nullif(btrim(w.groom_parents), ''), nullif(btrim(w.groom_father), ''), ''),
          'bride_father', coalesce(nullif(btrim(wd.bride_parents), ''), nullif(btrim(wd.bride_father), ''), nullif(btrim(w.bride_parents), ''), nullif(btrim(w.bride_father), ''), ''),
          'groom_father', coalesce(nullif(btrim(wd.groom_parents), ''), nullif(btrim(wd.groom_father), ''), nullif(btrim(w.groom_parents), ''), nullif(btrim(w.groom_father), ''), ''),
          'bride_address', coalesce(nullif(btrim(wd.bride_address), ''), nullif(btrim(w.bride_address), ''), ''),
          'groom_address', coalesce(nullif(btrim(wd.groom_address), ''), nullif(btrim(w.groom_address), ''), ''),
          'event_date', w.event_date,
          'template_style', w.template_style,
          'theme_name', w.theme_name,
          'venue', wd.venue,
          'venue_title', wd.venue_title,
          'address', wd.address,
          'map_url', wd.map_url,
          'image1', coalesce(wd.image1, ''),
          'image2', coalesce(wd.image2, ''),
          'image3', coalesce(wd.image3, ''),
          'image4', coalesce(wd.image4, ''),
          'image5', coalesce(wd.image5, ''),
          'groom_photo', coalesce(wd.image1, ''),
          'bride_photo', coalesce(wd.image2, ''),
          'couple_photo', coalesce(wd.image3, ''),
          'venue_photo', coalesce(wd.image4, ''),
          'landing_background', coalesce(wd.image5, ''),
          'music_url', coalesce(wd.music_url, '')
        )
        from public.weddings w
        left join public.wedding_details wd on wd.wedding_id = w.id
        where w.id = v_order.wedding_id
      ),
      'events', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', e.id,
          'event_name', e.event_name,
          'event_date', e.event_date,
          'event_time', e.event_time,
          'note', e.note
        ) order by e.sort_order), '[]'::jsonb)
        from public.events e
        where e.wedding_id = v_order.wedding_id
      ),
      'guests', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', g.id,
          'guest_name', g.guest_name,
          'invite_code', g.invite_code,
          'family_members', g.family_members,
          'persons', coalesce(g.persons, g.family_members, 1),
          'phone', g.phone,
          'category', g.category,
          'city_address', g.city_address,
          'with_family', g.with_family,
          'invite_sent', coalesce((to_jsonb(g)->>'invite_sent')::boolean, false),
          'rsvp_status_manual', g.rsvp_status_manual,
          'first_opened_at', g.first_opened_at,
          'last_opened_at', g.last_opened_at,
          'open_count', coalesce(g.open_count, 0)
        ) order by g.created_at), '[]'::jsonb)
        from public.guests g
        where g.wedding_id = v_order.wedding_id
          and coalesce((to_jsonb(g)->>'is_deleted')::boolean, false) = false
      ),
      'rsvps', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', r.id,
          'invite_code', r.invite_code,
          'guest_id', g.id,
          'guest_name', coalesce(g.guest_name, 'Guest'),
          'phone', g.phone,
          'status', r.status,
          'attending_count', r.attending_count,
          'wishes_message', r.wishes_message,
          'attending_events', r.attending_events,
          'submitted_at', r.submitted_at
        ) order by r.submitted_at desc), '[]'::jsonb)
        from public.rsvps r
        left join public.guests g on lower(btrim(g.invite_code)) = lower(btrim(r.invite_code))
          and g.wedding_id = v_order.wedding_id
        where r.wedding_id = v_order.wedding_id
      )
    ) into v_result;

    return jsonb_build_object('success', true, 'dashboard', v_result);

  elsif v_action = 'update_template' then
    v_template_style := coalesce(
      nullif(btrim(p_extra ->> 'template_style'), ''),
      nullif(btrim(p_extra ->> 'template_id'), '')
    );
    if v_template_style is null then
      raise exception using errcode = '22023', message = 'Template style is required.';
    end if;

    update public.weddings
    set template_style = v_template_style
    where id = v_order.wedding_id;

    return jsonb_build_object('success', true, 'template_style', v_template_style);

  elsif v_action = 'delete_guest' then
    v_guest_id := (p_extra ->> 'guest_id')::uuid;
    if v_guest_id is null then
      raise exception using errcode = '22023', message = 'Guest ID required for deletion.';
    end if;

    delete from public.guests
    where id = v_guest_id and wedding_id = v_order.wedding_id;

    return jsonb_build_object('success', true, 'deleted_guest_id', v_guest_id);

  elsif v_action = 'add_guests' then
    for v_guest_item in select * from jsonb_array_elements(coalesce(p_extra->'guests', '[]'::jsonb))
    loop
      v_code := coalesce(
        nullif(btrim(v_guest_item->>'invite_code'), ''),
        upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 12))
      );

      -- Prevent invite_code collision from overwriting another wedding's guest row
      select g.wedding_id into v_existing_owner
      from public.guests g
      where lower(btrim(g.invite_code)) = lower(btrim(v_code))
      limit 1;

      if v_existing_owner is not null and v_existing_owner <> v_order.wedding_id then
        v_code := upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 12));
      end if;

      v_gid := coalesce(nullif(v_guest_item->>'id', '')::uuid, gen_random_uuid());

      insert into public.guests (
        id,
        wedding_id,
        guest_name,
        phone,
        family_members,
        persons,
        category,
        city_address,
        with_family,
        invite_code
      ) values (
        v_gid,
        v_order.wedding_id,
        coalesce(nullif(btrim(v_guest_item->>'guest_name'), ''), 'Guest'),
        coalesce(v_guest_item->>'phone', ''),
        coalesce((v_guest_item->>'family_members')::integer, (v_guest_item->>'persons')::integer, 1),
        coalesce((v_guest_item->>'persons')::integer, (v_guest_item->>'family_members')::integer, 1),
        coalesce(nullif(btrim(v_guest_item->>'category'), ''), 'Person'),
        coalesce(v_guest_item->>'city_address', ''),
        coalesce((v_guest_item->>'with_family')::boolean, false),
        v_code
      )
      on conflict (invite_code) do update
      set guest_name = excluded.guest_name,
          phone = excluded.phone,
          family_members = excluded.family_members,
          persons = excluded.persons,
          category = excluded.category,
          city_address = excluded.city_address,
          with_family = excluded.with_family
      where public.guests.wedding_id = v_order.wedding_id
      returning id, invite_code into v_gid, v_code;

      v_inserted_guests := v_inserted_guests || jsonb_build_array(jsonb_build_object(
        'id', v_gid,
        'invite_code', v_code,
        'guest_name', coalesce(nullif(btrim(v_guest_item->>'guest_name'), ''), 'Guest')
      ));
    end loop;

    return jsonb_build_object('success', true, 'guests', v_inserted_guests);

  elsif v_action = 'sync_rsvps' then
    for v_rsvp_item in select * from jsonb_array_elements(coalesce(p_extra->'rsvps', '[]'::jsonb))
    loop
      v_rcode := nullif(btrim(v_rsvp_item->>'invite_code'), '');
      if v_rcode is not null then
        v_rstatus := lower(btrim(coalesce(v_rsvp_item->>'status', v_rsvp_item->>'response', 'attending')));
        if v_rstatus not in ('attending', 'declined', 'tentative') then
          v_rstatus := 'attending';
        end if;
        v_rcount := coalesce((v_rsvp_item->>'attending_count')::integer, (v_rsvp_item->>'attendees')::integer, 1);
        v_rwishes := coalesce(v_rsvp_item->>'wishes_message', v_rsvp_item->>'wishes', v_rsvp_item->>'note', v_rsvp_item->>'comment', '');
        v_raw_events := coalesce(v_rsvp_item->'attending_events', v_rsvp_item->'ceremonies', v_rsvp_item->'events');
        if v_rstatus = 'declined' and v_raw_events is not null then
          v_revents := '[]'::jsonb;
        elsif v_raw_events is not null and jsonb_typeof(v_raw_events) = 'array' then
          v_revents := v_raw_events;
        else
          v_revents := null;
        end if;

        insert into public.rsvps (
          wedding_id,
          invite_code,
          status,
          attending_count,
          wishes_message,
          attending_events
        ) values (
          v_order.wedding_id,
          v_rcode,
          v_rstatus,
          case when v_rstatus = 'attending' then v_rcount else 0 end,
          v_rwishes,
          v_revents
        )
        on conflict (wedding_id, (lower(btrim(invite_code))))
        do update set
          status = excluded.status,
          attending_count = excluded.attending_count,
          wishes_message = case when excluded.wishes_message <> '' then excluded.wishes_message else public.rsvps.wishes_message end,
          attending_events = case when excluded.attending_events is not null then excluded.attending_events else public.rsvps.attending_events end,
          updated_at = now();
      end if;
    end loop;

    return jsonb_build_object('success', true);

  elsif v_action = 'update_guest' then
    v_guest_id_text := btrim(coalesce(p_extra ->> 'guest_id', ''));
    if v_guest_id_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      v_guest_id := v_guest_id_text::uuid;
    else
      v_guest_id := null;
    end if;

    update public.guests
    set guest_name = coalesce(nullif(btrim(p_extra->'guest'->>'guest_name'), ''), guest_name),
        phone = coalesce(p_extra->'guest'->>'phone', phone),
        family_members = coalesce(
          (p_extra->'guest'->>'family_members')::integer,
          (p_extra->'guest'->>'persons')::integer,
          family_members
        ),
        persons = coalesce(
          (p_extra->'guest'->>'persons')::integer,
          (p_extra->'guest'->>'family_members')::integer,
          persons
        ),
        category = coalesce(nullif(btrim(p_extra->'guest'->>'category'), ''), category),
        city_address = coalesce(p_extra->'guest'->>'city_address', city_address),
        with_family = coalesce((p_extra->'guest'->>'with_family')::boolean, with_family),
        invite_sent = coalesce((p_extra->'guest'->>'invite_sent')::boolean, invite_sent),
        rsvp_status_manual = coalesce(nullif(btrim(p_extra->'guest'->>'rsvp_status_manual'), ''), rsvp_status_manual)
    where (
      (v_guest_id is not null and id = v_guest_id)
      or (nullif(btrim(p_extra->'guest'->>'invite_code'), '') is not null and lower(btrim(invite_code)) = lower(btrim(p_extra->'guest'->>'invite_code')))
    ) and wedding_id = v_order.wedding_id;

    return jsonb_build_object('success', true);

  else
    raise exception using errcode = '22023', message = 'Unsupported dashboard action: %', v_action;
  end if;
end;
$$;

revoke all on function public.manage_customer_dashboard(text, text, jsonb, text) from public;
grant execute on function public.manage_customer_dashboard(text, text, jsonb, text) to anon, authenticated, service_role;

-- 4. Clamp submit_invitation_rsvp to invited guest capacity (prevent self-escalation to 20)
create or replace function public.submit_invitation_rsvp(
  p_invite_code text,
  p_response text,
  p_attending_count integer default 1,
  p_wishes_message text default null,
  p_attending_events jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_guest record;
  v_status text := lower(btrim(coalesce(p_response, '')));
  v_wishes_message text := nullif(left(btrim(coalesce(p_wishes_message, '')), 500), '');
  v_events jsonb := null;
  v_max_cap integer := 1;
begin
  if btrim(coalesce(p_invite_code, '')) = '' then
    raise exception 'Invitation code is required.';
  end if;

  if v_status not in ('attending', 'declined', 'tentative') then
    raise exception 'RSVP response must be attending, declined, or tentative.';
  end if;

  if p_attending_events is not null then
    if jsonb_typeof(p_attending_events) <> 'array' then
      raise exception using errcode = '22023', message = 'p_attending_events must be a JSON array.';
    end if;
    if v_status = 'declined' then
      v_events := '[]'::jsonb;
    else
      select coalesce(jsonb_agg(to_jsonb(left(btrim(val), 120))), '[]'::jsonb)
      into v_events
      from (
        select val
        from jsonb_array_elements_text(p_attending_events) as t(val)
        where nullif(btrim(val), '') is not null
        limit 25
      ) s;
    end if;
  end if;

  select g.id, g.wedding_id, g.invite_code, g.family_members, g.persons,
         coalesce((to_jsonb(g)->>'is_deleted')::boolean, false) as is_deleted
    into v_guest
  from public.guests g
  where lower(btrim(g.invite_code)) = lower(btrim(p_invite_code))
  limit 1;

  if not found or v_guest.is_deleted then
    raise exception 'Invitation code was not found.';
  end if;

  v_max_cap := greatest(1, coalesce(v_guest.persons, v_guest.family_members, 1));

  if v_status = 'attending' then
    if p_attending_count is null or p_attending_count < 1 then
      p_attending_count := 1;
    elsif p_attending_count > v_max_cap then
      p_attending_count := v_max_cap;
    end if;
  else
    p_attending_count := 0;
  end if;

  insert into public.rsvps (
    wedding_id,
    invite_code,
    status,
    attending_count,
    wishes_message,
    attending_events
  )
  values (
    v_guest.wedding_id,
    v_guest.invite_code,
    v_status,
    p_attending_count,
    v_wishes_message,
    v_events
  )
  on conflict (wedding_id, (lower(btrim(invite_code))))
  do update set
    status = excluded.status,
    attending_count = excluded.attending_count,
    wishes_message = excluded.wishes_message,
    attending_events = case when excluded.attending_events is not null then excluded.attending_events else public.rsvps.attending_events end,
    submitted_at = now(),
    updated_at = now();

  return jsonb_build_object(
    'success', true,
    'wedding_id', v_guest.wedding_id,
    'invite_code', v_guest.invite_code,
    'status', v_status,
    'attending_count', p_attending_count,
    'wishes_message', v_wishes_message,
    'attending_events', v_events
  );
end;
$$;

revoke all on function public.submit_invitation_rsvp(text, text, integer, text, jsonb) from public;
grant execute on function public.submit_invitation_rsvp(text, text, integer, text, jsonb) to anon, authenticated, service_role;

-- 5. Enforce admin MFA ('aal2') & strict toggle_card_status status whitelist
create or replace function public.is_admin_mfa()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
    and public.is_admin();
$$;

revoke all on function public.is_admin_mfa() from public;
grant execute on function public.is_admin_mfa() to authenticated, service_role;

create or replace function public.toggle_card_status(
  p_order_ref text,
  p_new_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text := btrim(coalesce(p_new_status, ''));
  v_rows int := 0;
begin
  if not public.is_admin_mfa() then
    raise exception using errcode = '42501', message = 'MFA-verified administrator session (aal2) is required.';
  end if;

  if v_status not in ('Active', 'Paused', 'Suspended') then
    raise exception using errcode = '22023', message = 'Invalid card status. Must be Active, Paused, or Suspended.';
  end if;

  update public.onboarding_orders
  set card_status = v_status
  where upper(btrim(order_reference)) = upper(btrim(coalesce(p_order_ref, '')));

  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception using errcode = 'P0002', message = 'Order not found.';
  end if;

  return jsonb_build_object('success', true, 'card_status', v_status);
end;
$$;

revoke all on function public.toggle_card_status(text, text) from public;
grant execute on function public.toggle_card_status(text, text) to authenticated, service_role;

-- 6. Harden lookup_invitation against deleted guests & suspended orders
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
  v_is_deleted boolean := false;
  v_card_status text := 'Active';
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
  g.wedding_id,
  coalesce((to_jsonb(g) ->> 'is_deleted')::boolean, false)
  into v_guest, v_wedding_id, v_is_deleted
  from public.guests g
  where lower(btrim(g.invite_code)) = lower(v_code)
  limit 1;

  if v_guest is null or v_wedding_id is null or v_is_deleted then
    return null;
  end if;

  select coalesce(to_jsonb(o) ->> 'card_status', 'Active')
  into v_card_status
  from public.onboarding_orders o
  where o.wedding_id = v_wedding_id
  limit 1;

  if lower(coalesce(v_card_status, 'active')) = 'suspended' then
    return null;
  end if;

  v_wedding := private.wedding_card_payload(v_wedding_id);
  if v_wedding is null then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'event_name', e.event_name,
    'event_date', e.event_date,
    'event_time', case
      when nullif(btrim(e.event_time::text), '') is null then ''
      else to_char(nullif(btrim(e.event_time::text), '')::time, 'HH24:MI')
    end,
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
