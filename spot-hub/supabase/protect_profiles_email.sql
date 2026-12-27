BEGIN;

DROP POLICY IF EXISTS "profiles select" ON public.profiles;

ALTER POLICY "profiles own insert/update" ON public.profiles
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id);

ALTER POLICY "profiles own update" ON public.profiles
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

REVOKE SELECT ON public.profiles FROM PUBLIC, anon, authenticated;
REVOKE SELECT (email) ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, username, avatar_url, bio, created_at) ON public.profiles TO anon, authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;