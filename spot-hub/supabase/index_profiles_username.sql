CREATE UNIQUE INDEX CONCURRENTLY profiles_username_lower_uidx
ON public.profiles (lower(username COLLATE "C"));