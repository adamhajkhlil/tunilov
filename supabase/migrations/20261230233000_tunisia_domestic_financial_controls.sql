-- Tunisia-only financial safeguards. These remain closed until provider and legal onboarding.
insert into private.runtime_flags(flag_key,enabled)
values
  ('financial_operations_enabled',false),
  ('domestic_card_topups_enabled',false),
  ('d17_topups_enabled',false),
  ('creator_payouts_enabled',false)
on conflict (flag_key) do nothing;

create table if not exists private.creator_kyc_status (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'not_started'
    check (status in ('not_started','pending','verified','rejected','expired','review_required')),
  provider_code text,
  provider_customer_ref text,
  provider_case_ref text,
  verified_at timestamptz,
  expires_at timestamptz,
  country_code char(2) not null default 'TN' check (country_code = 'TN'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private.creator_payout_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  country_code char(2) not null default 'TN' check (country_code = 'TN'),
  payout_method text not null check (payout_method = 'wafacash_cash_pickup'),
  provider_code text,
  provider_account_ref text,
  account_last4 text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

revoke all on table private.creator_kyc_status from public, anon, authenticated;
revoke all on table private.creator_payout_accounts from public, anon, authenticated;
grant all on table private.creator_kyc_status to service_role;
grant all on table private.creator_payout_accounts to service_role;

create or replace function public.request_creator_withdrawal(p_amount bigint)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_gross_tnd numeric(12,3);
  v_commission_tnd numeric(12,3);
  v_kyc_status text;
  v_kyc_country text;
  v_payout_country text;
  v_payout_verified timestamptz;
  v_payout_method text;
  v_provider_code text;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;

  if not coalesce((select enabled from private.runtime_flags where flag_key='creator_payouts_enabled'),false) then
    raise exception 'Creator withdrawals are temporarily unavailable until TUNILOV completes its licensed Tunisian payout-provider onboarding.';
  end if;

  select status,country_code into v_kyc_status,v_kyc_country
  from private.creator_kyc_status where user_id=v_uid;
  if v_kyc_status is distinct from 'verified' or v_kyc_country is distinct from 'TN' then
    raise exception 'Complete identity verification with TUNILOV approved Tunisian financial partner before requesting a withdrawal.';
  end if;

  select country_code,verified_at,payout_method,provider_code
    into v_payout_country,v_payout_verified,v_payout_method,v_provider_code
  from private.creator_payout_accounts where user_id=v_uid;
  if v_payout_country is distinct from 'TN' or v_payout_verified is null
     or v_payout_method is distinct from 'wafacash_cash_pickup'
     or upper(coalesce(v_provider_code,'')) is distinct from 'WAFACASH' then
    raise exception 'Only verified Wafacash cash pickup is supported. No bank or D17 fallback is available.';
  end if;

  if p_amount is null or p_amount < 100000 or p_amount > 1000000000 then
    raise exception 'Minimum withdrawal is 100,000 T Coins (100 TND)';
  end if;

  insert into public.wallet_accounts(user_id) values(v_uid) on conflict(user_id) do nothing;
  perform 1 from public.wallet_accounts where user_id=v_uid for update;
  update public.wallet_accounts
    set earned_available=earned_available-p_amount,
        earned_reserved=earned_reserved+p_amount,
        updated_at=now()
    where user_id=v_uid and earned_available>=p_amount;
  if not found then raise exception 'Insufficient withdrawable creator earnings'; end if;

  v_gross_tnd := p_amount::numeric / 1000;
  v_commission_tnd := round(v_gross_tnd * 0.20,3);

  insert into public.creator_withdrawals(
    user_id,amount_credits,status,platform_commission_tnd,payout_fee_tnd,payout_amount_tnd
  ) values(
    v_uid,p_amount,'pending_provider',v_commission_tnd,null,
    round(v_gross_tnd-v_commission_tnd,3)
  ) returning id into v_id;

  insert into public.wallet_ledger(
    user_id,event_type,earned_delta,earned_reserved_delta,reference_type,reference_id,idempotency_key,metadata
  ) values(
    v_uid,'withdrawal_reserve',-p_amount,p_amount,'withdrawal',v_id::text,
    'withdrawal:'||v_id::text,
    jsonb_build_object('gross_tnd',v_gross_tnd,'platform_commission_tnd',v_commission_tnd,'commission_rate',0.20,'payout_method','wafacash_cash_pickup','payout_provider','WAFACASH')
  );
  return v_id;
end;
$function$;

revoke all on function public.request_creator_withdrawal(bigint) from public;
grant execute on function public.request_creator_withdrawal(bigint) to authenticated, service_role;
