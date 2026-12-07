DROP POLICY IF EXISTS "Authenticated users can create notifications" ON public.notifications;
CREATE POLICY "Users create notifications as themselves" ON public.notifications FOR INSERT TO authenticated
WITH CHECK (actor_id = auth.uid() AND user_id <> auth.uid());

DROP POLICY IF EXISTS "Authenticated can add participants" ON public.conversation_participants;
CREATE POLICY "Users add themselves to own conversations" ON public.conversation_participants FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id AND (c.user_one_id = auth.uid() OR c.user_two_id = auth.uid())));

DROP POLICY IF EXISTS "Anyone can report content" ON public.reported_content;
CREATE POLICY "Anyone can report content" ON public.reported_content FOR INSERT TO anon, authenticated
WITH CHECK (length(reporter_session_id) BETWEEN 8 AND 128 AND content_type IN ('post','comment','user','message','profile') AND status = 'pending' AND (reason IS NULL OR length(reason) <= 1000));

DROP POLICY IF EXISTS "Anyone can insert visitors" ON public.visitors;
CREATE POLICY "Anyone can insert visitors" ON public.visitors FOR INSERT TO anon, authenticated
WITH CHECK (length(session_id) BETWEEN 8 AND 128 AND visit_time > now() - interval '1 hour' AND visit_time < now() + interval '5 minutes');

DROP POLICY IF EXISTS "Anyone can create comment reactions" ON public.comment_reactions;
CREATE POLICY "Anyone can create comment reactions" ON public.comment_reactions FOR INSERT TO anon, authenticated
WITH CHECK (length(session_id) BETWEEN 8 AND 128 AND length(emoji) BETWEEN 1 AND 16);

DROP POLICY IF EXISTS "Anyone can create reactions" ON public.community_reactions;
CREATE POLICY "Anyone can create reactions" ON public.community_reactions FOR INSERT TO anon, authenticated
WITH CHECK (length(session_id) BETWEEN 8 AND 128 AND length(emoji) BETWEEN 1 AND 16);

DROP POLICY IF EXISTS "Authenticated users can upload community media" ON storage.objects;
CREATE POLICY "Authenticated users can upload community media" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'community-media' AND owner = auth.uid());