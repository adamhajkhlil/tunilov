-- TUNILOV privacy and access-control hardening.
-- Correct message membership predicates: the previous policy compared the
-- membership row to itself and therefore did not restrict conversation access.
drop policy if exists "Members can read messages" on public.messages;
create policy "Members can read messages"
on public.messages for select
to authenticated
using (
  exists (
    select 1
    from public.conversation_members m
    where m.conversation_id = messages.conversation_id
      and m.user_id = (select auth.uid())
  )
);

drop policy if exists "Members can send messages" on public.messages;
create policy "Members can send messages"
on public.messages for insert
to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1
    from public.conversation_members m
    where m.conversation_id = messages.conversation_id
      and m.user_id = (select auth.uid())
  )
);

-- Remove table-wide profile access so sensitive columns cannot be selected
-- through the Data API. Regrant only fields intended for normal profile use.
revoke select, insert, update on table public.profiles from authenticated;
grant select (
  id, username, display_name, bio, city, languages, interests,
  relationship_intents, avatar_url, created_at, updated_at, occupation,
  education, hometown, relationship_status, children, smoking, drinking,
  exercise, pets, zodiac_sign, looking_for, communication_style,
  weekend_style, favorite_topics
) on table public.profiles to authenticated;
grant insert (
  id, username, display_name, bio, city, languages, interests,
  relationship_intents, avatar_url, occupation, education, hometown,
  relationship_status, children, smoking, drinking, exercise, pets,
  zodiac_sign, looking_for, communication_style, weekend_style, favorite_topics
) on table public.profiles to authenticated;
grant update (
  username, display_name, bio, city, languages, interests,
  relationship_intents, avatar_url, occupation, education, hometown,
  relationship_status, children, smoking, drinking, exercise, pets,
  zodiac_sign, looking_for, communication_style, weekend_style, favorite_topics
) on table public.profiles to authenticated;

-- Ethnicity is special-category personal data under Tunisian law.
-- Stop retaining legacy ethnicity entries until the operator has a lawful,
-- documented basis and any required INPDP authorisation.
update public.profiles set ethnicity = null where ethnicity is not null;
update public.private_profile_details set ethnicity = null where ethnicity is not null;
update public.user_preferences
set ethnicity_preferences = '{}'::text[]
where cardinality(ethnicity_preferences) > 0;
