BEGIN;

CREATE OR REPLACE FUNCTION public.increment_video_view(p_video_id text)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.videos
  SET views_count = COALESCE(views_count, 0) + 1
  WHERE id = p_video_id
  RETURNING views_count;
$$;

REVOKE ALL ON FUNCTION public.increment_video_view(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_video_view(text) TO service_role;

COMMIT;