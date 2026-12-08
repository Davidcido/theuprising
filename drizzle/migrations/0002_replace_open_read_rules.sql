CREATE OR REPLACE FUNCTION public.viewer_blocked_by(_owner uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _owner IS NOT NULL AND auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.user_blocks WHERE blocker_id = _owner AND blocked_id = auth.uid())
$$;
REVOKE EXECUTE ON FUNCTION public.viewer_blocked_by(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.viewer_blocked_by(uuid) TO anon, authenticated, service_role;

DROP POLICY "Anyone can read posts" ON public.community_posts;
CREATE POLICY "Visible posts are readable" ON public.community_posts FOR SELECT TO anon, authenticated
  USING (NOT public.viewer_blocked_by(author_id));

DROP POLICY "Anyone can read comments" ON public.community_comments;
CREATE POLICY "Visible comments are readable" ON public.community_comments FOR SELECT TO anon, authenticated
  USING (NOT public.viewer_blocked_by(author_id));

DROP POLICY "Anyone can read reactions" ON public.community_reactions;
CREATE POLICY "Visible reactions are readable" ON public.community_reactions FOR SELECT TO anon, authenticated
  USING (NOT public.viewer_blocked_by(reactor_user_id));

DROP POLICY "Anyone can read comment reactions" ON public.comment_reactions;
CREATE POLICY "Visible comment reactions are readable" ON public.comment_reactions FOR SELECT TO anon, authenticated
  USING (NOT public.viewer_blocked_by(reactor_user_id));

DROP POLICY "Anyone can read profiles" ON public.profiles;
CREATE POLICY "Visible profiles are readable" ON public.profiles FOR SELECT TO anon, authenticated
  USING (NOT public.viewer_blocked_by(user_id));

DROP POLICY "Anyone can read follows" ON public.follows;
CREATE POLICY "Visible follows are readable" ON public.follows FOR SELECT TO anon, authenticated
  USING (NOT public.viewer_blocked_by(follower_id) AND NOT public.viewer_blocked_by(following_id));

DROP POLICY "Anyone can read reposts" ON public.community_reposts;
CREATE POLICY "Visible reposts are readable" ON public.community_reposts FOR SELECT TO anon, authenticated
  USING (NOT public.viewer_blocked_by(user_id));

DROP POLICY "Anyone can read community settings" ON public.community_settings;
CREATE POLICY "Public can read community status" ON public.community_settings FOR SELECT TO anon, authenticated
  USING (key = 'community_status');
CREATE POLICY "Admins can read all settings" ON public.community_settings FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));