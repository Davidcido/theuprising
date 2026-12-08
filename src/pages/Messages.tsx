import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Send, ArrowLeft, Mail, Image, Phone, Video, Flag, Ban, X, MoreVertical, User, Paperclip, MessageCircleHeart, Check, Pencil, Copy, CheckSquare, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuthReady } from "@/hooks/useAuthReady";
import UserAvatar from "@/components/UserAvatar";
import { useConversations, useMessages, type DirectMessage } from "@/hooks/useConversations";
import { useMessageReactions } from "@/hooks/useMessageReactions";
import { useGlobalCalls } from "@/hooks/useGlobalCalls";
import { useBlocks } from "@/hooks/useBlocks";
import { useTypingIndicator } from "@/hooks/useTypingIndicator";
import { formatDistanceToNow, isSameDay, isToday, isYesterday, format } from "date-fns";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import CallOverlay from "@/components/calls/CallOverlay";

import { createNotification } from "@/lib/notifications";
import ChatBubble from "@/components/messages/ChatBubble";
import ReplyPreview from "@/components/messages/ReplyPreview";
import ImagePreview from "@/components/messages/ImagePreview";
import VoiceRecorder from "@/components/messages/VoiceRecorder";
import EmojiPicker from "@/components/EmojiPicker";
import CallSystemMessage from "@/components/messages/CallSystemMessage";
import { compressVideoFile, shouldCompress } from "@/lib/videoCompression";
const Messages = () => {
  const { conversationId } = useParams();
  const { user: authUser } = useAuthReady();
  const userId = authUser?.id;
  const [newMessage, setNewMessage] = useState("");
  const [replyTo, setReplyTo] = useState<DirectMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<DirectMessage | null>(null);
  const [editText, setEditText] = useState("");
  const [pendingImage, setPendingImage] = useState<{ file: File; url: string } | null>(null);
  const [sendingImage, setSendingImage] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [compressedSize, setCompressedSize] = useState<number | undefined>(undefined);
  const [voiceRecorderActive, setVoiceRecorderActive] = useState(false);
  const [sendingText, setSendingText] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedMsgIds, setSelectedMsgIds] = useState<Set<string>>(new Set());
  const sendingTextRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // userId now comes from useAuthReady — no manual session fetch needed

  const { conversations, loading: convsLoading } = useConversations(userId);
  const { messages, loading: msgsLoading, sendMessage, editMessage, deleteForMe, deleteForEveryone } = useMessages(conversationId, userId);
  const { callState, incomingCall, activeCallType, activeConversationId, localMediaStream, remoteMediaStream, startCall, acceptCall, rejectCall, endCall } = useGlobalCalls();
  const { isBlocked, blockUser, unblockUser } = useBlocks(userId);
  const { isOtherTyping, typingUserName, sendTyping } = useTypingIndicator(conversationId, userId);
  const { toggleReaction, getGroupedReactions } = useMessageReactions(conversationId, userId);
  const [displayName, setDisplayName] = useState<string>();

  useEffect(() => {
    if (!userId) return;
    supabase.from("profiles").select("display_name").eq("user_id", userId).single()
      .then(({ data }) => { if (data) setDisplayName(data.display_name || undefined); });
  }, [userId]);

  // ---- Rendering window + scroll management ----
  const PAGE = 40;
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const prevLenRef = useRef(0);
  const initialScrollDoneRef = useRef(false);
  const anchorRef = useRef<number | null>(null);
  const [showJump, setShowJump] = useState(false);

  useEffect(() => {
    setVisibleCount(PAGE);
    prevLenRef.current = 0;
    initialScrollDoneRef.current = false;
  }, [conversationId]);

  const isNearBottom = () =>
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160;

  useEffect(() => {
    const onScroll = () => setShowJump(!isNearBottom());
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Keep the reading position when older messages are revealed
  useLayoutEffect(() => {
    if (anchorRef.current !== null) {
      const diff = document.documentElement.scrollHeight - anchorRef.current;
      window.scrollBy(0, diff);
      anchorRef.current = null;
    }
  }, [visibleCount]);

  const wasNearBottomRef = useRef(true);
  // Capture "near bottom" before new messages render
  if (messages.length !== prevLenRef.current && typeof window !== "undefined") {
    wasNearBottomRef.current = isNearBottom();
  }

  useLayoutEffect(() => {
    if (msgsLoading) return;
    const prev = prevLenRef.current;
    prevLenRef.current = messages.length;
    if (!initialScrollDoneRef.current) {
      initialScrollDoneRef.current = true;
      messagesEndRef.current?.scrollIntoView({ block: "end" });
      return;
    }
    if (messages.length > prev) {
      const last = messages[messages.length - 1];
      if (wasNearBottomRef.current || last?.sender_id === userId) {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      }
    }
  }, [messages, msgsLoading, userId]);

  const loadOlder = () => {
    anchorRef.current = document.documentElement.scrollHeight;
    setVisibleCount((c) => c + PAGE);
  };

  // Build a map of messages by id for reply lookups
  const messagesMap = useMemo(() => {
    const map: Record<string, DirectMessage> = {};
    for (const m of messages) map[m.id] = m;
    return map;
  }, [messages]);

  const currentConv = conversations.find((c) => c.id === conversationId);
  const convAny = currentConv as any;
  const otherUserId = currentConv?.other_user?.user_id || (convAny?.user_one_id === userId ? convAny?.user_two_id : convAny?.user_one_id);
  const isOtherBlocked = otherUserId ? isBlocked(otherUserId) : false;

  const handleSend = async () => {
    if (!newMessage.trim() || !conversationId || !userId || sendingTextRef.current) return;
    sendingTextRef.current = true;
    setSendingText(true);
    const replyId = (replyTo as any)?.id || null;
    const content = newMessage.trim();
    setNewMessage("");
    setReplyTo(null);
    
    try {
      await supabase.from("direct_messages").insert({
        conversation_id: conversationId,
        sender_id: userId,
        content,
        ...(replyId ? { reply_to_message_id: replyId } : {}),
      } as any);
      await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);

      if (otherUserId && userId) {
        createNotification(otherUserId, userId, "message", "sent you a message", conversationId);
      }
    } catch {
      setNewMessage(content);
    } finally {
      sendingTextRef.current = false;
      setSendingText(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const imageTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
    const videoTypes = ["video/mp4", "video/webm", "video/mov", "video/quicktime"];
    if (!imageTypes.includes(file.type) && !videoTypes.includes(file.type)) {
      toast({ title: "Invalid format", description: "Use jpg, png, gif, webp, mp4, or webm", variant: "destructive" });
      return;
    }
    const maxSize = file.type.startsWith("video/") ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({ title: "File too large", description: file.type.startsWith("video/") ? "Max 100MB for videos" : "Max 10MB for images", variant: "destructive" });
      return;
    }
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (shouldCompress(file)) {
      setPendingImage({ file, url: URL.createObjectURL(file) });
      setCompressing(true);
      setCompressionProgress(0);
      setCompressedSize(undefined);
      try {
        const compressed = await compressVideoFile(file, {
          maxDimension: 1280,
          onProgress: setCompressionProgress,
        });
        const newUrl = URL.createObjectURL(compressed);
        setCompressedSize(compressed.size);
        setPendingImage({ file: compressed, url: newUrl });
      } catch {}
      setCompressing(false);
      setCompressionProgress(100);
    } else {
      setPendingImage({ file, url: URL.createObjectURL(file) });
      setCompressedSize(undefined);
    }
  };

  const sendImage = async () => {
    if (!pendingImage || !conversationId || !userId) return;
    setSendingImage(true);
    const isVideo = pendingImage.file.type.startsWith("video/");
    const ext = pendingImage.file.name.split(".").pop();
    const path = `${conversationId}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("dm-media").upload(path, pendingImage.file);
    if (uploadError) {
      toast({ title: "Upload failed", variant: "destructive" });
      setSendingImage(false);
      return;
    }
    const { data: urlData } = supabase.storage.from("dm-media").getPublicUrl(path);
    const replyId = (replyTo as any)?.id || null;
    await supabase.from("direct_messages").insert({
      conversation_id: conversationId,
      sender_id: userId,
      content: isVideo ? "🎬 Video" : "📷 Image",
      attachment_url: urlData.publicUrl,
      attachment_type: isVideo ? "video" : "image",
      ...(replyId ? { reply_to_message_id: replyId } : {}),
    } as any);
    await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
    URL.revokeObjectURL(pendingImage.url);
    setPendingImage(null);
    setReplyTo(null);
    setSendingImage(false);
  };

  const sendVoiceNote = async (blob: Blob) => {
    if (!conversationId || !userId) return;
    const path = `${conversationId}/${Date.now()}.webm`;
    const { error } = await supabase.storage.from("dm-media").upload(path, blob);
    if (error) {
      toast({ title: "Upload failed", variant: "destructive" });
      return;
    }
    const { data: urlData } = supabase.storage.from("dm-media").getPublicUrl(path);
    await supabase.from("direct_messages").insert({
      conversation_id: conversationId,
      sender_id: userId,
      content: "🎤 Voice note",
      attachment_url: urlData.publicUrl,
      attachment_type: "audio",
    } as any);
    await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
  };

  const scrollToMessage = (id: string) => {
    const el = document.getElementById(`msg-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-emerald-400/40");
      setTimeout(() => el.classList.remove("ring-2", "ring-emerald-400/40"), 2000);
    }
  };

  const handleEditMessage = (msg: DirectMessage) => {
    setEditingMsg(msg);
    setEditText(msg.content);
  };

  const handleSaveEdit = async () => {
    if (!editingMsg || !editText.trim()) return;
    await editMessage(editingMsg.id, editText.trim());
    setEditingMsg(null);
    setEditText("");
  };

  const handleDeleteForMe = async (msg: DirectMessage) => {
    await deleteForMe(msg.id);
    toast({ title: "Message hidden from your view" });
  };

  const [unsendTarget, setUnsendTarget] = useState<DirectMessage | null>(null);
  const handleDeleteForEveryone = (msg: DirectMessage) => setUnsendTarget(msg);
  const confirmUnsend = async () => {
    const msg = unsendTarget;
    setUnsendTarget(null);
    if (!msg) return;
    await deleteForEveryone(msg.id);
    toast({ title: "Message unsent" });
  };

  const reportUser = async (targetId: string) => {
    const sessionId = localStorage.getItem("uprising_session_id") || "anon";
    await supabase.from("reported_content").insert({
      content_id: targetId,
      content_type: "profile",
      reporter_session_id: sessionId,
      reason: "Reported by user",
    });
    toast({ title: "User reported" });
  };

  // Selection mode handlers
  const enterSelectionMode = (msgId: string) => {
    setSelectionMode(true);
    setSelectedMsgIds(new Set([msgId]));
  };

  const toggleSelectMsg = (msgId: string) => {
    setSelectedMsgIds((prev) => {
      const next = new Set(prev);
      if (next.has(msgId)) next.delete(msgId);
      else next.add(msgId);
      if (next.size === 0) setSelectionMode(false);
      return next;
    });
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedMsgIds(new Set());
  };

  const copySelectedMessages = async () => {
    const selected = messages
      .filter((m) => selectedMsgIds.has(m.id))
      .map((m) => {
        const senderName = m.sender_id === userId ? "You" : (currentConv?.other_user?.display_name || "User");
        const anyM = m as any;
        if (anyM.deleted_for_everyone) return `${senderName}: [unsent]`;
        return `${senderName}: ${m.content}`;
      });
    try {
      await navigator.clipboard.writeText(selected.join("\n"));
      toast({ title: `${selected.length} message${selected.length > 1 ? "s" : ""} copied` });
    } catch {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
    exitSelectionMode();
  };

  // Conversation list view
  if (!conversationId) {
    return (
      <div className="min-h-screen py-12 pb-24">
        <div className="container mx-auto px-4 max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-2xl font-display font-bold text-foreground mb-6 flex items-center gap-2">
              <Mail className="w-6 h-6 text-emerald-400" />
              Messages
            </h1>

            {convsLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin h-8 w-8 border-4 border-emerald-400 border-t-transparent rounded-full" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Mail className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p>No messages yet</p>
                <p className="text-sm mt-1">Visit someone's profile to start a conversation</p>
              </div>
            ) : (
              <div className="space-y-2">
                {conversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => navigate(`/messages/${conv.id}`)}
                    className="w-full text-left p-4 rounded-2xl backdrop-blur-xl border border-white/10 hover:border-white/20 transition-colors flex items-center gap-3"
                    style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)" }}
                  >
                    <UserAvatar
                      displayName={conv.other_user?.display_name}
                      avatarUrl={conv.other_user?.avatar_url}
                      size="sm"
                      showStatus
                      onlineStatus={conv.other_user?.online_status}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-foreground">
                          {conv.other_user?.display_name || "User"}
                        </span>
                        {conv.last_message && (
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(conv.last_message.created_at), { addSuffix: true })}
                          </span>
                        )}
                      </div>
                      {conv.last_message && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {conv.last_message.content}
                        </p>
                      )}
                    </div>
                    {conv.unread_count > 0 && (
                      <span className="w-5 h-5 bg-emerald-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shrink-0">
                        {conv.unread_count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    );
  }

  // Chat view
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background:
          "radial-gradient(ellipse 80% 50% at 50% 0%, rgba(46,139,87,0.14), transparent 70%), radial-gradient(ellipse 60% 40% at 100% 100%, rgba(212,175,55,0.06), transparent 70%), linear-gradient(180deg, #0B1F15 0%, #0A1A12 100%)",
      }}
    >
      <AlertDialog open={!!unsendTarget} onOpenChange={(o) => { if (!o) setUnsendTarget(null); }}>
        <AlertDialogContent className="bg-[#0F2E1F] border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle>Unsend this message?</AlertDialogTitle>
            <AlertDialogDescription>It will be removed for both of you. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmUnsend} className="bg-red-600 hover:bg-red-700">Unsend</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {callState !== "idle" && callState !== "ringing" && (
        <CallOverlay
          callState={callState}
          callType={activeCallType}
          otherUserName={currentConv?.other_user?.display_name || undefined}
          otherUserAvatar={currentConv?.other_user?.avatar_url}
          localStream={localMediaStream}
          remoteStream={remoteMediaStream}
          onEndCall={endCall}
        />
      )}

      {/* Selection toolbar */}
      {selectionMode && (
        <div
          className="sticky top-16 z-50 border-b border-white/10 backdrop-blur-xl px-4 py-3 flex items-center gap-3"
          style={{ background: "rgba(15, 81, 50, 0.9)" }}
        >
          <Button size="sm" variant="ghost" onClick={exitSelectionMode} className="text-white/60 hover:text-white">
            <X className="w-4 h-4" />
          </Button>
          <span className="text-sm text-white font-medium flex-1">
            {selectedMsgIds.size} message{selectedMsgIds.size !== 1 ? "s" : ""} selected
          </span>
          <Button size="sm" variant="ghost" onClick={copySelectedMessages} className="text-white/80 hover:text-white gap-1.5">
            <Copy className="w-4 h-4" /> Copy
          </Button>
        </div>
      )}

      {/* Header */}
      {!selectionMode && (
        <div
          className="sticky top-16 z-40 border-b border-white/[0.06] px-3 sm:px-4 py-2.5 flex items-center gap-2 sm:gap-3"
          style={{ background: "rgba(10, 30, 20, 0.94)" }}
        >
          <Button size="sm" variant="ghost" onClick={() => navigate("/messages")} className="text-white/60 hover:text-white">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <UserAvatar
            displayName={currentConv?.other_user?.display_name}
            avatarUrl={currentConv?.other_user?.avatar_url}
            size="sm"
            showStatus
            onlineStatus={currentConv?.other_user?.online_status}
            onClick={() => currentConv?.other_user && navigate(`/profile/${currentConv.other_user.user_id}`)}
          />
          <div className="flex-1 min-w-0">
            <span
              className="font-semibold text-sm text-white cursor-pointer hover:underline block"
              onClick={() => currentConv?.other_user && navigate(`/profile/${currentConv.other_user.user_id}`)}
            >
              {currentConv?.other_user?.display_name || "User"}
            </span>
            <span className={`text-[11px] ${isOtherTyping ? "text-amber-300" : currentConv?.other_user?.online_status === "online" ? "text-emerald-400" : "text-white/45"}`}>
              {isOtherTyping
                ? "typing…"
                : currentConv?.other_user?.online_status === "online"
                ? "Online"
                : currentConv?.other_user && (currentConv.other_user as any).last_seen_at
                  ? `Last seen ${formatDistanceToNow(new Date((currentConv.other_user as any).last_seen_at), { addSuffix: true })}`
                  : "Offline"}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={() => otherUserId && conversationId && startCall(otherUserId, conversationId, "voice")} disabled={callState !== "idle" || isOtherBlocked} className="text-white/60 hover:text-white">
              <Phone className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => otherUserId && conversationId && startCall(otherUserId, conversationId, "video")} disabled={callState !== "idle" || isOtherBlocked} className="text-white/60 hover:text-white">
              <Video className="w-4 h-4" />
            </Button>
            {otherUserId && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="ghost" className="text-white/60 hover:text-white" aria-label="Conversation options">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-[180px]">
                  <DropdownMenuItem onClick={() => navigate(`/profile/${otherUserId}`)}>
                    <User className="w-4 h-4 mr-2" /> View profile
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => reportUser(otherUserId)} className="text-yellow-500">
                    <Flag className="w-4 h-4 mr-2" /> Report user
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className={isOtherBlocked ? "text-emerald-500" : "text-red-500"}
                    onClick={async () => {
                      if (isOtherBlocked) {
                        await unblockUser(otherUserId);
                        toast({ title: "User unblocked" });
                      } else {
                        await blockUser(otherUserId);
                        toast({ title: "User blocked", description: "They can no longer message or follow you." });
                      }
                    }}
                  >
                    <Ban className="w-4 h-4 mr-2" /> {isOtherBlocked ? "Unblock user" : "Block user"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      )}

      {isOtherBlocked && (
        <div className="px-4 py-3 bg-red-500/10 border-b border-red-500/20 text-center">
          <p className="text-xs text-red-400">You have blocked this user. Unblock to resume messaging.</p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 px-3 sm:px-4 py-4">
        <div className="max-w-3xl mx-auto">
        {msgsLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-emerald-400 border-t-transparent rounded-full" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center text-center py-20 px-6">
            <div className="relative mb-5">
              <UserAvatar
                displayName={currentConv?.other_user?.display_name}
                avatarUrl={currentConv?.other_user?.avatar_url}
                size="lg"
              />
              <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center border border-amber-300/30" style={{ background: "#0F2E1F" }}>
                <MessageCircleHeart className="w-4 h-4 text-amber-300" />
              </span>
            </div>
            <p className="text-lg font-display font-semibold text-foreground">
              Say hello to {currentConv?.other_user?.display_name || "your friend"}
            </p>
            <p className="text-sm text-muted-foreground mt-1.5 max-w-xs">
              Every friendship in the Uprising starts with one message. Share a thought, a win, or a simple hello.
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-5">
              {["Hey 👋", "How are you doing today?", "Proud of you 💚"].map((t) => (
                <button
                  key={t}
                  onClick={() => setNewMessage(t)}
                  className="px-3.5 py-1.5 rounded-full text-sm text-white/80 border border-white/10 bg-white/[0.05] hover:bg-white/[0.1] transition-colors"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.length > visibleCount && (
              <div className="flex justify-center pb-3">
                <button onClick={loadOlder} className="px-4 py-1.5 rounded-full text-xs text-white/70 border border-white/10 bg-white/[0.05] hover:bg-white/[0.1] transition-colors">
                  Load earlier messages
                </button>
              </div>
            )}
            {(() => {
              const start = Math.max(0, messages.length - visibleCount);
              const slice = messages.slice(start);
              const other = currentConv?.other_user;
              const nodes: React.ReactNode[] = [];
              const sameGroup = (a?: DirectMessage, b?: DirectMessage) =>
                !!a && !!b &&
                (a as any).attachment_type !== "system" && (b as any).attachment_type !== "system" &&
                a.sender_id === b.sender_id &&
                isSameDay(new Date(a.created_at), new Date(b.created_at)) &&
                Math.abs(new Date(b.created_at).getTime() - new Date(a.created_at).getTime()) < 5 * 60 * 1000;
              slice.forEach((msg, i) => {
                const prevMsg = i > 0 ? slice[i - 1] : (start > 0 ? messages[start - 1] : undefined);
                const nextMsg = slice[i + 1];
                const d = new Date(msg.created_at);
                if (!prevMsg || !isSameDay(new Date(prevMsg.created_at), d)) {
                  nodes.push(
                    <div key={`day-${msg.id}`} className="flex items-center gap-3 my-5">
                      <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/10" />
                      <span className="text-[11px] uppercase tracking-[0.14em] text-amber-200/70 font-medium">
                        {isToday(d) ? "Today" : isYesterday(d) ? "Yesterday" : format(d, "EEE, d MMM yyyy")}
                      </span>
                      <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/10" />
                    </div>
                  );
                }
                const msgAny = msg as any;
                if (msgAny.attachment_type === "system") {
                  nodes.push(<CallSystemMessage key={msg.id} content={msg.content} createdAt={msg.created_at} />);
                  return;
                }
                const isMine = msg.sender_id === userId;
                const withPrev = sameGroup(prevMsg, msg);
                const withNext = sameGroup(msg, nextMsg);
                const replyMsg = msgAny.reply_to_message_id ? messagesMap[msgAny.reply_to_message_id] || null : null;
                nodes.push(
                  <div key={msg.id} className={withPrev ? "mt-0.5" : "mt-3"}>
                    <ChatBubble
                      msg={msg}
                      isMine={isMine}
                      replyMessage={replyMsg}
                      groupedWithPrev={withPrev}
                      groupedWithNext={withNext}
                      avatarSpacer={!isMine}
                      avatar={!isMine && !withNext ? (
                        <UserAvatar displayName={other?.display_name} avatarUrl={other?.avatar_url} size="sm" />
                      ) : undefined}
                      onSwipeReply={(m) => { if (!selectionMode) setReplyTo(m); }}
                      onScrollToMessage={scrollToMessage}
                      onEditMessage={handleEditMessage}
                      onDeleteForMe={handleDeleteForMe}
                      onDeleteForEveryone={handleDeleteForEveryone}
                      onReact={toggleReaction}
                      reactions={getGroupedReactions(msg.id)}
                      selectionMode={selectionMode}
                      isSelected={selectedMsgIds.has(msg.id)}
                      onSelect={() => selectionMode ? toggleSelectMsg(msg.id) : undefined}
                      onLongPressSelect={() => enterSelectionMode(msg.id)}
                    />
                  </div>
                );
              });
              return nodes;
            })()}
          </>
        )}
        {isOtherTyping && (
          <div className="flex items-end gap-2 mt-3">
            <div className="w-8 shrink-0">
              <UserAvatar displayName={currentConv?.other_user?.display_name} avatarUrl={currentConv?.other_user?.avatar_url} size="sm" />
            </div>
            <div className="px-4 py-3 rounded-[20px] rounded-bl-[6px] bg-white/[0.08] border border-white/[0.08] flex gap-1" aria-label={`${typingUserName || "User"} is typing`}>
              {[0, 1, 2].map((i) => (
                <span key={i} className="w-1.5 h-1.5 rounded-full bg-white/60 animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} className="h-1" />
        </div>
      </div>

      {showJump && messages.length > 0 && (
        <button
          onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })}
          className="fixed right-4 bottom-28 z-40 w-10 h-10 rounded-full border border-white/15 shadow-lg flex items-center justify-center text-white/80"
          style={{ background: "#0F2E1F" }}
          aria-label="Jump to latest message"
        >
          <ArrowLeft className="w-4 h-4 -rotate-90" />
        </button>
      )}

      {/* Input area */}
      <div className="sticky bottom-0 z-30 border-t border-white/[0.06] px-3 sm:px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]" style={{ background: "rgba(10, 30, 20, 0.96)" }}>
        {isOtherBlocked ? (
          <p className="text-center text-xs text-muted-foreground py-2">Unblock this user to send messages</p>
        ) : (
          <div className="max-w-3xl mx-auto">
            {/* Edit mode */}
            {editingMsg ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <Pencil className="w-3 h-3" />
                  <span>Editing message</span>
                  <button onClick={() => { setEditingMsg(null); setEditText(""); }} className="ml-auto p-1 rounded hover:bg-white/10">
                    <X className="w-3.5 h-3.5 text-white/40" />
                  </button>
                </div>
                <div className="flex gap-2 items-end">
                  <input
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSaveEdit(); } }}
                    autoFocus
                    className="flex-1 rounded-xl bg-white/10 border border-emerald-500/40 px-4 py-2.5 text-base md:text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-emerald-500/40"
                  />
                  <button
                    onClick={handleSaveEdit}
                    disabled={!editText.trim()}
                    className="px-4 py-2.5 rounded-xl text-white font-semibold text-sm disabled:opacity-40 transition-all hover:scale-105"
                    style={{ background: "linear-gradient(135deg, #2E8B57, #0F5132)" }}
                  >
                    Save
                  </button>
                </div>
                <button onClick={() => { setEditingMsg(null); setEditText(""); }} className="self-start text-xs text-white/60 hover:text-white px-1">Cancel</button>
              </div>
            ) : (
              <>
                {/* Reply preview */}
                {replyTo && <ReplyPreview message={replyTo} onCancel={() => setReplyTo(null)} />}

                {/* Image preview */}
                {pendingImage && (
                  <ImagePreview
                    file={pendingImage.file}
                    previewUrl={pendingImage.url}
                    onSend={sendImage}
                    onCancel={() => {
                      URL.revokeObjectURL(pendingImage.url);
                      setPendingImage(null);
                      setCompressedSize(undefined);
                    }}
                    sending={sendingImage}
                    compressing={compressing}
                    compressionProgress={compressionProgress}
                    compressedSize={compressedSize}
                  />
                )}

                <div className="flex gap-2 items-end">
                  <input ref={fileInputRef} type="file" accept=".jpg,.jpeg,.png,.gif,.webp,.mp4,.webm,.mov" className="hidden" onChange={handleFileSelect} />

                  {!voiceRecorderActive && (
                    <>
                      {/* Image upload */}
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        aria-label="Attach photo or video"
                        className="w-10 h-10 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors shrink-0 flex items-center justify-center"
                      >
                        <Paperclip className="w-5 h-5" />
                      </button>
                      <div className="flex-1 flex items-end gap-1 rounded-[22px] bg-white/[0.07] border border-white/10 focus-within:border-emerald-500/40 pl-1 pr-3 min-h-10">
                        <EmojiPicker onSelect={(emoji) => setNewMessage((prev) => prev + emoji)} />
                        <textarea
                          value={newMessage}
                          rows={1}
                          onChange={(e) => {
                            setNewMessage(e.target.value);
                            const el = e.target;
                            el.style.height = "auto";
                            el.style.height = Math.min(el.scrollHeight, 140) + "px";
                            if (e.target.value.trim()) sendTyping(displayName);
                          }}
                          onKeyDown={handleKeyDown}
                          placeholder="Message…"
                          className="flex-1 resize-none bg-transparent py-2 text-base sm:text-[15px] leading-6 text-foreground placeholder:text-muted-foreground/60 focus:outline-none max-h-[140px]"
                        />
                      </div>
                    </>
                  )}

                  {/* Voice recorder - always rendered, expands inline when active */}
                  <VoiceRecorder
                    onSend={sendVoiceNote}
                    onCancel={() => setVoiceRecorderActive(false)}
                    onStateChange={setVoiceRecorderActive}
                  />

                  {!voiceRecorderActive && (
                    <button
                      onClick={handleSend}
                      disabled={!newMessage.trim() || sendingText}
                      aria-label="Send message"
                      className="w-10 h-10 rounded-full text-white flex items-center justify-center shrink-0 disabled:opacity-40 transition-transform active:scale-95 shadow-[0_4px_14px_-4px_rgba(46,139,87,0.7)]"
                      style={{ background: "linear-gradient(135deg, #2E8B57, #155E3A)" }}
                    >
                      {sendingText ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
