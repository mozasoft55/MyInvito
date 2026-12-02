-- ==============================================================================
-- Migration: 20261203_fix_guest_tracking_and_dashboard_rpc.sql
-- Purpose:
--   1. Ensure public.weddings has target_guest_count and public.guests has open
--      tracking columns across Dev/Staging/Production environments.
--   2. Install public.get_guest_tracking(p_order_reference, p_wedding_id) and
--      public.set_guest_goal(p_order_reference, p_target) in the PostgREST schema
--      cache so /Invite/dashboard/ never hits PGRST202 (404) or P0002 (500) on
--      tracking lookups.
-- ==============================================================================

begin;

alter table if exists public.weddings
  add column if not exists target_guest_count integer;

alter table if exists public.guests
  add column if not exists first_opened_at timestamptz,
  add column if not exists last_opened_at timestamptz,
  add column if not exists open_count integer not null default 0;

create or replace function public.get_guest_tracking(
  p_order_reference text default '',
  p_wedding_id text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ref text := upper(btrim(coalesce(p_order_reference, '')));
  v_wedding_id text := nullif(btrim(coalesce(p_wedding_id, '')), '');
  v_target integer := 0;
  v_opens jsonb := '[]'::jsonb;
begin
  if v_wedding_id is null and v_ref <> '' then
    select o.wedding_id
    into v_wedding_id
    from public.onboarding_orders o
    where upper(btrim(o.order_reference)) = v_ref
    limit 1;
  end if;

  if v_wedding_id is null then
    return jsonb_build_object(
      'success', true,
      'found', false,
      'target_guest_count', 0,
      'opens', '[]'::jsonb
    );
  end if;

  select coalesce(w.target_guest_count, 0)
  into v_target
  from public.weddings w
  where w.id = v_wedding_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'invite_code', g.invite_code,
    'first_opened_at', g.first_opened_at,
    'last_opened_at', g.last_opened_at,
    'open_count', coalesce(g.open_count, 0)
  ) order by g.last_opened_at desc nulls last, g.created_at asc), '[]'::jsonb)
  into v_opens
  from public.guests g
  where g.wedding_id = v_wedding_id
    and (coalesce(g.open_count, 0) > 0 or g.first_opened_at is not null);

  return jsonb_build_object(
    'success', true,
    'found', true,
    'target_guest_count', coalesce(v_target, 0),
    'opens', v_opens
  );
end;
$$;

revoke all on function public.get_guest_tracking(text, text) from public;
grant execute on function public.get_guest_tracking(text, text) to anon, authenticated, service_role;

create or replace function public.set_guest_goal(
  p_order_reference text,
  p_target integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ref text := upper(btrim(coalesce(p_order_reference, '')));
  v_wedding_id text;
  v_target integer := coalesce(p_target, 0);
begin
  if v_ref = '' then
    raise exception using errcode = '22023', message = 'Order reference is required.';
  end if;

  if v_target < 1 or v_target > 10000 then
    raise exception using errcode = '22023', message = 'Guest goal must be between 1 and 10000.';
  end if;

  select o.wedding_id
  into v_wedding_id
  from public.onboarding_orders o
  where upper(btrim(o.order_reference)) = v_ref
  limit 1;

  if v_wedding_id is null then
    raise exception using errcode = 'P0002', message = 'Order not found.';
  end if;

  update public.weddings
  set target_guest_count = v_target,
      updated_at = now()
  where id = v_wedding_id;

  return jsonb_build_object(
    'success', true,
    'target_guest_count', v_target
  );
end;
$$;

revoke all on function public.set_guest_goal(text, integer) from public;
grant execute on function public.set_guest_goal(text, integer) to anon, authenticated, service_role;

notify pgrst, 'reload schema';

commit;
