export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_chat_conversations: {
        Row: {
          companion_id: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          companion_id: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          companion_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_chat_messages: {
        Row: {
          attachments: Json | null
          content: string
          conversation_id: string
          created_at: string
          edited: boolean
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          content: string
          conversation_id: string
          created_at?: string
          edited?: boolean
          id?: string
          role: string
        }
        Update: {
          attachments?: Json | null
          content?: string
          conversation_id?: string
          created_at?: string
          edited?: boolean
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_memories: {
        Row: {
          category: string
          created_at: string
          id: string
          importance_score: number | null
          memory_text: string
          memory_type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          importance_score?: number | null
          memory_text: string
          memory_type?: string | null
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          importance_score?: number | null
          memory_text?: string
          memory_type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ai_memory_preferences: {
        Row: {
          created_at: string
          id: string
          memory_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          memory_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          memory_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_personas: {
        Row: {
          avatar_url: string | null
          conversation_style: string | null
          created_at: string
          emotional_tone: string | null
          id: string
          interests: string | null
          is_builtin: boolean
          name: string
          personality: string
          role: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          conversation_style?: string | null
          created_at?: string
          emotional_tone?: string | null
          id?: string
          interests?: string | null
          is_builtin?: boolean
          name: string
          personality?: string
          role?: string
          user_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          conversation_style?: string | null
          created_at?: string
          emotional_tone?: string | null
          id?: string
          interests?: string | null
          is_builtin?: boolean
          name?: string
          personality?: string
          role?: string
          user_id?: string | null
        }
        Relationships: []
      }
      banned_users: {
        Row: {
          banned_at: string
          banned_by: string | null
          id: string
          reason: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          banned_at?: string
          banned_by?: string | null
          id?: string
          reason?: string | null
          session_id: string
        }
        Update: {
          banned_at?: string
          banned_by?: string | null
          id?: string
          reason?: string | null
          session_id?: string
        }
        Relationships: []
      }
      bookmarks: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookmarks_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      call_signals: {
        Row: {
          call_type: string
          callee_id: string
          caller_id: string
          conversation_id: string | null
          created_at: string
          id: string
          signal_data: Json | null
          signal_type: string
        }
        ComputedFields: never
        Insert: {
          call_type?: string
          callee_id: string
          caller_id: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          signal_data?: Json | null
          signal_type: string
        }
        Update: {
          call_type?: string
          callee_id?: string
          caller_id?: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          signal_data?: Json | null
          signal_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_signals_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_reactions: {
        Row: {
          comment_id: string
          created_at: string
          emoji: string
          id: string
          reactor_user_id: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          emoji: string
          id?: string
          reactor_user_id?: string | null
          session_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          emoji?: string
          id?: string
          reactor_user_id?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_reactions_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "community_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      community_comments: {
        Row: {
          anonymous_name: string
          author_id: string | null
          content: string
          created_at: string
          id: string
          media_url: string | null
          parent_comment_id: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          anonymous_name: string
          author_id?: string | null
          content: string
          created_at?: string
          id?: string
          media_url?: string | null
          parent_comment_id?: string | null
          post_id: string
        }
        Update: {
          anonymous_name?: string
          author_id?: string | null
          content?: string
          created_at?: string
          id?: string
          media_url?: string | null
          parent_comment_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "community_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_likes: {
        Row: {
          created_at: string
          id: string
          liker_user_id: string | null
          post_id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          liker_user_id?: string | null
          post_id: string
          session_id: string
        }
        Update: {
          created_at?: string
          id?: string
          liker_user_id?: string | null
          post_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_posts: {
        Row: {
          anonymous_name: string
          author_id: string | null
          comments_count: number
          content: string
          created_at: string
          engagement_score: number | null
          id: string
          is_anonymous: boolean
          likes_count: number
          media_urls: string[] | null
          original_post_id: string | null
          reposted_by_name: string | null
          shares_count: number
          views_count: number
        }
        ComputedFields: never
        Insert: {
          anonymous_name: string
          author_id?: string | null
          comments_count?: number
          content: string
          created_at?: string
          engagement_score?: number | null
          id?: string
          is_anonymous?: boolean
          likes_count?: number
          media_urls?: string[] | null
          original_post_id?: string | null
          reposted_by_name?: string | null
          shares_count?: number
          views_count?: number
        }
        Update: {
          anonymous_name?: string
          author_id?: string | null
          comments_count?: number
          content?: string
          created_at?: string
          engagement_score?: number | null
          id?: string
          is_anonymous?: boolean
          likes_count?: number
          media_urls?: string[] | null
          original_post_id?: string | null
          reposted_by_name?: string | null
          shares_count?: number
          views_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "community_posts_original_post_id_fkey"
            columns: ["original_post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          post_id: string
          reactor_user_id: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          post_id: string
          reactor_user_id?: string | null
          session_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          post_id?: string
          reactor_user_id?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_reposts: {
        Row: {
          created_at: string
          id: string
          original_post_id: string
          quote_content: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          original_post_id: string
          quote_content?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          original_post_id?: string
          quote_content?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_reposts_original_post_id_fkey"
            columns: ["original_post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: string
        }
        Relationships: []
      }
      companion_preferences: {
        Row: {
          companion_purposes: string[] | null
          created_at: string
          current_feeling: string | null
          id: string
          interaction_style: string | null
          life_goal: string | null
          onboarding_completed: boolean | null
          preferred_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          companion_purposes?: string[] | null
          created_at?: string
          current_feeling?: string | null
          id?: string
          interaction_style?: string | null
          life_goal?: string | null
          onboarding_completed?: boolean | null
          preferred_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          companion_purposes?: string[] | null
          created_at?: string
          current_feeling?: string | null
          id?: string
          interaction_style?: string | null
          life_goal?: string | null
          onboarding_completed?: boolean | null
          preferred_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          updated_at: string
          user_one_id: string | null
          user_two_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          updated_at?: string
          user_one_id?: string | null
          user_two_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
          user_one_id?: string | null
          user_two_id?: string | null
        }
        Relationships: []
      }
      daily_rise_content: {
        Row: {
          cards: NonNullable<Json>
          content_date: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          cards?: NonNullable<Json>
          content_date: string
          created_at?: string
          id?: string
        }
        Update: {
          cards?: NonNullable<Json>
          content_date?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      direct_messages: {
        Row: {
          attachment_type: string | null
          attachment_url: string | null
          content: string
          conversation_id: string
          created_at: string
          deleted_for_everyone: boolean
          edited_at: string | null
          id: string
          read: boolean
          reply_to_message_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_type?: string | null
          attachment_url?: string | null
          content: string
          conversation_id: string
          created_at?: string
          deleted_for_everyone?: boolean
          edited_at?: string | null
          id?: string
          read?: boolean
          reply_to_message_id?: string | null
          sender_id: string
        }
        Update: {
          attachment_type?: string | null
          attachment_url?: string | null
          content?: string
          conversation_id?: string
          created_at?: string
          deleted_for_everyone?: boolean
          edited_at?: string | null
          id?: string
          read?: boolean
          reply_to_message_id?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "direct_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "direct_messages_reply_to_message_id_fkey"
            columns: ["reply_to_message_id"]
            isOneToOne: false
            referencedRelation: "direct_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_counter_events: {
        Row: {
          actor_key: string
          created_at: string
          kind: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          actor_key: string
          created_at?: string
          kind: string
          post_id: string
        }
        Update: {
          actor_key?: string
          created_at?: string
          kind?: string
          post_id?: string
        }
        Relationships: []
      }
      feed_content_queue: {
        Row: {
          companion_name: string
          content: string
          content_hash: string
          content_type: string
          created_at: string
          engagement: NonNullable<Json>
          id: string
          interactions: NonNullable<Json>
          media_type: string
          media_urls: string[]
          post_id: string | null
          published_at: string | null
          scheduled_at: string
          status: string
          theme: string | null
          updated_at: string
          visual_concept: string | null
        }
        ComputedFields: never
        Insert: {
          companion_name: string
          content: string
          content_hash: string
          content_type?: string
          created_at?: string
          engagement?: NonNullable<Json>
          id?: string
          interactions?: NonNullable<Json>
          media_type?: string
          media_urls?: string[]
          post_id?: string | null
          published_at?: string | null
          scheduled_at: string
          status?: string
          theme?: string | null
          updated_at?: string
          visual_concept?: string | null
        }
        Update: {
          companion_name?: string
          content?: string
          content_hash?: string
          content_type?: string
          created_at?: string
          engagement?: NonNullable<Json>
          id?: string
          interactions?: NonNullable<Json>
          media_type?: string
          media_urls?: string[]
          post_id?: string | null
          published_at?: string | null
          scheduled_at?: string
          status?: string
          theme?: string | null
          updated_at?: string
          visual_concept?: string | null
        }
        Relationships: []
      }
      feed_job_state: {
        Row: {
          created_at: string
          details: NonNullable<Json>
          key: string
          lease_until: string | null
          pause_reason: string | null
          paused_until: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: NonNullable<Json>
          key: string
          lease_until?: string | null
          pause_reason?: string | null
          paused_until?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          key?: string
          lease_until?: string | null
          pause_reason?: string | null
          paused_until?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      feed_media_assets: {
        Row: {
          asset_hash: string
          created_at: string
          id: string
          kind: string
          post_id: string | null
          url: string
          visual_concept: string | null
        }
        ComputedFields: never
        Insert: {
          asset_hash: string
          created_at?: string
          id?: string
          kind?: string
          post_id?: string | null
          url: string
          visual_concept?: string | null
        }
        Update: {
          asset_hash?: string
          created_at?: string
          id?: string
          kind?: string
          post_id?: string | null
          url?: string
          visual_concept?: string | null
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      internal_job_tokens: {
        Row: {
          created_at: string
          name: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          token: string
        }
        Update: {
          created_at?: string
          name?: string
          token?: string
        }
        Relationships: []
      }
      life_events: {
        Row: {
          created_at: string
          event_category: string
          event_date: string | null
          event_text: string
          id: string
          importance_score: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_category?: string
          event_date?: string | null
          event_text: string
          id?: string
          importance_score?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_category?: string
          event_date?: string | null
          event_text?: string
          id?: string
          importance_score?: number | null
          user_id?: string
        }
        Relationships: []
      }
      login_sessions: {
        Row: {
          country: string | null
          device_type: string | null
          id: string
          login_time: string
          session_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          device_type?: string | null
          id?: string
          login_time?: string
          session_id: string
          user_id?: string | null
        }
        Update: {
          country?: string | null
          device_type?: string | null
          id?: string
          login_time?: string
          session_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      message_hidden_for_user: {
        Row: {
          created_at: string
          id: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_hidden_for_user_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "direct_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "direct_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          content: string
          created_at: string
          id: string
          read: boolean
          reference_id: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          content?: string
          created_at?: string
          id?: string
          read?: boolean
          reference_id?: string | null
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          content?: string
          created_at?: string
          id?: string
          read?: boolean
          reference_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      post_drafts: {
        Row: {
          content: string
          created_at: string
          id: string
          is_anonymous: boolean
          media_urls: string[] | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          is_anonymous?: boolean
          media_urls?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_anonymous?: boolean
          media_urls?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profile_views: {
        Row: {
          id: string
          profile_user_id: string
          viewed_at: string
          viewer_id: string | null
          viewer_session_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          profile_user_id: string
          viewed_at?: string
          viewer_id?: string | null
          viewer_session_id?: string | null
        }
        Update: {
          id?: string
          profile_user_id?: string
          viewed_at?: string
          viewer_id?: string | null
          viewer_session_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          country: string | null
          cover_photo: string | null
          created_at: string
          display_name: string | null
          id: string
          last_seen_at: string | null
          online_status: string
          pinned_post_id: string | null
          real_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          country?: string | null
          cover_photo?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          last_seen_at?: string | null
          online_status?: string
          pinned_post_id?: string | null
          real_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          country?: string | null
          cover_photo?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          last_seen_at?: string | null
          online_status?: string
          pinned_post_id?: string | null
          real_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_pinned_post_id_fkey"
            columns: ["pinned_post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          created_at: string
          endpoint: string
          id: string
          keys: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint: string
          id?: string
          keys: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          endpoint?: string
          id?: string
          keys?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      reported_content: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          id: string
          reason: string | null
          reporter_session_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          reason?: string | null
          reporter_session_id: string
          status?: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          reason?: string | null
          reporter_session_id?: string
          status?: string
        }
        Relationships: []
      }
      signups: {
        Row: {
          id: string
          signup_time: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          signup_time?: string
          user_id?: string | null
        }
        Update: {
          id?: string
          signup_time?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      user_onboarding: {
        Row: {
          completed_at: string
          id: string
          onboarding_reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          id?: string
          onboarding_reason?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          onboarding_reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visitors: {
        Row: {
          country: string | null
          device_type: string | null
          id: string
          session_id: string
          visit_time: string
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          device_type?: string | null
          id?: string
          session_id: string
          visit_time?: string
        }
        Update: {
          country?: string | null
          device_type?: string | null
          id?: string
          session_id?: string
          visit_time?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acquire_feed_job_lease: {
        Args: { _key: string; _seconds: number }
        Returns: boolean
      }
      decrement_likes: { Args: { post_id_input: string }; Returns: undefined }
      delete_my_comment_reaction: {
        Args: { _comment_id: string; _emoji: string; _session_id: string }
        Returns: undefined
      }
      delete_my_like: {
        Args: { _post_id: string; _session_id: string }
        Returns: undefined
      }
      delete_my_reaction: {
        Args: { _emoji: string; _post_id: string; _session_id: string }
        Returns: undefined
      }
      find_conversation_between: {
        Args: { user_a: string; user_b: string }
        Returns: string
      }
      get_comment_reactions: {
        Args: { _comment_ids: string[]; _session_id: string }
        Returns: {
          comment_id: string
          created_at: string
          emoji: string
          id: string
          session_id: string
        }[]
      }
      get_my_liked_posts: {
        Args: { _session_id: string }
        Returns: {
          post_id: string
        }[]
      }
      get_my_real_name: { Args: Record<PropertyKey, never>; Returns: string }
      get_post_reactions: {
        Args: { _post_ids: string[]; _session_id: string }
        Returns: {
          created_at: string
          emoji: string
          id: string
          post_id: string
          session_id: string
        }[]
      }
      get_profile_view_counts: {
        Args: { _profile_user_id: string }
        Returns: {
          total_views: number
          weekly_views: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_comments: {
        Args: { post_id_input: string }
        Returns: undefined
      }
      increment_likes: { Args: { post_id_input: string }; Returns: undefined }
      increment_shares: { Args: { post_id_input: string }; Returns: undefined }
      increment_views: { Args: { post_id_input: string }; Returns: undefined }
      recalculate_engagement_score: {
        Args: { post_id_input: string }
        Returns: undefined
      }
      viewer_blocked_by: { Args: { _owner: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
