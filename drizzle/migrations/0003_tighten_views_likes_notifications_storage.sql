DROP POLICY IF EXISTS "Own profile views only" ON public.profile_views;
CREATE POLICY "Signed-in viewers record views" ON public.profile_views FOR INSERT TO authenticated
WITH CHECK (viewer_id = auth.uid() AND profile_user_id <> auth.uid()
  AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = profile_user_id));

CREATE OR REPLACE FUNCTION public.get_profile_view_counts(_profile_user_id uuid)
 RETURNS TABLE(total_views bigint, weekly_views bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT count(DISTINCT (viewer_id, viewed_at::date))::bigint,
         count(DISTINCT (viewer_id, viewed_at::date)) FILTER (WHERE viewed_at >= now() - interval '7 days')::bigint
  FROM public.profile_views
  WHERE profile_user_id = _profile_user_id AND auth.uid() IS NOT NULL AND auth.uid() = _profile_user_id
$$;
REVOKE EXECUTE ON FUNCTION public.get_profile_view_counts(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_profile_view_counts(uuid) TO authenticated;

DROP POLICY IF EXISTS "Anyone can create likes" ON public.community_likes;
CREATE POLICY "Signed-in users like as themselves" ON public.community_likes FOR INSERT TO authenticated
WITH CHECK (liker_user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.community_posts p WHERE p.id = post_id));
DROP POLICY IF EXISTS "Anyone can read likes" ON public.community_likes;
CREATE POLICY "Likes on visible posts are readable" ON public.community_likes FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.community_posts p WHERE p.id = post_id AND NOT public.viewer_blocked_by(p.author_id)));

DROP POLICY IF EXISTS "Users create notifications as themselves" ON public.notifications;
CREATE POLICY "Users create notifications as themselves" ON public.notifications FOR INSERT TO authenticated
WITH CHECK (actor_id = auth.uid() AND user_id <> auth.uid()
  AND NOT EXISTS (SELECT 1 FROM public.user_blocks b WHERE b.blocker_id = user_id AND b.blocked_id = auth.uid()));

DROP POLICY IF EXISTS "Anyone can read avatars" ON storage.objects;
CREATE POLICY "Owners can read own avatar files" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (auth.uid())::text);
DROP POLICY IF EXISTS "Anyone can read community media" ON storage.objects;
CREATE POLICY "Owners can read own community media" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'community-media' AND owner = auth.uid());