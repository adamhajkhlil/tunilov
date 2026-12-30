-- Server-side compliance kill switch. Default is CLOSED.
create schema if not exists private;
create table if not exists private.runtime_flags (
  flag_key text primary key,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into private.runtime_flags(flag_key,enabled)
values ('data_processing_enabled',false)
on conflict (flag_key) do nothing;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to postgres, service_role;
revoke all on table private.runtime_flags from public, anon, authenticated;
grant all on table private.runtime_flags to service_role;

create or replace function public.data_processing_enabled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select enabled from private.runtime_flags where flag_key='data_processing_enabled'),
    false
  );
$$;
revoke all on function public.data_processing_enabled() from public;
grant execute on function public.data_processing_enabled() to anon, authenticated, service_role, authenticator;

create or replace function public.enforce_tunilov_data_processing_gate()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.data_processing_enabled() then
    raise sqlstate 'PGRST'
      using message = 'TUNILOV is temporarily closed while required privacy and data-transfer approvals are pending.',
            detail = '{"status":503}';
  end if;
end;
$$;
revoke all on function public.enforce_tunilov_data_processing_gate() from public;
grant execute on function public.enforce_tunilov_data_processing_gate() to authenticator, anon, authenticated, service_role;

-- Restrict every existing public-schema and Storage RLS policy with the same
-- server-controlled flag. This protects Data API, Realtime and Storage RLS.
do $$
declare
  p record;
  v_sql text;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname in ('public','storage')
  loop
    v_sql := format('alter policy %I on %I.%I',p.policyname,p.schemaname,p.tablename);
    if p.qual is not null then
      v_sql := v_sql || format(' using ((select public.data_processing_enabled()) and (%s))',p.qual);
    end if;
    if p.with_check is not null then
      v_sql := v_sql || format(' with check ((select public.data_processing_enabled()) and (%s))',p.with_check);
    end if;
    execute v_sql;
  end loop;
end;
$$;

-- Public media URLs bypass object RLS on public buckets. Make media private
-- while the release is held; access can be restored only after the legal review.
update storage.buckets set public=false where id in ('profile-media','posts','reels');

-- Apply the same hold before every PostgREST Data API request, including RPCs.
alter role authenticator set pgrst.db_pre_request = 'public.enforce_tunilov_data_processing_gate';
notify pgrst, 'reload config';
