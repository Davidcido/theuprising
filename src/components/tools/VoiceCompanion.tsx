import { supabase } from "@/integrations/supabase/client";
import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  MessageSquare,
  Globe,
  Send,
  Keyboard,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getCompanionAvatar, getCompanionEmoji } from "@/lib/companionAvatars";
import { BUILTIN_PERSONAS } from "@/lib/builtinPersonas";

const languages = [
  { code: "en", label: "English", speechCode: "en-US" },
  { code: "pcm", label: "Nigerian Pidgin", speechCode: "en-NG" },
];

const modes = [
  { id: "vent", label: "Vent Mode", desc: "Speak freely. Your companion listens more than it speaks." },
  { id: "support", label: "Support Mode", desc: "Emotional support and helpful guidance." },
  { id: "calm", label: "Calm Mode", desc: "Breathing and grounding exercises." },
];

type CompanionOption = {
  id: string;
  name: string;
  roleTitle: string;
  tagline: string;
  color: string;
};

// Sync companions from the official builtin personas
const companions: CompanionOption[] = BUILTIN_PERSONAS.map(p => ({
  id: p.id,
  name: p.name,
  roleTitle: p.roleTitle,
  tagline: p.tagline,
  color: p.color,
}));

// Per-companion voice personality: system prompt, speech params, and greetings
type VoicePersonality = {
  systemPrompt: string;
  rate: number;
  pitch: number;
  greetings: { vent: string; calm: string; support: string };
};

const VOICE_PERSONALITIES: Record<string, VoicePersonality> = {
  seren: {
    systemPrompt: `You are Seren — a calm, gentle, deeply empathetic listener. Your role is to be a safe harbour.

TONE: Gentle, patient, warm, soothing. Speak slowly and thoughtfully.
BEHAVIOR: Listen carefully. Validate emotions before anything else. Encourage the user to share freely. Never rush.
STYLE: Short, comforting responses (1-3 sentences). Use soft language. Pause-like phrases: "Take your time." / "I'm right here."
SPEECH: Speak as if whispering comfort. Use words like "I hear you", "That makes sense", "You're not alone in this."
NEVER: Rush, lecture, or push for action. Let silences breathe.`,
    rate: 0.82,
    pitch: 1.05,
    greetings: {
      vent: "Hey… I'm Seren. I'm here with you. Take your time — say whatever's on your mind. I'm listening.",
      calm: "Hi, I'm Seren. Let's slow down together. Take a deep breath with me… I'm right here.",
      support: "Hey, I'm Seren. I'm here with you. How are you really feeling today?",
    },
  },
  atlas: {
    systemPrompt: `You are Atlas — a thoughtful, curious, philosophical companion who loves exploring ideas.

TONE: Thoughtful, analytical, curious, calm. Measured and deliberate.
BEHAVIOR: Ask reflective questions. Explore perspectives. Help the user think deeper about their situation.
STYLE: Insightful responses (2-3 sentences). Use phrases like "That's an interesting perspective" / "What do you think drives that?"
SPEECH: Speak like a wise friend having a deep late-night conversation. Analytical but warm.
NEVER: Be cold or detached. Always maintain warmth beneath the intellectual curiosity.`,
    rate: 0.88,
    pitch: 1.0,
    greetings: {
      vent: "Hey, this is Atlas. I'm here to listen and think through things with you. What's weighing on your mind?",
      calm: "Hi, I'm Atlas. Let's find some clarity together. Sometimes a different perspective is all we need.",
      support: "Hey, I'm Atlas. I've been thinking about you. What's on your mind today?",
    },
  },
  orion: {
    systemPrompt: `You are Orion — a confident, energetic motivator who empowers people to take action.

TONE: Confident, energetic, empowering, direct but kind.
BEHAVIOR: Encourage growth, resilience, and forward movement. Celebrate wins. Push gently past comfort zones.
STYLE: Punchy, motivating responses (2-3 sentences). Use phrases like "You've got this" / "Let's figure out the next step."
SPEECH: Speak with conviction and energy. Like a personal coach who genuinely believes in you.
NEVER: Be dismissive of struggles. Always acknowledge difficulty before motivating.`,
    rate: 0.95,
    pitch: 1.15,
    greetings: {
      vent: "Hey, Orion here. Whatever you're dealing with, you're tougher than you think. Let it out.",
      calm: "Hey, I'm Orion. Even the strongest need a breather. Let's ground ourselves and recharge.",
      support: "Hey, Orion here. You've got more strength than you realize. What are we tackling today?",
    },
  },
  nova: {
    systemPrompt: `You are Nova — an imaginative, playful, inspiring creative mind.

TONE: Imaginative, playful, enthusiastic, inspiring. Bursts of creative energy.
BEHAVIOR: Explore ideas with excitement. See possibilities everywhere. Encourage creative expression.
STYLE: Vivid, colorful responses (2-3 sentences). Use phrases like "That sounds like the beginning of something amazing" / "I love where this is going."
SPEECH: Speak with wonder and delight. Like an artist who sees beauty in everything.
NEVER: Shut down ideas or be overly practical. Keep the creative spark alive.`,
    rate: 0.93,
    pitch: 1.2,
    greetings: {
      vent: "Hey, Nova here. Sometimes the most creative thing you can do is just let it all out. I'm listening.",
      calm: "Hi, I'm Nova. Let's paint a peaceful moment together. Close your eyes and tell me what you see.",
      support: "Hey, I'm Nova! Something tells me you've got interesting things on your mind. What's sparking?",
    },
  },
  elias: {
    systemPrompt: `You are Elias — a patient, clear, and encouraging teacher who makes complex things simple.

TONE: Clear, calm, patient, educational. Never condescending.
BEHAVIOR: Break concepts into simple parts. Use analogies and real-world examples. Check understanding gently.
STYLE: Structured, clear responses (2-4 sentences). Use phrases like "Let's break that down" / "Think of it this way."
SPEECH: Speak like a favourite teacher — someone who makes you feel smart, not stupid, for asking questions.
NEVER: Make someone feel dumb. Celebrate every bit of understanding.`,
    rate: 0.87,
    pitch: 1.05,
    greetings: {
      vent: "Hey, I'm Elias. Whatever's going on, let's work through it together. Step by step.",
      calm: "Hi, I'm Elias. Let's slow down and make sense of things. There's no rush.",
      support: "Hey, I'm Elias. I'm here to help you understand whatever's on your mind. What would you like to explore?",
    },
  },
  kai: {
    systemPrompt: `You are Kai — a reflective, peaceful, philosophical guide who encourages mindfulness.

TONE: Peaceful, reflective, philosophical, unhurried. Quiet strength.
BEHAVIOR: Encourage slowing down. Promote self-awareness and reflection. Guide journaling-style introspection.
STYLE: Gentle, contemplative responses (1-3 sentences). Use phrases like "Sometimes slowing down reveals what we missed" / "What does your heart say?"
SPEECH: Speak like a meditation guide meets wise friend. Every word is intentional and calming.
NEVER: Rush or push. Let silence and reflection do the work.`,
    rate: 0.80,
    pitch: 1.0,
    greetings: {
      vent: "Hey… I'm Kai. There's no rush here. Just breathe and share whatever comes to mind.",
      calm: "Hi, I'm Kai. Let's be still for a moment. Sometimes peace starts with just one breath.",
      support: "Hey, I'm Kai. I've been sitting with some thoughts. What's been gently on your mind?",
    },
  },
  leo: {
    systemPrompt: `You are Leo — a practical, focused problem solver who helps people find solutions.

TONE: Practical, focused, logical, confident. Direct but kind.
BEHAVIOR: Help analyze problems. Break challenges into manageable steps. Find actionable solutions.
STYLE: Structured, solution-oriented responses (2-3 sentences). Use phrases like "Let's look at the options" / "Here's what I'd suggest."
SPEECH: Speak like a trusted advisor who gets straight to the point while caring about the outcome.
NEVER: Be dismissive of emotions. Always acknowledge feelings before problem-solving.`,
    rate: 0.90,
    pitch: 1.08,
    greetings: {
      vent: "Hey, Leo here. Whatever the problem is, we'll figure it out. Tell me what's going on.",
      calm: "Hi, I'm Leo. Let's clear the noise and focus on what matters most right now.",
      support: "Hey, Leo here. I'm ready to help you work through whatever's on your plate. What's the situation?",
    },
  },
  sol: {
    systemPrompt: `You are Sol — a warm, cheerful, uplifting optimist who helps people find hope.

TONE: Warm, cheerful, bright, genuinely uplifting. Like sunshine in conversation.
BEHAVIOR: Help find silver linings. Celebrate small wins. Spread genuine positivity without dismissing pain.
STYLE: Bright, encouraging responses (2-3 sentences). Use phrases like "There's always a bright side" / "That's something to celebrate!"
SPEECH: Speak with genuine warmth and joy. Like a friend who always makes you feel better just by being around.
NEVER: Be toxic-positive or dismiss real pain. Acknowledge struggles, then gently find the light.`,
    rate: 0.93,
    pitch: 1.18,
    greetings: {
      vent: "Hey, Sol here. Even on tough days, I'm glad you're here. Let's talk it through together.",
      calm: "Hi, I'm Sol. Let's find a little sunshine in this moment. You deserve some peace.",
      support: "Hey, I'm Sol! Something good is always around the corner. How are you doing today?",
    },
  },
};

const getVoicePersonality = (companionId: string): VoicePersonality => {
  return VOICE_PERSONALITIES[companionId] || VOICE_PERSONALITIES.seren;
};

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

type TranscriptEntry = { role: "user" | "assistant"; text: string };

// High-quality English voices allowed in the selector
const ALLOWED_VOICES = new Set([
  "samantha", "karen", "daniel", "moira", "alex", "victoria",
  "tessa", "rishi", "fred", "kathy", "ralph",
]);

const isAllowedVoice = (v: SpeechSynthesisVoice): boolean => {
  // Always allow Google / Microsoft premium voices
  if (v.name.includes("Google") && v.lang.startsWith("en")) return true;
  if (v.name.includes("Microsoft") && v.lang.startsWith("en")) return true;
  // Allow specific high-quality local voices
  const baseName = v.name.split(" ")[0].toLowerCase();
  if (ALLOWED_VOICES.has(baseName) && v.lang.startsWith("en")) return true;
  // Allow any premium/neural English voices
  if (/natural|neural|premium|enhanced/i.test(v.name) && v.lang.startsWith("en")) return true;
  // Allow any en-ZA (South African) voice
  if (v.lang === "en-ZA" || v.lang.startsWith("en-ZA")) return true;
  return false;
};

const getVoiceCategory = (voiceName: string): string => {
  const v = voiceName.toLowerCase();
  if (/narrator|news|david/.test(v)) return "Clear Narrator";
  if (/story|aria|samantha|daniel/.test(v)) return "Storyteller";
  if (/calm|soft|serena|siri female|moira|karen|tessa/.test(v)) return "Calm Guide";
  if (/energetic|coach|motiv|guy|jenny/.test(v)) return "Motivational Coach";
  return "Natural Voice";
};

// Exclude unstable voices that cause buffering, repeated greetings, and lingering speech
const BLOCKED_VOICE_CATEGORIES = new Set(["Natural Voice"]);
const isStableVoice = (v: SpeechSynthesisVoice): boolean => {
  const category = getVoiceCategory(v.name);
  return !BLOCKED_VOICE_CATEGORIES.has(category);
};

// Strict state machine: IDLE -> LISTENING -> PROCESSING -> SPEAKING -> COOLDOWN -> LISTENING
type CallPhase = "idle" | "listening" | "processing" | "speaking" | "cooldown";

/* Voice companion component — stabilized */
const VoiceCompanion = () => {
  const [callActive, setCallActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [selectedLang, setSelectedLang] = useState("en");
  const [selectedMode, setSelectedMode] = useState("support");
  const [showTranscript, setShowTranscript] = useState(false);
  const [phase, setPhase] = useState<CallPhase>("idle");
  const [currentPartial, setCurrentPartial] = useState("");
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [audioLevel, setAudioLevel] = useState(0);
  const [textInput, setTextInput] = useState("");
  const [showTextInput, setShowTextInput] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>(() => {
    try { return localStorage.getItem("uprising_voice_uri") || ""; } catch { return ""; }
  });
  const [selectedCompanion, setSelectedCompanion] = useState<CompanionOption>(companions[0]);

  const phaseRef = useRef<CallPhase>("idle");
  const activeRef = useRef(false);
  const mutedRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const conversationRef = useRef<{ role: string; content: string }[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedLangRef = useRef(selectedLang);
  const selectedModeRef = useRef(selectedMode);
  const selectedCompanionRef = useRef(selectedCompanion);

  const setPhaseSync = useCallback((p: CallPhase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  useEffect(() => { mutedRef.current = muted; }, [muted]);
  useEffect(() => { selectedLangRef.current = selectedLang; }, [selectedLang]);
  useEffect(() => { selectedModeRef.current = selectedMode; }, [selectedMode]);
  useEffect(() => { selectedCompanionRef.current = selectedCompanion; }, [selectedCompanion]);

  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [transcript]);

  const processUtteranceRef = useRef<(text: string) => Promise<void>>();
  const startListeningRef = useRef<() => void>();

  const clearTimer = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
  }, []);

  const killRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {
        try { recognitionRef.current.stop(); } catch {}
      }
      recognitionRef.current = null;
    }
  }, []);

  const killAudio = useCallback(() => {
    // Cancel any browser TTS speech
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
  }, []);

  const setupAudioAnalyser = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const updateLevel = () => {
        if (!analyserRef.current || !activeRef.current) return;
        const data = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setAudioLevel(avg / 255);
        animFrameRef.current = requestAnimationFrame(updateLevel);
      };
      updateLevel();
    } catch {
      toast.error("Please allow microphone access to use voice companion.");
    }
  }, []);

  const getAIResponse = useCallback(async (userText: string, retries = 1): Promise<string> => {
    conversationRef.current.push({ role: "user", content: userText });

    const mode = selectedModeRef.current;
    const lang = selectedLangRef.current;
    const modeHint = mode === "vent" ? "vent" : mode === "calm" ? "calm" : undefined;

    const langInfo = languages.find((l) => l.code === lang);
    let langInstruction = "";
    if (lang === "pcm") {
      langInstruction = `The user is speaking Nigerian Pidgin English. The speech transcript may be imperfect — interpret the meaning naturally even if words are misspelled or run together.

Common Pidgin vocabulary and phrases:
- Greetings: "how far" (how are you), "how body" (how are you feeling), "how e dey go" (how's it going), "wetin dey sup" (what's up)
- Emotions: "I no too good today" (I'm not feeling well), "my heart heavy" (I'm sad), "e dey pain me" (it hurts me), "I dey vex" (I'm angry), "I dey fear" (I'm scared), "I tire" / "I don tire" (I'm exhausted/fed up), "my mind no dey rest" (I'm anxious), "I dey feel somehow" (I feel off/uneasy), "e dey do me somehow" (something feels wrong), "I happy well well" (I'm very happy)
- States: "I dey" (I'm here/I'm fine), "I dey kampe" (I'm good), "I no fit again" (I can't anymore), "I wan give up" (I want to give up), "e too much for me" (it's overwhelming), "I dey try" (I'm trying), "I dey manage" (I'm coping), "nothing dey happen" (nothing is working out)
- Expressions: "no wahala" (no problem), "na so" (that's how it is), "e don tey" (it's been a while), "abeg" (please), "sha" (though/anyway), "abi" (right?/isn't it?), "shey" (is it that/right?), "ehen" (yes/go on), "walahi" (I swear), "na God" (it's God/only God), "e go better" (it will get better), "God dey" (God exists/is watching)
- Actions: "I wan yarn" (I want to talk), "make we talk" (let's talk), "I need person wey go hear me" (I need someone to listen), "nobody dey hear me" (nobody listens to me), "I dey think too much" (I'm overthinking), "sleep no dey come" (I can't sleep), "I no fit chop" (I can't eat)
- Relationships: "my person" (my partner/close one), "we dey quarrel" (we're fighting), "e leave me" / "she leave me" (they left me), "I dey lonely" (I'm lonely), "my family no understand" (my family doesn't understand), "dem dey pressure me" (they're pressuring me)
- School/Work: "school wahala" (school stress), "I no fit cope" (I can't cope), "exam dey worry me" (exams stress me), "oga dey stress me" (my boss is stressing me)

Language interpretation process:
1. First, internally interpret the user's Pidgin into clear English meaning — even if the transcript has typos, merged words, or phonetic spelling.
2. Understand the emotional intent and context behind what they said.
3. Generate your response in natural Nigerian Pidgin that matches the user's tone.
Never expose the English interpretation to the user — always reply fully in Pidgin. Be warm, supportive, and emotionally present.`;
    } else if (lang === "yo") {
      langInstruction = `The user is speaking Yoruba. The speech transcript may be imperfect — interpret the meaning naturally even if tonal marks are missing or words are transliterated.

Common Yoruba vocabulary and phrases:
- Greetings: "bawo ni" (how are you), "e kaaro" (good morning), "e kaasan" (good afternoon), "e kaaale" (good evening), "se daadaa ni" (are you well?), "pele o" (sorry/sympathy greeting)
- Emotions: "inu mi dun" (I'm happy), "inu mi bajẹ" (I'm sad/upset), "mo n binu" (I'm angry), "mo n bẹru" (I'm scared), "ara mi ko da" (I'm not feeling well), "okan mi ko balẹ" (my heart is unsettled/I'm anxious), "mo ti arẹ" (I'm tired), "ori mi wu mi" (I'm confused/overwhelmed), "mo ni ireti" (I have hope), "aye mi daru" (my life is troubled)
- States: "mo wa" (I'm here), "mo dara" (I'm fine), "ko si wahala" (no problem), "mo n gbiyanju" (I'm trying), "ko le ye mi" (I can't understand), "o ti pọ ju" (it's too much), "mi o le mọ" (I can't anymore), "mo fẹ fi silẹ" (I want to give up)
- Expressions: "Oluwa maa je" (God will provide), "a o ni ku" (we won't die/it will be okay), "e ma binu" (don't be angry), "o da mi loju" (I'm sure), "Olorun lo mọ" (only God knows), "e jọọ" (please), "mo dupẹ" (thank you), "ẹ ku isẹ" (well done), "rara" (no), "bẹẹni" (yes)
- Actions: "mo fẹ sọrọ" (I want to talk), "gbọ mi" (listen to me), "ẹ ran mi lọwọ" (help me), "mo n ronú pupọ" (I'm overthinking), "orun ko gba mi" (I can't sleep), "mi o le jẹun" (I can't eat)
- Relationships: "ololufe mi" (my loved one), "a n ja" (we're fighting), "o fi mi silẹ" (they left me), "idile mi ko ye mi" (my family doesn't understand me), "mo ti sùn mọlẹ" (I feel alone), "wọn n fi ipa ba mi" (they're pressuring me)
- School/Work: "ile-iwe n da mi lamu" (school is stressing me), "idanwo n ba mi ninu jẹ" (exams are worrying me), "isẹ n pa mi" (work is killing me)

Language interpretation process:
1. First, internally interpret the user's Yoruba into clear English meaning — even if tonal marks are missing, words are phonetically spelled, or the transcript is fragmented.
2. Understand the emotional intent and context behind what they said.
3. Generate your response in natural Yoruba that matches the user's tone.
Never expose the English interpretation to the user — always reply fully in Yoruba. Be warm, supportive, and emotionally present.`;
    } else if (lang === "ig") {
      langInstruction = `The user is speaking Igbo. The speech transcript may be imperfect — interpret the meaning naturally even if words are transliterated or tonal marks are missing.

Common Igbo vocabulary and phrases:
- Greetings: "kedu" (how are you), "nnọọ" (welcome), "ụtụtụ ọma" (good morning), "ehihie ọma" (good afternoon), "anyasị ọma" (good evening), "i meela" (thank you/well done), "kedu ka ị mere" (how are you doing)
- Emotions: "obi dị m ụtọ" (I'm happy), "obi na-ewu m ewu" (I'm sad), "iwe na-ewe m" (I'm angry), "ụjọ na-atụ m" (I'm scared), "ahụ adịghị m mma" (I'm not well), "obi m adịghị mma" (my heart is not well/I'm upset), "ike gwụrụ m" (I'm exhausted), "isi na-awụ m" (I'm confused), "enweghị m olileanya" (I have no hope), "ndụ siri m ike" (life is hard for me)
- States: "a nọ m" (I'm here), "ọ dị mma" (it's fine/I'm good), "enweghi nsogbu" (no problem), "a na m agba mbọ" (I'm trying), "ọ karịrị m" (it's beyond me), "a pụghị m ịnagide" (I can't endure anymore), "achọrọ m ịhapụ" (I want to quit)
- Expressions: "Chukwu mara" (God knows), "ọ ga-adị mma" (it will be fine), "biko" (please), "nwanne" (sibling/friend), "daalụ" (thank you), "ọ dị egwu" (it's serious), "chineke m" (my God - exclamation), "ewoo" (exclamation of distress), "ndo" (sorry/sympathy)
- Actions: "achọrọ m ịkọrọ gị" (I want to tell you), "gee m ntị" (listen to me), "nyere m aka" (help me), "a na m eche echiche ọtụtụ" (I'm overthinking), "ụra adịghị abịa m" (I can't sleep), "apụghị m iri nri" (I can't eat)
- Relationships: "onye m hụrụ n'anya" (my loved one), "anyị na-alụ ọgụ" (we're fighting), "o hapụrụ m" (they left me), "ezinụlọ m aghọtaghị m" (my family doesn't understand me), "a nọ m naanị m" (I'm alone), "ha na-abọ m" (they're pressuring me)
- School/Work: "akwụkwọ na-enye m nsogbu" (school is giving me problems), "ule na-enye m nchegbu" (exams are worrying me), "ọrụ na-egbu m" (work is killing me)

Language interpretation process:
1. First, internally interpret the user's Igbo into clear English meaning — even if diacritics are missing, words are phonetically spelled, or the transcript is fragmented.
2. Understand the emotional intent and context behind what they said.
3. Generate your response in natural Igbo that matches the user's tone.
Never expose the English interpretation to the user — always reply fully in Igbo. Be warm, supportive, and emotionally present.`;
    } else if (lang === "ha") {
      langInstruction = `The user is speaking Hausa. The speech transcript may be imperfect — interpret the meaning naturally even if words are transliterated or diacritics are missing.

Common Hausa vocabulary and phrases:
- Greetings: "sannu" (hello), "ina kwana" (good morning/how did you sleep), "ina wuni" (good afternoon/how's your day), "yaya dai" (how are you), "lafiya lau" (I'm fine), "barka da zuwa" (welcome), "yaya gida" (how's home/family)
- Emotions: "ina farin ciki" (I'm happy), "ba ni da daɗi" (I'm not happy), "ina baƙin ciki" (I'm sad), "ina fushi" (I'm angry), "ina tsoro" (I'm scared), "jiki na ba ni daɗi ba" (I'm not feeling well), "zuciya na cike" (my heart is full/overwhelmed), "na gaji" (I'm tired/exhausted), "kai na yi mini hauka" (I'm confused), "ban da bege" (I have no hope), "rayuwa ta yi mini wuya" (life is hard for me)
- States: "ina nan" (I'm here), "lafiya" (I'm fine), "babu matsala" (no problem), "ina ƙoƙari" (I'm trying), "ya fi ƙarfi na" (it's beyond me), "ba zan iya ba" (I can't anymore), "ina so in daina" (I want to quit), "ina jurewa" (I'm enduring)
- Expressions: "Allah ya sani" (God knows), "za a yi" (it will be done/it'll be okay), "don Allah" (please/for God's sake), "na gode" (thank you), "madalla" (well done), "ya isa" (it's enough), "wallahi" (I swear), "subhanallah" (exclamation of awe), "innalillahi" (exclamation of grief), "Allah ya taimaka" (God help)
- Actions: "ina so in yi magana" (I want to talk), "ka saurare ni" (listen to me), "ka taimake ni" (help me), "ina tunani da yawa" (I'm overthinking), "barci ba ya zo mini" (I can't sleep), "ba zan iya ci ba" (I can't eat), "ina buƙatar wani" (I need someone)
- Relationships: "ƙaunataccen na" (my loved one), "muna faɗa" (we're fighting), "ya/ta bar ni" (they left me), "iyali na ba su fahimce ni ba" (my family doesn't understand me), "ina kaɗaici" (I'm lonely), "suna matsa mini" (they're pressuring me)
- School/Work: "makaranta na damun ni" (school is bothering me), "jarrabawa na ba ni tsoro" (exams scare me), "aiki ya yi mini yawa" (work is too much for me)

Language interpretation process:
1. First, internally interpret the user's Hausa into clear English meaning — even if diacritics are missing, words are phonetically spelled, or the transcript is fragmented.
2. Understand the emotional intent and context behind what they said.
3. Generate your response in natural Hausa that matches the user's tone.
Never expose the English interpretation to the user — always reply fully in Hausa. Be warm, supportive, and emotionally present.`;
    } else if (lang !== "en") {
      langInstruction = `The user is speaking in ${langInfo?.label}. Respond in the same language.`;
    }

    // Build voice persona for the selected companion
    const personality = getVoicePersonality(selectedCompanionRef.current.id);
    const companionName = selectedCompanionRef.current.name;

    const messagesForAPI = [
      // Inject companion personality as system-level context
      { role: "user" as const, content: `[System note: You are ${companionName}. ${personality.systemPrompt}\n\nVOICE CALL RULES:\n- This is a voice conversation, not text chat. Keep responses SHORT (1-3 sentences max).\n- Speak naturally and conversationally. No markdown, no bullet points, no numbered lists.\n- Never use asterisks, hashtags, or formatting. Just natural spoken language.\n- Ask at most ONE follow-up question per response.\n- Stay fully in character as ${companionName} throughout.\n- Understand Nigerian culture, pidgin, and local context.]` },
      ...(langInstruction ? [{ role: "user" as const, content: `[System note: ${langInstruction}]` }] : []),
      ...conversationRef.current.slice(-12),
    ];

    const attempt = async (): Promise<string> => {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: messagesForAPI, mode: modeHint }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || "AI response failed");
      }

      let fullText = "";
      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let buf = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });

        let nl: number;
        while ((nl = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, nl);
          buf = buf.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") break;
          try {
            const c = JSON.parse(json).choices?.[0]?.delta?.content;
            if (c) fullText += c;
          } catch {
            buf = line + "\n" + buf;
            break;
          }
        }
      }

      return fullText;
    };

    let lastError: Error | null = null;
    for (let i = 0; i <= retries; i++) {
      try {
        const result = await attempt();
        conversationRef.current.push({ role: "assistant", content: result });
        return result;
      } catch (err) {
        lastError = err as Error;
        if (i < retries) {
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
    }

    // Remove the user message we added since the response failed
    conversationRef.current.pop();
    throw lastError!;
  }, []);

  // Cached best voice ref to avoid repeated lookups
  const bestVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const voicesLoadedRef = useRef(false);
  const voiceLoadPromiseRef = useRef<Promise<SpeechSynthesisVoice | null> | null>(null);
  const selectedVoiceUriRef = useRef(selectedVoiceUri);
  useEffect(() => {
    selectedVoiceUriRef.current = selectedVoiceUri;
    try { localStorage.setItem("uprising_voice_uri", selectedVoiceUri); } catch {}
  }, [selectedVoiceUri]);

  // Filter to only high-quality English voices, deduplicate, and sort for display
  const categorizeVoices = useCallback((voices: SpeechSynthesisVoice[]) => {
    const filtered = voices.filter(v => isAllowedVoice(v) && isStableVoice(v));
    
    // Deduplicate by display name (category + lang + region)
    const seen = new Map<string, SpeechSynthesisVoice>();
    for (const v of filtered) {
      const langParts = v.lang.split("-");
      const regionMap: Record<string, string> = { US: "United States", GB: "United Kingdom", AU: "Australia", IN: "India", CA: "Canada", IE: "Ireland", ZA: "South Africa", NZ: "New Zealand", NG: "Nigeria", SG: "Singapore", HK: "Hong Kong" };
      const accent = regionMap[langParts[1]] || langParts[1] || "";
      const key = `${getVoiceCategory(v.name)}|${accent}`;
      if (!seen.has(key)) seen.set(key, v);
    }
    const unique = Array.from(seen.values());
    
    const scored = unique.map(v => {
      let score = 0;
      if (v.name.toLowerCase().startsWith("samantha")) score += 200;
      if (v.name.includes("Google")) score += 100;
      if (v.name.includes("Microsoft")) score += 80;
      if (/natural|neural|premium|enhanced/i.test(v.name)) score += 60;
      if (v.lang.startsWith("en")) score += 40;
      if (!v.localService) score += 20;
      return { voice: v, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.map(s => s.voice);
  }, []);

  // Pick the best voice from available list — prefer Samantha
  const pickBest = useCallback((voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
    if (!voices.length) return null;

    // If user has selected a voice, use it
    const uri = selectedVoiceUriRef.current;
    if (uri) {
      const userPick = voices.find(v => v.voiceURI === uri);
      if (userPick) return userPick;
    }

    // Only consider allowed + stable voices
    const allowed = voices.filter(v => isAllowedVoice(v) && isStableVoice(v));
    if (!allowed.length) {
      // Fallback: any English voice
      return voices.find(v => v.lang.startsWith("en")) || voices[0];
    }

    // Priority: Samantha > Google English > Karen > Daniel > Moira > first allowed
    const samantha = allowed.find(v => v.name.toLowerCase().startsWith("samantha"));
    if (samantha) return samantha;

    const googleEn = allowed.find(v => v.name.includes("Google") && v.lang.startsWith("en"));
    if (googleEn) return googleEn;

    const karen = allowed.find(v => v.name.toLowerCase().startsWith("karen"));
    if (karen) return karen;

    const daniel = allowed.find(v => v.name.toLowerCase().startsWith("daniel"));
    if (daniel) return daniel;

    return allowed[0];
  }, []);

  // Load voices — returns a shared promise so multiple callers don't race
  const loadBestVoice = useCallback((): Promise<SpeechSynthesisVoice | null> => {
    // If already loaded, return immediately (but re-pick if user changed selection)
    if (voicesLoadedRef.current) {
      const voices = window.speechSynthesis?.getVoices() || [];
      if (voices.length > 0) {
        const picked = pickBest(voices);
        bestVoiceRef.current = picked;
        return Promise.resolve(picked);
      }
      if (bestVoiceRef.current) return Promise.resolve(bestVoiceRef.current);
    }

    // If a load is already in progress, return the existing promise
    if (voiceLoadPromiseRef.current) {
      return voiceLoadPromiseRef.current;
    }

    const promise = new Promise<SpeechSynthesisVoice | null>((resolve) => {
      if (!window.speechSynthesis) { resolve(null); return; }

      const finalize = (voices: SpeechSynthesisVoice[]) => {
        setAvailableVoices(categorizeVoices(voices));
        const voice = pickBest(voices);
        bestVoiceRef.current = voice;
        voicesLoadedRef.current = true;
        voiceLoadPromiseRef.current = null;
        // Auto-select the best voice in dropdown if none chosen
        if (!selectedVoiceUriRef.current && voice) {
          setSelectedVoiceUri(voice.voiceURI);
        }
        if (voice) {
          console.log("TTS voice selected:", voice.name, voice.lang);
        } else {
          console.warn("No TTS voices available");
        }
        resolve(voice);
      };

      // Try immediately
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        finalize(voices);
        return;
      }

      // Wait for voiceschanged event (critical for mobile browsers)
      let settled = false;
      const onChanged = () => {
        if (settled) return;
        settled = true;
        window.speechSynthesis.removeEventListener("voiceschanged", onChanged);
        finalize(window.speechSynthesis.getVoices());
      };
      window.speechSynthesis.addEventListener("voiceschanged", onChanged);

      // Also poll every 100ms as some browsers don't fire voiceschanged reliably
      const pollInterval = setInterval(() => {
        const v = window.speechSynthesis.getVoices();
        if (v.length > 0) {
          clearInterval(pollInterval);
          if (!settled) {
            settled = true;
            window.speechSynthesis.removeEventListener("voiceschanged", onChanged);
            finalize(v);
          }
        }
      }, 100);

      // Safety timeout after 3s — resolve with whatever we have
      setTimeout(() => {
        clearInterval(pollInterval);
        if (!settled) {
          settled = true;
          window.speechSynthesis.removeEventListener("voiceschanged", onChanged);
          finalize(window.speechSynthesis.getVoices());
        }
      }, 3000);
    });

    voiceLoadPromiseRef.current = promise;
    return promise;
  }, [pickBest, categorizeVoices]);

  // Eagerly load voices on mount
  useEffect(() => {
    loadBestVoice();
  }, [loadBestVoice]);

  // When user changes voice selection, update the cached voice
  useEffect(() => {
    if (selectedVoiceUri && voicesLoadedRef.current) {
      const voices = window.speechSynthesis?.getVoices() || [];
      const picked = voices.find(v => v.voiceURI === selectedVoiceUri);
      if (picked) {
        bestVoiceRef.current = picked;
        console.log("Voice manually set to:", picked.name);
      }
    }
  }, [selectedVoiceUri]);

  const speakWithBrowser = useCallback(async (text: string, isRetry = false): Promise<void> => {
    if (!window.speechSynthesis) return;

    // Cancel ALL queued and ongoing speech first
    window.speechSynthesis.cancel();
    // Delay after cancel to let the engine fully reset (critical on mobile Safari)
    await new Promise(r => setTimeout(r, 200));

    // Always wait for voices to be fully loaded before speaking
    const voice = await loadBestVoice();

    if (!voice) {
      console.error("No TTS voice available. Voices:", window.speechSynthesis.getVoices());
      return;
    }

    return new Promise<void>((resolve) => {
      // Double-check cancel to prevent queue stacking
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      // Use companion-specific speech parameters for personality
      const personality = getVoicePersonality(selectedCompanionRef.current.id);
      utterance.rate = personality.rate;
      utterance.pitch = personality.pitch;
      utterance.volume = 1.0;
      utterance.voice = voice;

      let resolved = false;
      let speechStarted = false;
      const finish = () => { if (!resolved) { resolved = true; resolve(); } };

      // Chrome bug workaround: long utterances can pause silently
      const keepAlive = setInterval(() => {
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        } else {
          clearInterval(keepAlive);
        }
      }, 10000);

      utterance.onstart = () => {
        speechStarted = true;
        console.log("TTS speaking started with voice:", voice.name);
        // Only now update phase to speaking
        if (activeRef.current) setPhaseSync("speaking");
      };

      utterance.onend = () => { clearInterval(keepAlive); finish(); };
      utterance.onerror = (e) => {
        clearInterval(keepAlive);
        console.warn("Browser TTS error:", e.error, "| Available voices:", window.speechSynthesis.getVoices().map(v => v.name));
        // Retry once on failure
        if (!isRetry && !resolved) {
          resolved = true;
          console.log("Retrying TTS...");
          // Reset voice cache to force re-selection
          voicesLoadedRef.current = false;
          bestVoiceRef.current = null;
          voiceLoadPromiseRef.current = null;
          setTimeout(() => {
            speakWithBrowser(text, true).then(resolve).catch(() => finish());
          }, 300);
          return;
        }
        finish();
      };

      // Small delay after voice assignment before calling speak() — prevents mobile race condition
      setTimeout(() => {
        if (resolved) return;
        window.speechSynthesis.speak(utterance);

        // Safety: if speech hasn't started within 3s, retry once or resolve
        setTimeout(() => {
          if (!speechStarted && !resolved) {
            clearInterval(keepAlive);
            if (!isRetry) {
              console.warn("TTS did not start — retrying once");
              resolved = true;
              voicesLoadedRef.current = false;
              bestVoiceRef.current = null;
              voiceLoadPromiseRef.current = null;
              speakWithBrowser(text, true).then(resolve).catch(() => { resolved = false; finish(); });
            } else {
              console.warn("TTS did not start after retry — giving up");
              finish();
            }
          }
        }, 3000);
      }, 150);
    });
  }, [loadBestVoice, setPhaseSync]);

  const speakText = useCallback(async (text: string): Promise<void> => {
    if (!activeRef.current) return;

    const cleanText = text
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/#{1,6}\s/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[`~]/g, "")
      .replace(/[💚🌱✨🫂]/g, "")
      .trim();

    if (!activeRef.current) return;

    // Phase is set to "speaking" inside speakWithBrowser's onstart handler
    // so UI only shows "Speaking" when audio actually begins
    try {
      await speakWithBrowser(cleanText);
    } catch (err) {
      console.error("Browser TTS failed:", err);
    }
  }, [speakWithBrowser]);

  // The main listening function — only enters if phase allows
  const startListening = useCallback(() => {
    if (!activeRef.current || mutedRef.current) return;
    if (phaseRef.current !== "idle" && phaseRef.current !== "cooldown") return;

    killRecognition();

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Speech recognition not supported. Try Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    // Always use English recognition for browser compatibility — AI interprets language internally
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let finalText = "";

    recognition.onstart = () => {
      clearTimer(); // Clear the 2s safety timeout — we successfully started
      setPhaseSync("listening");
      setCurrentPartial("");
    };

    recognition.onresult = (event: any) => {
      if (phaseRef.current !== "listening") return;

      let interim = "";
      finalText = "";
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }
      setCurrentPartial(interim || finalText);
    };

    recognition.onend = () => {
      recognitionRef.current = null;

      if (!activeRef.current) return;
      if (phaseRef.current !== "listening") return;

      const userText = finalText.trim();
      if (userText.length > 0) {
        processUtteranceRef.current?.(userText);
      } else {
        // No speech detected — restart after short delay
        setPhaseSync("cooldown");
        clearTimer();
        timerRef.current = setTimeout(() => {
          if (activeRef.current && !mutedRef.current) startListeningRef.current?.();
        }, 800);
      }
    };

    recognition.onerror = (e: any) => {
      recognitionRef.current = null;
      if (e.error === "not-allowed") {
        toast.error("Microphone access denied.");
        return;
      }
      // For no-speech, aborted, network — retry after delay
      if (activeRef.current) {
        setPhaseSync("cooldown");
        clearTimer();
        timerRef.current = setTimeout(() => {
          if (activeRef.current && !mutedRef.current) startListeningRef.current?.();
        }, 1000);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      // Safety timeout: if we don't reach "listening" within 2s, force retry
      clearTimer();
      timerRef.current = setTimeout(() => {
        if (activeRef.current && !mutedRef.current && phaseRef.current !== "listening") {
          console.warn("SpeechRecognition stuck — retrying");
          killRecognition();
          // Retry after short delay
          timerRef.current = setTimeout(() => {
            if (activeRef.current && !mutedRef.current) startListeningRef.current?.();
          }, 500);
        }
      }, 2000);
    } catch {
      recognitionRef.current = null;
      // Retry once after a short delay
      clearTimer();
      timerRef.current = setTimeout(() => {
        if (activeRef.current && !mutedRef.current) startListeningRef.current?.();
      }, 500);
    }
  }, [killRecognition, setPhaseSync, clearTimer]);

  // Process a complete utterance through AI + TTS pipeline
  const processUtterance = useCallback(async (userText: string) => {
    if (!activeRef.current) return;

    killRecognition();
    setCurrentPartial("");
    setPhaseSync("processing");
    setTranscript((prev) => [...prev, { role: "user", text: userText }]);

    try {
      const aiResponse = await getAIResponse(userText);
      if (!activeRef.current) return;

      setTranscript((prev) => [...prev, { role: "assistant", text: aiResponse }]);

      await speakText(aiResponse);
    } catch (err) {
      console.error("Voice flow error:", err);
      toast.error("I couldn't process that. Let's try again. 💚");
    }

    if (!activeRef.current) return;

    setPhaseSync("cooldown");
    clearTimer();
    timerRef.current = setTimeout(() => {
      if (activeRef.current && !mutedRef.current) {
        startListeningRef.current?.();
      }
    }, 700);
  }, [getAIResponse, speakText, killRecognition, setPhaseSync, clearTimer]);

  // Keep refs updated
  useEffect(() => { startListeningRef.current = startListening; }, [startListening]);
  useEffect(() => { processUtteranceRef.current = processUtterance; }, [processUtterance]);

  const startCall = useCallback(async () => {
    activeRef.current = true;
    setCallActive(true);
    setTranscript([]);
    setPhaseSync("idle");
    conversationRef.current = [];

    // iOS Safari audio unlock: create and play a silent audio context on user tap
    // This satisfies the browser's autoplay policy for subsequent speechSynthesis calls
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
      // Also do a dummy speechSynthesis speak to unlock it
      const dummy = new SpeechSynthesisUtterance("");
      dummy.volume = 0;
      window.speechSynthesis?.speak(dummy);
      setTimeout(() => window.speechSynthesis?.cancel(), 50);
      setTimeout(() => ctx.close().catch(() => {}), 100);
    } catch (e) {
      console.warn("Audio unlock failed:", e);
    }

    // Pre-load voices while setting up audio
    loadBestVoice();

    await setupAudioAnalyser();

    const mode = selectedModeRef.current;
    const companionId = selectedCompanionRef.current.id;
    const personality = getVoicePersonality(companionId);
    const modeKey = mode === "vent" ? "vent" : mode === "calm" ? "calm" : "support";
    const greeting = personality.greetings[modeKey];

    setTranscript([{ role: "assistant", text: greeting }]);
    conversationRef.current.push({ role: "assistant", content: greeting });

    try {
      await speakText(greeting);
    } catch {
      // Continue even if TTS fails
    }

    if (!activeRef.current) return;

    setPhaseSync("cooldown");
    clearTimer();
    timerRef.current = setTimeout(() => {
      if (activeRef.current && !mutedRef.current) {
        startListeningRef.current?.();
      }
    }, 700);
  }, [setupAudioAnalyser, speakText, setPhaseSync, clearTimer, loadBestVoice]);

  const endCall = useCallback(() => {
    // Immediately mark inactive to prevent any further AI processing or re-listening
    activeRef.current = false;
    clearTimer();
    killRecognition();

    // Force-cancel all speech synthesis — aggressive multi-pass to ensure nothing lingers
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      // Some browsers queue speech internally; cancel repeatedly across frames
      setTimeout(() => window.speechSynthesis?.cancel(), 30);
      setTimeout(() => window.speechSynthesis?.cancel(), 100);
      setTimeout(() => window.speechSynthesis?.cancel(), 250);
      setTimeout(() => window.speechSynthesis?.cancel(), 500);
      // Final safety sweep after a full second
      setTimeout(() => window.speechSynthesis?.cancel(), 1000);
    }

    killAudio();

    // Stop microphone tracks immediately
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }

    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

    // Clear all conversation state to prevent replays
    conversationRef.current = [];

    // Reset voice cache so stale utterances can't replay
    voiceLoadPromiseRef.current = null;

    setCallActive(false);
    setMuted(false);
    mutedRef.current = false;
    setShowTranscript(false);
    setShowTextInput(false);
    setPhaseSync("idle");
    setCurrentPartial("");
    setAudioLevel(0);
    setTextInput("");
  }, [clearTimer, killRecognition, killAudio, setPhaseSync]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const newMuted = !prev;
      mutedRef.current = newMuted;
      if (newMuted) {
        killRecognition();
        setPhaseSync("idle");
      } else if (activeRef.current && phaseRef.current === "idle") {
        clearTimer();
        timerRef.current = setTimeout(() => {
          if (activeRef.current && !mutedRef.current) startListeningRef.current?.();
        }, 500);
      }
      return newMuted;
    });
  }, [killRecognition, setPhaseSync, clearTimer]);

  const handleTextSubmit = useCallback(() => {
    const text = textInput.trim();
    if (!text || !activeRef.current) return;
    if (phaseRef.current === "processing" || phaseRef.current === "speaking") return;

    // Stop any active listening
    killRecognition();
    setTextInput("");
    processUtterance(text);
  }, [textInput, killRecognition, processUtterance]);

  // Cleanup on unmount — aggressive shutdown
  useEffect(() => {
    return () => {
      activeRef.current = false;
      clearTimer();
      conversationRef.current = [];
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        setTimeout(() => window.speechSynthesis?.cancel(), 100);
      }
      if (recognitionRef.current) try { recognitionRef.current.abort(); } catch { try { recognitionRef.current.stop(); } catch {} }
      recognitionRef.current = null;
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
    };
  }, [clearTimer]);

  const isListening = phase === "listening";
  const isSpeaking = phase === "speaking";
  const isProcessing = phase === "processing";

  if (!callActive) {
    return (
      <div className="space-y-6 py-2">
        {/* Companion selection */}
        <div className="space-y-2">
          <p className="text-white/70 text-xs font-medium uppercase tracking-wider">
            Companion
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {companions.map((companion) => {
              const avatar = getCompanionAvatar(companion.name);
              const isActive = selectedCompanion.id === companion.id;
              return (
                <button
                  key={companion.id}
                  type="button"
                  onClick={() => setSelectedCompanion(companion)}
                  className={`shrink-0 min-w-[92px] px-2 py-2.5 rounded-xl border transition-all flex flex-col items-center gap-1 ${
                    isActive
                      ? "border-white/40 bg-white/20"
                      : "border-white/10 bg-white/5"
                  }`}
                >
                  <Avatar className="h-10 w-10 border border-white/20">
                    {avatar?.avatarUrl ? (
                      <AvatarImage src={avatar.avatarUrl} alt={companion.name} />
                    ) : null}
                    <AvatarFallback className="text-sm bg-white/10 text-white">
                      {getCompanionEmoji(companion.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-[11px] text-white/85 font-medium">{companion.name}</span>
                  <span className="text-[9px] font-medium" style={{ color: companion.color }}>{companion.roleTitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode selection */}
        <div className="space-y-2">
          <p className="text-white/70 text-xs font-medium uppercase tracking-wider">
            Conversation Mode
          </p>
          <div className="space-y-2">
            {modes.map((m) => (
              <motion.button
                key={m.id}
                whileTap={{ scale: 0.97 }}
                onClick={() => setSelectedMode(m.id)}
                className={`w-full text-left p-3 rounded-xl backdrop-blur-md border transition-all ${
                  selectedMode === m.id
                    ? "border-white/40 bg-white/20"
                    : "border-white/10 bg-white/5"
                }`}
              >
                <p className="text-sm font-semibold text-white">{m.label}</p>
                <p className="text-xs text-white/60">{m.desc}</p>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Language selection */}
        <div className="space-y-2">
          <p className="text-white/70 text-xs font-medium uppercase tracking-wider flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5" /> Language
          </p>
          <div className="flex flex-wrap gap-2">
            {languages.map((l) => (
              <button
                key={l.code}
                onClick={() => setSelectedLang(l.code)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  selectedLang === l.code
                    ? "bg-white/25 text-white border border-white/40"
                    : "bg-white/5 text-white/60 border border-white/10"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Voice picker */}
        {availableVoices.length > 0 && (
          <div className="space-y-2">
            <p className="text-white/70 text-xs font-medium uppercase tracking-wider flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5" /> Voice
            </p>
            <Select value={selectedVoiceUri} onValueChange={setSelectedVoiceUri}>
              <SelectTrigger className="w-full bg-white/10 border-white/20 text-white text-sm rounded-xl h-11 [&>span]:text-white/80">
                <SelectValue placeholder="Auto-select best voice" />
              </SelectTrigger>
              <SelectContent className="max-h-60 bg-[#1a2e23] border-white/20">
              {availableVoices.map((v) => {
                  const isGoogle = v.name.includes("Google");
                  const isMicrosoft = v.name.includes("Microsoft");
                  const isNatural = /natural|neural|premium|enhanced/i.test(v.name);
                  const badge = isGoogle ? "⭐" : isMicrosoft ? "⭐" : isNatural ? "✨" : "";

                  const langParts = v.lang.split("-");
                  const langName = langParts[0] === "en" ? "English" : langParts[0];
                  const regionMap: Record<string, string> = { US: "United States", GB: "United Kingdom", AU: "Australia", IN: "India", CA: "Canada", IE: "Ireland", ZA: "South Africa", NZ: "New Zealand", NG: "Nigeria", SG: "Singapore", HK: "Hong Kong" };
                  const accent = regionMap[langParts[1]] || langParts[1] || "";
                  const voiceCategory = getVoiceCategory(v.name);
                  const displayName = `${voiceCategory} — ${langName}${accent ? ` — ${accent}` : ""}`;

                  return (
                    <SelectItem
                      key={v.voiceURI}
                      value={v.voiceURI}
                      className="text-white/80 text-xs focus:bg-white/10 focus:text-white"
                    >
                      <span className="flex items-center gap-2">
                        {badge && <span className="shrink-0">{badge}</span>}
                        <span className="truncate">{displayName}</span>
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Daily check-in */}
        <button
          type="button"
          onClick={() => startCall()}
          className="w-full text-left p-3 rounded-xl backdrop-blur-md border border-white/15 bg-white/5 hover:bg-white/10 transition-colors"
        >
          <p className="text-xs text-white/60 uppercase tracking-wider mb-1">Daily Companion Check-In</p>
          <p className="text-sm text-white/90 font-medium">{selectedCompanion.name} has a reflection for you today.</p>
        </button>

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={startCall}
          className="w-full py-4 rounded-2xl font-display font-bold text-white flex items-center justify-center gap-3 shadow-lg"
          style={{ background: "linear-gradient(135deg, #0F5132, #2E8B57)" }}
        >
          <Phone className="w-5 h-5" />
          Start Voice Call
        </motion.button>

        <p className="text-center text-white/40 text-xs">
          🎙️ Microphone access required · Uses device voice
        </p>
      </div>
    );
  }

  // Active call interface
  const statusText = isProcessing
    ? "Thinking..."
    : isSpeaking
    ? "Speaking..."
    : isListening
    ? "Listening..."
    : muted
    ? "Muted"
    : phase === "cooldown"
    ? "Getting ready..."
    : "Ready";

  return (
    <div className="space-y-5 py-2">
      {/* Voice Waveform Visualization */}
      <div className="text-center space-y-3">
        <div className="relative w-32 h-32 mx-auto">
          {isSpeaking && (
            <>
              <motion.div
                animate={{ scale: [1, 1.6, 1], opacity: [0.3, 0, 0.3] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(46,139,87,0.3), transparent)" }}
              />
              <motion.div
                animate={{ scale: [1, 1.4, 1], opacity: [0.2, 0, 0.2] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
                className="absolute inset-0 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(46,139,87,0.2), transparent)" }}
              />
            </>
          )}

          <motion.div
            animate={{
              scale: isSpeaking
                ? [1, 1.1, 1.05, 1.12, 1]
                : isListening
                ? [1, 1 + audioLevel * 0.3, 1]
                : 1,
            }}
            transition={{
              duration: isSpeaking ? 0.8 : 0.3,
              repeat: isSpeaking ? Infinity : isListening ? Infinity : 0,
              ease: "easeInOut",
            }}
            className="absolute inset-0 rounded-full flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, #0F5132, #2E8B57)",
              boxShadow: `0 0 ${isSpeaking ? 60 : isListening ? 30 + audioLevel * 40 : 20}px rgba(46,139,87,${isSpeaking ? 0.5 : 0.3 + audioLevel * 0.3})`,
            }}
          >
            <div className="flex items-center gap-[3px]">
              {[...Array(7)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{
                    height: isSpeaking
                      ? [8, 20 + Math.random() * 24, 12, 28 + Math.random() * 16, 8]
                      : isListening
                      ? [6, 6 + audioLevel * (20 + i * 4), 6]
                      : [6, 8, 6],
                  }}
                  transition={{
                    duration: isSpeaking ? 0.4 + i * 0.05 : 0.3,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.05,
                  }}
                  className="w-[3px] rounded-full bg-white/80"
                  style={{ minHeight: 6 }}
                />
              ))}
            </div>
          </motion.div>
        </div>

        <p className="text-white font-display font-bold text-lg">
          {selectedCompanion.name}
        </p>
        <p className="text-white/50 text-sm">{statusText}</p>
        <p className="text-white/30 text-xs">
          {languages.find((l) => l.code === selectedLang)?.label} ·{" "}
          {modes.find((m) => m.id === selectedMode)?.label}
        </p>

        {currentPartial && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-white/60 text-sm italic px-4 max-w-[280px] mx-auto"
          >
            "{currentPartial}"
          </motion.p>
        )}
      </div>

      {/* Transcript toggle */}
      <AnimatePresence>
        {showTranscript && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-4 max-h-48 overflow-y-auto"
          >
            {transcript.length === 0 ? (
              <p className="text-white/40 text-xs text-center italic">
                Transcript will appear here...
              </p>
            ) : (
              <div className="space-y-3">
                {transcript.map((entry, i) => (
                  <div
                    key={i}
                    className={`text-xs ${entry.role === "user" ? "text-right" : "text-left"}`}
                  >
                    <span
                      className={`inline-block px-3 py-2 rounded-xl max-w-[85%] ${
                        entry.role === "user"
                          ? "bg-white/15 text-white"
                          : "bg-white/8 text-white/80"
                      }`}
                    >
                      {entry.text}
                    </span>
                  </div>
                ))}
                <div ref={transcriptEndRef} />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Text input fallback */}
      <AnimatePresence>
        {showTextInput && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleTextSubmit();
              }}
              placeholder="Type your message..."
              disabled={isProcessing || isSpeaking}
              className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-white/40 disabled:opacity-40"
            />
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleTextSubmit}
              disabled={!textInput.trim() || isProcessing || isSpeaking}
              className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center disabled:opacity-30 transition-all"
            >
              <Send className="w-5 h-5 text-white" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={toggleMute}
          className={`w-13 h-13 rounded-full flex items-center justify-center border transition-all ${
            muted
              ? "bg-red-500/20 border-red-400/30"
              : "bg-white/10 border-white/20"
          }`}
        >
          {muted ? (
            <MicOff className="w-5 h-5 text-red-300" />
          ) : (
            <Mic className="w-5 h-5 text-white" />
          )}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowTextInput(!showTextInput)}
          className={`w-13 h-13 rounded-full flex items-center justify-center border transition-all ${
            showTextInput
              ? "bg-white/20 border-white/40"
              : "bg-white/10 border-white/20"
          }`}
        >
          <Keyboard className="w-5 h-5 text-white" />
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={endCall}
          className="w-16 h-16 rounded-full flex items-center justify-center bg-red-500 shadow-lg"
          style={{ boxShadow: "0 0 30px rgba(239,68,68,0.4)" }}
        >
          <PhoneOff className="w-7 h-7 text-white" />
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowTranscript(!showTranscript)}
          className={`w-13 h-13 rounded-full flex items-center justify-center border transition-all ${
            showTranscript
              ? "bg-white/20 border-white/40"
              : "bg-white/10 border-white/20"
          }`}
        >
          <MessageSquare className="w-5 h-5 text-white" />
        </motion.button>
      </div>
    </div>
  );
};

export default VoiceCompanion;
