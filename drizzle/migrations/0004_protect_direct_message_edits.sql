CREATE OR REPLACE FUNCTION public.protect_direct_message_update()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF current_user IN ('anon','authenticated') THEN
    IF NEW.sender_id IS DISTINCT FROM OLD.sender_id OR NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at OR NEW.reply_to_message_id IS DISTINCT FROM OLD.reply_to_message_id THEN
      RAISE EXCEPTION 'Message details cannot be changed' USING ERRCODE = '42501';
    END IF;
    IF auth.uid() IS DISTINCT FROM OLD.sender_id THEN
      IF NEW.content IS DISTINCT FROM OLD.content OR NEW.edited_at IS DISTINCT FROM OLD.edited_at
         OR NEW.deleted_for_everyone IS DISTINCT FROM OLD.deleted_for_everyone
         OR NEW.attachment_url IS DISTINCT FROM OLD.attachment_url OR NEW.attachment_type IS DISTINCT FROM OLD.attachment_type THEN
        RAISE EXCEPTION 'Only the sender can change this message' USING ERRCODE = '42501';
      END IF;
    ELSIF OLD.deleted_for_everyone THEN
      IF NEW.content IS DISTINCT FROM OLD.content OR NOT NEW.deleted_for_everyone OR NEW.attachment_url IS DISTINCT FROM OLD.attachment_url THEN
        RAISE EXCEPTION 'Unsent messages cannot be changed' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  IF NEW.deleted_for_everyone AND NOT OLD.deleted_for_everyone THEN
    NEW.content := ''; NEW.attachment_url := NULL; NEW.attachment_type := NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER protect_direct_message_update BEFORE UPDATE ON public.direct_messages
FOR EACH ROW EXECUTE FUNCTION public.protect_direct_message_update();