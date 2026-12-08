
CREATE TABLE IF NOT EXISTS public.internal_job_tokens (
  name text PRIMARY KEY,
  token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.internal_job_tokens TO service_role;
ALTER TABLE public.internal_job_tokens ENABLE ROW LEVEL SECURITY;
INSERT INTO public.internal_job_tokens (name, token)
VALUES ('cron', encode(extensions.gen_random_bytes(32), 'hex'))
ON CONFLICT (name) DO NOTHING;

DO $$
DECLARE j record; hdr text := 'jsonb_build_object(''Content-Type'',''application/json'',''x-job-token'',(SELECT token FROM public.internal_job_tokens WHERE name = ''cron''))';
BEGIN
  FOR j IN SELECT jobid, jobname FROM cron.job WHERE jobname IN ('companion-daily-checkin','publish-feed-queue-hourly','plan-feed-content-daily') LOOP
    PERFORM cron.alter_job(j.jobid, command := format(
      'SELECT net.http_post(url := %L, headers := %s, body := %L::jsonb);',
      'https://cgkvvfybtaynwvvfcyob.supabase.co/functions/v1/' || CASE j.jobname
        WHEN 'companion-daily-checkin' THEN 'companion-checkin'
        WHEN 'publish-feed-queue-hourly' THEN 'publish-feed-queue'
        ELSE 'plan-feed-content' END,
      hdr,
      CASE j.jobname WHEN 'companion-daily-checkin' THEN '{}' WHEN 'publish-feed-queue-hourly' THEN '{"source": "cron"}' ELSE '{"days": 3}' END));
  END LOOP;
END $$;

-- Ownership columns for reactions
ALTER TABLE public.community_reactions ADD COLUMN IF NOT EXISTS reactor_user_id uuid;
ALTER TABLE public.comment_reactions ADD COLUMN IF NOT EXISTS reactor_user_id uuid;

CREATE OR REPLACE FUNCTION public.set_engagement_owner()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('anon','authenticated') THEN
    IF TG_TABLE_NAME = 'community_likes' THEN NEW.liker_user_id := auth.uid();
    ELSE NEW.reactor_user_id := auth.uid(); END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS set_owner_likes ON public.community_likes;
CREATE TRIGGER set_owner_likes BEFORE INSERT ON public.community_likes FOR EACH ROW EXECUTE FUNCTION public.set_engagement_owner();
DROP TRIGGER IF EXISTS set_owner_reactions ON public.community_reactions;
CREATE TRIGGER set_owner_reactions BEFORE INSERT ON public.community_reactions FOR EACH ROW EXECUTE FUNCTION public.set_engagement_owner();
DROP TRIGGER IF EXISTS set_owner_comment_reactions ON public.comment_reactions;
CREATE TRIGGER set_owner_comment_reactions BEFORE INSERT ON public.comment_reactions FOR EACH ROW EXECUTE FUNCTION public.set_engagement_owner();

CREATE OR REPLACE FUNCTION public.delete_my_like(_post_id uuid, _session_id text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.community_likes WHERE post_id = _post_id AND auth.uid() IS NOT NULL AND liker_user_id = auth.uid()
$$;
CREATE OR REPLACE FUNCTION public.delete_my_reaction(_post_id uuid, _emoji text, _session_id text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.community_reactions WHERE post_id = _post_id AND emoji = _emoji AND auth.uid() IS NOT NULL AND reactor_user_id = auth.uid()
$$;
CREATE OR REPLACE FUNCTION public.delete_my_comment_reaction(_comment_id uuid, _emoji text, _session_id text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.comment_reactions WHERE comment_id = _comment_id AND emoji = _emoji AND auth.uid() IS NOT NULL AND reactor_user_id = auth.uid()
$$;
CREATE OR REPLACE FUNCTION public.get_my_liked_posts(_session_id text)
RETURNS TABLE(post_id uuid) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT l.post_id FROM public.community_likes l WHERE auth.uid() IS NOT NULL AND l.liker_user_id = auth.uid()
$$;
CREATE OR REPLACE FUNCTION public.get_post_reactions(_post_ids uuid[], _session_id text)
RETURNS TABLE(id uuid, post_id uuid, emoji text, created_at timestamptz, session_id text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT r.id, r.post_id, r.emoji, r.created_at,
         CASE WHEN auth.uid() IS NOT NULL AND r.reactor_user_id = auth.uid() THEN _session_id ELSE '' END
  FROM public.community_reactions r WHERE r.post_id = ANY(_post_ids)
$$;
CREATE OR REPLACE FUNCTION public.get_comment_reactions(_comment_ids uuid[], _session_id text)
RETURNS TABLE(id uuid, comment_id uuid, emoji text, created_at timestamptz, session_id text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT r.id, r.comment_id, r.emoji, r.created_at,
         CASE WHEN auth.uid() IS NOT NULL AND r.reactor_user_id = auth.uid() THEN _session_id ELSE '' END
  FROM public.comment_reactions r WHERE r.comment_id = ANY(_comment_ids)
$$;

-- Counted engagement: each person/action counts once
CREATE TABLE IF NOT EXISTS public.engagement_counter_events (
  post_id uuid NOT NULL,
  kind text NOT NULL,
  actor_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, kind, actor_key)
);
GRANT ALL ON public.engagement_counter_events TO service_role;
ALTER TABLE public.engagement_counter_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.increment_likes(post_id_input uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM community_likes WHERE post_id = post_id_input AND liker_user_id = auth.uid()) THEN RETURN; END IF;
  INSERT INTO engagement_counter_events(post_id, kind, actor_key) VALUES (post_id_input, 'like', auth.uid()::text) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN UPDATE community_posts SET likes_count = likes_count + 1 WHERE id = post_id_input; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.decrement_likes(post_id_input uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  IF auth.uid() IS NULL OR EXISTS (SELECT 1 FROM community_likes WHERE post_id = post_id_input AND liker_user_id = auth.uid()) THEN RETURN; END IF;
  DELETE FROM engagement_counter_events WHERE post_id = post_id_input AND kind = 'like' AND actor_key = auth.uid()::text;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN UPDATE community_posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = post_id_input; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.increment_comments(post_id_input uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  INSERT INTO engagement_counter_events(post_id, kind, actor_key)
    SELECT post_id_input, 'comment', c.id::text FROM community_comments c
    WHERE c.post_id = post_id_input AND c.author_id = auth.uid()
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN UPDATE community_posts SET comments_count = comments_count + n WHERE id = post_id_input; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.increment_shares(post_id_input uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM community_posts WHERE id = post_id_input) THEN RETURN; END IF;
  INSERT INTO engagement_counter_events(post_id, kind, actor_key) VALUES (post_id_input, 'share', auth.uid()::text) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN UPDATE community_posts SET shares_count = shares_count + 1 WHERE id = post_id_input; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.increment_views(post_id_input uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n int;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM community_posts WHERE id = post_id_input) THEN RETURN; END IF;
  INSERT INTO engagement_counter_events(post_id, kind, actor_key) VALUES (post_id_input, 'view', auth.uid()::text) ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n > 0 THEN UPDATE community_posts SET views_count = views_count + 1 WHERE id = post_id_input; END IF;
END $$;

REVOKE EXECUTE ON FUNCTION public.increment_likes(uuid), public.decrement_likes(uuid), public.increment_comments(uuid),
  public.increment_shares(uuid), public.increment_views(uuid), public.delete_my_like(uuid, text),
  public.delete_my_reaction(uuid, text, text), public.delete_my_comment_reaction(uuid, text, text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.increment_likes(uuid), public.decrement_likes(uuid), public.increment_comments(uuid),
  public.increment_shares(uuid), public.increment_views(uuid), public.delete_my_like(uuid, text),
  public.delete_my_reaction(uuid, text, text), public.delete_my_comment_reaction(uuid, text, text) TO authenticated, service_role;

-- Counters on posts are server-controlled
CREATE OR REPLACE FUNCTION public.protect_post_counters()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('anon','authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.likes_count := 0; NEW.comments_count := 0; NEW.shares_count := 0; NEW.views_count := 0; NEW.engagement_score := 0;
    ELSE
      NEW.likes_count := OLD.likes_count; NEW.comments_count := OLD.comments_count; NEW.shares_count := OLD.shares_count;
      NEW.views_count := OLD.views_count; NEW.engagement_score := OLD.engagement_score;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_post_counters ON public.community_posts;
CREATE TRIGGER protect_post_counters BEFORE INSERT OR UPDATE ON public.community_posts FOR EACH ROW EXECUTE FUNCTION public.protect_post_counters();

-- Banned sessions cannot comment
CREATE OR REPLACE FUNCTION public.block_banned_comments()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM banned_users WHERE session_id = NEW.anonymous_name) THEN
    RAISE EXCEPTION 'You are not allowed to comment.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS block_banned_comments ON public.community_comments;
CREATE TRIGGER block_banned_comments BEFORE INSERT ON public.community_comments FOR EACH ROW EXECUTE FUNCTION public.block_banned_comments();

-- Conversation members are fixed
CREATE OR REPLACE FUNCTION public.lock_conversation_members()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('anon','authenticated') AND
     (NEW.user_one_id IS DISTINCT FROM OLD.user_one_id OR NEW.user_two_id IS DISTINCT FROM OLD.user_two_id) THEN
    RAISE EXCEPTION 'Conversation members cannot be changed' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS lock_conversation_members ON public.conversations;
CREATE TRIGGER lock_conversation_members BEFORE UPDATE ON public.conversations FOR EACH ROW EXECUTE FUNCTION public.lock_conversation_members();

-- Scoped helper answers
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
      AND (_user_id = auth.uid() OR auth.uid() IS NULL OR EXISTS (SELECT 1 FROM public.user_roles a WHERE a.user_id = auth.uid() AND a.role = 'admin'))
  )
$$;

CREATE OR REPLACE FUNCTION public.find_conversation_between(user_a uuid, user_b uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.conversations
  WHERE auth.uid() IN (user_a, user_b)
    AND ((user_one_id = user_a AND user_two_id = user_b) OR (user_one_id = user_b AND user_two_id = user_a))
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.get_profile_view_counts(_profile_user_id uuid)
RETURNS TABLE(total_views bigint, weekly_views bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*)::bigint,
    CASE WHEN auth.uid() = _profile_user_id
      THEN count(*) FILTER (WHERE viewed_at >= now() - interval '7 days')::bigint ELSE NULL END
  FROM public.profile_views WHERE profile_user_id = _profile_user_id
$$;
