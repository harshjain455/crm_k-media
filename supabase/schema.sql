-- =====================================================================
-- KMEDIA Lead Tracker — database schema
-- Run this once in Supabase → SQL Editor (it is safe to re-run).
-- Timezone: Asia/Kolkata (IST) · Currency: INR
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Profiles (one row per employee, linked to Supabase Auth)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text not null default '',
  email         text,
  phone         text,                         -- BDE WhatsApp number for notifications (e.g. 919876543210)
  role          text not null default 'bde' check (role in ('admin','bde')),
  is_active     boolean not null default true, -- false = removed (cannot log in, never assigned)
  is_available  boolean not null default true, -- false = on leave (can log in, not assigned new leads)
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- App settings (single row)
-- ---------------------------------------------------------------------
create table if not exists public.app_settings (
  id                      int primary key default 1 check (id = 1),
  auto_assign             boolean not null default true,
  notify_bde_whatsapp     boolean not null default false,
  notify_template_name    text not null default 'new_lead_alert',
  notify_template_lang    text not null default 'en',
  services                text[] not null default array[
    'Social Media Marketing','Performance Marketing','SEO','Website Development',
    'Branding','Content Production','Influencer Marketing','Other'],
  updated_at              timestamptz not null default now()
);
insert into public.app_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Leads
-- ---------------------------------------------------------------------
create table if not exists public.leads (
  id                 uuid primary key default gen_random_uuid(),
  lead_no            bigint generated always as identity unique,
  created_at         timestamptz not null default now(),
  customer_name      text not null default '',
  phone              text not null,             -- digits only, with country code (e.g. 919876543210)
  business_name      text,
  service_required   text,
  lead_source        text not null default 'WhatsApp',
  campaign           text,                      -- ad headline / campaign id when available
  first_message      text,
  assigned_bde_id    uuid references public.profiles(id) on delete set null,
  assigned_at        timestamptz,
  status             text not null default 'new' check (status in (
                       'new','contacted','interested','not_interested','follow_up',
                       'meeting','proposal','negotiation','converted','lost')),
  estimated_budget   numeric(14,2),
  follow_up_at       timestamptz,
  last_contacted_at  timestamptz,
  deal_value         numeric(14,2),
  remarks            text,
  wa_message_id      text,
  last_inbound_at    timestamptz,
  updated_at         timestamptz not null default now(),
  constraint leads_phone_unique unique (phone),
  constraint leads_phone_digits check (phone ~ '^[0-9]{8,15}$')
);

create index if not exists leads_assigned_idx  on public.leads (assigned_bde_id);
create index if not exists leads_status_idx    on public.leads (status);
create index if not exists leads_created_idx   on public.leads (created_at desc);
create index if not exists leads_follow_up_idx on public.leads (follow_up_at);

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active);
$$;

create or replace function public.is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_active);
$$;

-- Normalise a phone number to digits with country code (defaults to India +91)
create or replace function public.normalize_phone(p text)
returns text language plpgsql immutable as $$
declare d text := regexp_replace(coalesce(p,''), '\D', '', 'g');
begin
  if length(d) = 11 and left(d,1) = '0' then d := '91' || substr(d,2); end if;
  if length(d) = 10 then d := '91' || d; end if;
  return d;
end $$;

-- Auto-create a profile when an auth user is created
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
    new.email,
    nullif(public.normalize_phone(new.raw_user_meta_data->>'phone'), ''),
    case when new.raw_user_meta_data->>'role' = 'admin' then 'admin' else 'bde' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Lead write guard: BDEs may only change their working fields
-- ---------------------------------------------------------------------
create or replace function public.leads_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.phone := public.normalize_phone(new.phone);

  if tg_op = 'UPDATE' then
    new.updated_at := now();

    -- BDE restrictions (service-role / webhook calls have auth.uid() = null and are trusted)
    if auth.uid() is not null and not public.is_admin() then
      if new.assigned_bde_id is distinct from old.assigned_bde_id
         or new.phone is distinct from old.phone
         or new.lead_no is distinct from old.lead_no
         or new.created_at is distinct from old.created_at
         or new.lead_source is distinct from old.lead_source
         or new.campaign is distinct from old.campaign
         or new.first_message is distinct from old.first_message then
        raise exception 'BDEs can only update status, remarks, follow-ups, budget, deal value and customer details';
      end if;
    end if;

    -- Moving the lead forward from "New" counts as contact
    if new.status is distinct from old.status
       and new.status <> 'new'
       and new.last_contacted_at is not distinct from old.last_contacted_at then
      new.last_contacted_at := now();
    end if;

    if new.assigned_bde_id is distinct from old.assigned_bde_id then
      new.assigned_at := case when new.assigned_bde_id is null then null else now() end;
    end if;
  else
    if new.assigned_bde_id is not null and new.assigned_at is null then
      new.assigned_at := now();
    end if;
    -- A BDE adding a lead manually always owns it
    if auth.uid() is not null and not public.is_admin() then
      new.assigned_bde_id := auth.uid();
      new.assigned_at := now();
    end if;
  end if;
  return new;
end $$;

drop trigger if exists leads_before_write on public.leads;
create trigger leads_before_write before insert or update on public.leads
  for each row execute function public.leads_before_write();

-- ---------------------------------------------------------------------
-- Balanced random assignment (transaction-safe)
--   Picks among active + available BDEs the ones with the FEWEST leads
--   assigned today (then over 30 days), and chooses randomly among ties. An advisory lock serialises
--   concurrent webhook calls so two leads can't race to the same BDE.
-- ---------------------------------------------------------------------
create or replace function public.pick_bde()
returns uuid language plpgsql volatile security definer set search_path = public as $$
declare chosen uuid;
begin
  perform pg_advisory_xact_lock(hashtext('kmedia_lead_assignment'));
  -- Balance on today's (IST) count first, then the last 30 days, then random.
  select p.id into chosen
  from public.profiles p
  left join public.leads l on l.assigned_bde_id = p.id
       and l.assigned_at >= now() - interval '30 days'
  where p.role = 'bde' and p.is_active and p.is_available
  group by p.id
  order by count(l.id) filter (where l.assigned_at >=
             (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')) asc,
           count(l.id) asc,
           random()
  limit 1;
  return chosen;  -- null when nobody is available → lead stays unassigned
end $$;

-- Called by the WhatsApp webhook (service role only).
-- Returns the lead and whether it was newly created.
create or replace function public.capture_whatsapp_lead(
  p_phone text, p_name text, p_message text, p_source text,
  p_campaign text, p_wa_message_id text, p_received_at timestamptz
) returns table (lead_id uuid, lead_no bigint, is_new boolean, assigned_bde_id uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_phone text := public.normalize_phone(p_phone);
  v_bde uuid;
  v_auto boolean;
  v_lead public.leads%rowtype;
begin
  perform pg_advisory_xact_lock(hashtext('kmedia_lead_phone:' || v_phone));

  select * into v_lead from public.leads where phone = v_phone;
  if found then
    -- Duplicate: keep the original BDE, just record the latest contact
    update public.leads set last_inbound_at = greatest(coalesce(last_inbound_at, p_received_at), p_received_at)
      where id = v_lead.id;
    return query select v_lead.id, v_lead.lead_no, false, v_lead.assigned_bde_id;
    return;
  end if;

  select auto_assign into v_auto from public.app_settings where id = 1;
  if coalesce(v_auto, true) then v_bde := public.pick_bde(); end if;

  insert into public.leads (customer_name, phone, first_message, lead_source, campaign,
                            wa_message_id, created_at, last_inbound_at, assigned_bde_id)
  values (coalesce(nullif(trim(p_name),''), 'WhatsApp User'), v_phone, p_message,
          coalesce(nullif(p_source,''),'WhatsApp'), nullif(p_campaign,''),
          p_wa_message_id, coalesce(p_received_at, now()), coalesce(p_received_at, now()), v_bde)
  returning * into v_lead;

  return query select v_lead.id, v_lead.lead_no, true, v_lead.assigned_bde_id;
end $$;

-- Manually add a lead from the app (admin or BDE). Prevents duplicates by phone.
create or replace function public.add_manual_lead(
  p_name text, p_phone text, p_business text, p_service text, p_source text,
  p_budget numeric, p_remarks text, p_bde uuid, p_auto boolean
) returns table (lead_id uuid, lead_no bigint, assigned_bde_id uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_phone text := public.normalize_phone(p_phone);
  v_bde uuid;
  v_existing bigint;
  v_lead public.leads%rowtype;
begin
  if not public.is_active_user() then raise exception 'Not allowed'; end if;
  if v_phone !~ '^[0-9]{8,15}$' then raise exception 'Enter a valid phone number'; end if;

  perform pg_advisory_xact_lock(hashtext('kmedia_lead_phone:' || v_phone));
  select l.lead_no into v_existing from public.leads l where l.phone = v_phone;
  if found then
    raise exception 'Duplicate: a lead with this number already exists (KM-%)', lpad(v_existing::text, 4, '0');
  end if;

  if not public.is_admin() then
    v_bde := auth.uid();
  elsif p_auto then
    v_bde := public.pick_bde();
  else
    v_bde := p_bde;
  end if;

  insert into public.leads (customer_name, phone, business_name, service_required, lead_source,
                            estimated_budget, remarks, assigned_bde_id)
  values (coalesce(nullif(trim(p_name),''),'Unknown'), v_phone, nullif(trim(p_business),''),
          nullif(p_service,''), coalesce(nullif(trim(p_source),''),'Manual'), p_budget,
          nullif(trim(p_remarks),''), v_bde)
  returning * into v_lead;

  return query select v_lead.id, v_lead.lead_no, v_lead.assigned_bde_id;
end $$;

-- Admin: auto-assign every unassigned lead (e.g. after a BDE becomes available)
create or replace function public.assign_unassigned_leads()
returns int language plpgsql security definer set search_path = public as $$
declare r record; v_bde uuid; n int := 0;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  for r in select id from public.leads where assigned_bde_id is null order by created_at for update skip locked loop
    v_bde := public.pick_bde();
    exit when v_bde is null;
    update public.leads set assigned_bde_id = v_bde where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------------------------------------------------------------------
-- Dashboard statistics (respects row level security: BDEs see their own)
-- ---------------------------------------------------------------------
create or replace function public.dashboard_stats(p_bde uuid default null)
returns json language sql stable security invoker set search_path = public as $$
  with l as (select * from public.leads where p_bde is null or assigned_bde_id = p_bde),
  today as (select (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata') as start)
  select json_build_object(
    'total',            (select count(*) from l),
    'today',            (select count(*) from l, today where l.created_at >= today.start),
    'new',              (select count(*) from l where status = 'new'),
    'pending_followups',(select count(*) from l where follow_up_at is not null
                           and status not in ('converted','lost','not_interested')),
    'overdue_followups',(select count(*) from l where follow_up_at < now()
                           and status not in ('converted','lost','not_interested')),
    'interested',       (select count(*) from l where status = 'interested'),
    'converted',        (select count(*) from l where status = 'converted'),
    'lost',             (select count(*) from l where status = 'lost'),
    'unassigned',       (select count(*) from l where assigned_bde_id is null),
    'converted_value',  (select coalesce(sum(deal_value),0) from l where status = 'converted'),
    'by_status',        (select coalesce(json_object_agg(status, c), '{}'::json)
                           from (select status, count(*) as c from l group by status) x),
    'by_source',        (select coalesce(json_agg(json_build_object('source', lead_source, 'n', c) order by c desc), '[]'::json)
                           from (select lead_source, count(*) as c from l group by lead_source) x),
    'open_count',       (select count(*) from l where status not in ('converted','lost','not_interested')),
    'open_pipeline',    (select coalesce(sum(estimated_budget),0) from l where status not in ('converted','lost','not_interested')),
    'daily',            (select json_agg(json_build_object('d', to_char(d,'YYYY-MM-DD'), 'n',
                           (select count(*) from l where (l.created_at at time zone 'Asia/Kolkata')::date = d)) order by d)
                         from generate_series((now() at time zone 'Asia/Kolkata')::date - 13,
                                              (now() at time zone 'Asia/Kolkata')::date, interval '1 day') as g(ts),
                              lateral (select g.ts::date as d) dd)
  );
$$;

create or replace function public.bde_performance()
returns table (bde_id uuid, full_name text, is_active boolean, is_available boolean,
               assigned bigint, contacted bigint, converted bigint, revenue numeric)
language sql stable security invoker set search_path = public as $$
  select p.id, p.full_name, p.is_active, p.is_available,
         count(l.id),
         count(l.id) filter (where l.status <> 'new'),
         count(l.id) filter (where l.status = 'converted'),
         coalesce(sum(l.deal_value) filter (where l.status = 'converted'), 0)
  from public.profiles p
  left join public.leads l on l.assigned_bde_id = p.id
  where p.role = 'bde'
  group by p.id
  order by p.is_active desc, p.full_name;
$$;

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.leads        enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (public.is_active_user());
drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists leads_select on public.leads;
create policy leads_select on public.leads for select to authenticated
  using (public.is_admin() or (assigned_bde_id = auth.uid() and public.is_active_user()));
drop policy if exists leads_insert on public.leads;
create policy leads_insert on public.leads for insert to authenticated
  with check (public.is_active_user());
drop policy if exists leads_update on public.leads;
create policy leads_update on public.leads for update to authenticated
  using (public.is_admin() or (assigned_bde_id = auth.uid() and public.is_active_user()))
  with check (public.is_admin() or (assigned_bde_id = auth.uid() and public.is_active_user()));
drop policy if exists leads_delete on public.leads;
create policy leads_delete on public.leads for delete to authenticated
  using (public.is_admin());

drop policy if exists settings_select on public.app_settings;
create policy settings_select on public.app_settings for select to authenticated
  using (public.is_active_user());
drop policy if exists settings_update on public.app_settings;
create policy settings_update on public.app_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Function privileges
revoke execute on function public.capture_whatsapp_lead(text,text,text,text,text,text,timestamptz) from public, anon, authenticated;
revoke execute on function public.pick_bde() from public, anon, authenticated;
grant execute on function public.capture_whatsapp_lead(text,text,text,text,text,text,timestamptz) to service_role;
grant execute on function public.add_manual_lead(text,text,text,text,text,numeric,text,uuid,boolean) to authenticated, service_role;
grant execute on function public.assign_unassigned_leads() to authenticated;
grant execute on function public.dashboard_stats(uuid) to authenticated;
grant execute on function public.bde_performance() to authenticated;

-- ---------------------------------------------------------------------
-- Real-time updates
-- ---------------------------------------------------------------------
alter table public.leads replica identity full;
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'leads') then
    alter publication supabase_realtime add table public.leads;
  end if;
end $$;
