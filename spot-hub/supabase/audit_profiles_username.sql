SELECT data_type, udt_name, is_nullable, character_maximum_length, collation_name
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'username';

SELECT conname, convalidated, pg_get_constraintdef(oid)
FROM pg_constraint WHERE conrelid = 'public.profiles'::regclass;

SELECT indexrelid::regclass, indisvalid, pg_get_indexdef(indexrelid)
FROM pg_index WHERE indrelid = 'public.profiles'::regclass;

SELECT tgrelid::regclass, tgname, tgenabled, pg_get_triggerdef(oid), pg_get_functiondef(tgfoid)
FROM pg_trigger
WHERE NOT tgisinternal AND tgrelid IN ('public.profiles'::regclass, 'auth.users'::regclass);

SELECT c.relrowsecurity, p.policyname, p.roles, p.cmd, p.qual, p.with_check
FROM pg_class c LEFT JOIN pg_policies p ON p.schemaname = 'public' AND p.tablename = 'profiles'
WHERE c.oid = 'public.profiles'::regclass;

SELECT u.id FROM auth.users u LEFT JOIN public.profiles p ON p.id = u.id WHERE p.id IS NULL;

WITH audit AS (
  SELECT id, username,
    username IS NULL OR username COLLATE "C" !~ '^[a-zA-Z0-9_]{1,32}$' AS invalid_format,
    lower(username COLLATE "C") IN ('me', 'edit', 'catalog', 'watchlist', 'reviews', 'security', 'settings') AS reserved_name,
    count(username) OVER (PARTITION BY lower(username COLLATE "C")) AS duplicate_count
  FROM public.profiles
)
SELECT * FROM audit WHERE invalid_format OR reserved_name OR duplicate_count > 1
ORDER BY lower(username COLLATE "C"), id;