# Project rules
- Never `await` Supabase calls inside `supabase.auth.onAuthStateChange`; defer with setTimeout — awaiting holds the auth lock and stalls every other request.
- Community feed: pass PostCard handlers through stable proxies (postHandlers in Community.tsx) and avoid `layout`/backdrop-blur on feed cards — they defeat memo and cause iOS scroll jank.
