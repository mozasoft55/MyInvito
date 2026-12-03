-- ==============================================================================
-- Migration: 20261203_03_track_invite_open_and_tracking.sql
-- Purpose:
--   1. Ensure public.rsvps.updated_at exists so submit_invitation_rsvp succeeds.
--   2. Make public.track_invite_open case-insensitive on invite_code and return
--      whether a guest row matched.
--   3. Provide standalone public.get_guest_tracking(p_order_reference, p_access_token)
--      supporting both public.customers (customer_id) and onboarding_orders.
-- ==============================================================================

alter table if exists public.rsvps
  add column if not exists updated_at timestamptz default now();

create or replace function public.track_invite_open(p_invite_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(btrim(coalesce(p_invite_code, '')));
  v_now timestamptz := now();
  v_rows int := 0;
begin
  if v_code = '' then
    return jsonb_build_object('success', false, 'error', 'Invite code required.');
  end if;

  update public.guests
  set first_opened_at = coalesce(first_opened_at, v_now),
      last_opened_at = v_now,
      open_count = coalesce(open_count, 0) + 1
  where upper(btrim(invite_code)) = v_code;

  get diagnostics v_rows = row_count;

  return jsonb_build_object(
    'success', true,
    'updated', v_rows > 0,
    'invite_code', v_code
  );
end;
$$;

revoke all on function public.track_invite_open(text) from public;
grant execute on function public.track_invite_open(text) to anon, authenticated, service_role;

create or replace function public.get_guest_tracking(
  p_order_reference text,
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
  v_goal int := 0;
  v_opens jsonb := '[]'::jsonb;
begin
  if v_ref = '' then
    return jsonb_build_object('success', false, 'found', false, 'error', 'Order reference required.');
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
    return jsonb_build_object('success', false, 'found', false, 'error', 'Order not found.');
  end if;

  v_wid := v_o->>'wedding_id';
  v_goal := coalesce(
    nullif(v_o->>'guest_goal', '')::int,
    nullif(v_o->>'target_guest_count', '')::int,
    0
  );

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'invite_code', g.invite_code,
        'first_opened_at', g.first_opened_at,
        'last_opened_at', g.last_opened_at,
        'open_count', coalesce(g.open_count, 0)
      )
      order by g.guest_name asc
    ),
    '[]'::jsonb
  ) into v_opens
  from public.guests g
  where g.wedding_id::text = v_wid;

  return jsonb_build_object(
    'success', true,
    'found', true,
    'order_reference', v_ref,
    'target_guest_count', v_goal,
    'guest_goal', v_goal,
    'opens', v_opens
  );
end;
$$;

revoke all on function public.get_guest_tracking(text, text) from public;
grant execute on function public.get_guest_tracking(text, text) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
