-- Existing users have no recorded acceptance timestamp. Do not infer one.
alter table public.profiles
  add column if not exists privacy_accepted_at timestamptz,
  add column if not exists privacy_policy_version text;
notify pgrst, 'reload schema';
