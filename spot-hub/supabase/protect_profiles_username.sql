ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_format_check
CHECK (
  username IS NOT NULL
  AND username COLLATE "C" ~ '^[a-zA-Z0-9_]{1,32}$'
  AND lower(username COLLATE "C") NOT IN ('me', 'edit', 'catalog', 'watchlist', 'reviews', 'security', 'settings')
) NOT VALID;

ALTER TABLE public.profiles VALIDATE CONSTRAINT profiles_username_format_check;