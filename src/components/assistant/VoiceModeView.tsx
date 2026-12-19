import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Volume2,
  AlertCircle,
  Send,
  Wrench,
  BookmarkCheck,
  UserPlus,
} from 'lucide-react';
import { EscalationBanner } from './EscalationBanner';
import {
  recordAndNotifyVoiceSession,
  getCurrentAuthUser,
  getAccessToken,
} from '../../services/googleWorkspace';

interface VoiceModeViewProps {
  onSwitchToChat: () => void;
  autoStartNonce?: number;
}

interface LiveCaptionEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp?: string;
}

const LIVE_QUICK_PROMPTS = [
  'My PC powers on with fans spinning but no display',
  'Diagnose high CPU and GPU temperatures',
  'Help fix a Windows blue screen crash',
];

function float32ToBase64Pcm16(input: Float32Array, inputSampleRate: number): string {
  const targetRate = 16000;
  let samples: Float32Array;

  if (inputSampleRate === targetRate) {
    samples = input;
  } else {
    const ratio = inputSampleRate / targetRate;
    const outputLength = Math.max(1, Math.floor(input.length / ratio));
    samples = new Float32Array(outputLength);
    for (let i = 0; i < outputLength; i++) {
      const srcIdx = i * ratio;
      const idx0 = Math.floor(srcIdx);
      const idx1 = Math.min(idx0 + 1, input.length - 1);
      const frac = srcIdx - idx0;
      samples[i] = input[idx0] * (1 - frac) + input[idx1] * frac;
    }
  }

  const pcmBytes = new Uint8Array(samples.length * 2);
  const view = new DataView(pcmBytes.buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }

  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < pcmBytes.length; i += chunkSize) {
    binary += String.fromCharCode(...pcmBytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function decodeBase64Pcm24k(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const sampleCount = Math.floor(len / 2);
  const float32 = new Float32Array(sampleCount);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export const VoiceModeView: React.FC<VoiceModeViewProps> = ({
  onSwitchToChat,
  autoStartNonce = 0,
}) => {
  const currentUser = getCurrentAuthUser();
  const [connectionState, setConnectionState] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [micWarning, setMicWarning] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [showContactRow, setShowContactRow] = useState(false);
  const [visitorName, setVisitorName] = useState(currentUser?.displayName || '');
  const [visitorEmail, setVisitorEmail] = useState(currentUser?.email || '');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [isSavingLog, setIsSavingLog] = useState(false);

  const [captions, setCaptions] = useState<LiveCaptionEntry[]>([
    {
      id: 'intro',
      role: 'assistant',
      text: "Connecting to Nate's AI Assistant Clone for Pure Computers...",
    },
  ]);

  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const connectionStateRef = useRef<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const lastHandledNonceRef = useRef<number>(0);
  const startLiveSessionRef = useRef<() => void>(() => {});
  const captionsEndRef = useRef<HTMLDivElement | null>(null);

  // Refs for reliable transcript persistence on session end, close, or unmount
  const captionsRef = useRef<LiveCaptionEntry[]>(captions);
  const sessionStartMsRef = useRef<number>(Date.now());
  const savedTurnCountRef = useRef<number>(0);
  const escalationSuggestedRef = useRef<boolean>(false);
  const visitorContactRef = useRef({ name: visitorName, email: visitorEmail, phone: visitorPhone });

  useEffect(() => {
    captionsRef.current = captions;
  }, [captions]);

  useEffect(() => {
    visitorContactRef.current = { name: visitorName, email: visitorEmail, phone: visitorPhone };
  }, [visitorName, visitorEmail, visitorPhone]);

  useEffect(() => {
    connectionStateRef.current = connectionState;
  }, [connectionState]);

  useEffect(() => {
    captionsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [captions]);

  const stopPlaybackQueue = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    if (isMountedRef.current) {
      setIsSpeaking(false);
    }
  }, []);

  const cleanupSession = useCallback(() => {
    stopPlaybackQueue();

    if (processorRef.current) {
      try {
        processorRef.current.onaudioprocess = null;
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore
      }
      sourceNodeRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    if (inputAudioCtxRef.current && inputAudioCtxRef.current.state !== 'closed') {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }

    if (outputAudioCtxRef.current && outputAudioCtxRef.current.state !== 'closed') {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING) {
          wsRef.current.close();
        }
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }
  }, [stopPlaybackQueue]);

  const persistVoiceTranscript = useCallback(async (forceManual = false) => {
    const validTurns = captionsRef.current.filter(
      (c) => c.id !== 'intro' && c.text.trim().length > 0
    );
    if (validTurns.length === 0) return;

    // Require either a user utterance or manual save trigger (skip pure greeting if user never spoke/typed unless >=2 turns)
    const hasUserTurn = validTurns.some((c) => c.role === 'user');
    if (!hasUserTurn && !forceManual && validTurns.length < 2) return;

    if (!forceManual && validTurns.length <= savedTurnCountRef.current) return;

    savedTurnCountRef.current = validTurns.length;
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - sessionStartMsRef.current) / 1000)
    );

    if (isMountedRef.current) setIsSavingLog(true);
    try {
      const authUser = getCurrentAuthUser();
      const token = await getAccessToken();
      const contact = visitorContactRef.current;

      const res = await recordAndNotifyVoiceSession({
        user: authUser,
        accessToken: token,
        visitorName: contact.name || undefined,
        visitorEmail: contact.email || undefined,
        visitorPhone: contact.phone || undefined,
        durationSeconds,
        escalationSuggested: escalationSuggestedRef.current,
        transcriptEntries: validTurns.map((c) => ({
          role: c.role,
          text: c.text,
          timestamp: c.timestamp,
        })),
      });

      if (isMountedRef.current && (res.sessionId || res.webhookDispatched)) {
        setSaveNotice('Saved transcript to Firebase & notified Nate');
      }
    } catch (err) {
      console.warn('Voice transcript persistence warning:', err);
    } finally {
      if (isMountedRef.current) setIsSavingLog(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    const handleUnloadBeacon = () => {
      const validTurns = captionsRef.current.filter(
        (c) => c.id !== 'intro' && c.text.trim().length > 0
      );
      if (
        validTurns.length > savedTurnCountRef.current &&
        validTurns.some((c) => c.role === 'user') &&
        typeof navigator.sendBeacon === 'function'
      ) {
        const lines = validTurns.map(
          (t) => `[${t.timestamp || '00:00:00'}] [${t.role === 'user' ? 'VISITOR' : 'NATE_AI'}] ${t.text}`
        );
        const contact = visitorContactRef.current;
        const blob = new Blob(
          [
            JSON.stringify({
              eventType: 'ai_voice',
              scope: 'ai_voice',
              title: `AI Voice Session Recorded (${validTurns.length} turns)`,
              summary: lines[0] || 'AI Voice Troubleshooting Session',
              visitorName: contact.name || 'AI Voice Visitor',
              visitorEmail: contact.email || '',
              visitorPhone: contact.phone || '',
              suggestedTaskTitle: `Follow up AI Voice chat with ${contact.name || 'Visitor'}`,
              transcriptExcerpt: lines.slice(0, 20),
            }),
          ],
          { type: 'application/json' }
        );
        navigator.sendBeacon('/api/notifications/webhook', blob);
      }
    };

    window.addEventListener('pagehide', handleUnloadBeacon);
    return () => {
      window.removeEventListener('pagehide', handleUnloadBeacon);
      isMountedRef.current = false;
      void persistVoiceTranscript(false);
      cleanupSession();
    };
  }, [cleanupSession, persistVoiceTranscript]);

  const appendTranscript = useCallback((role: 'user' | 'assistant', chunk: string) => {
    if (!chunk) return;
    if (/(585-484-1764|call nate|escalat|urgent|human)/i.test(chunk)) {
      escalationSuggestedRef.current = true;
    }
    const nowTs = new Date().toLocaleTimeString([], { hour12: false });

    setCaptions((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role && last.id !== 'intro' && !last.id.startsWith('ready-')) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text}${chunk}`,
        };
        captionsRef.current = updated;
        return updated;
      }
      const next = [
        ...prev.slice(-79),
        {
          id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role,
          text: chunk.trimStart(),
          timestamp: nowTs,
        },
      ];
      captionsRef.current = next;
      return next;
    });
  }, []);

  const scheduleAudioChunk = useCallback((base64Audio: string) => {
    const ctx = outputAudioCtxRef.current;
    if (!ctx || ctx.state === 'closed') return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const float32 = decodeBase64Pcm24k(base64Audio);
      if (float32.length === 0) return;

      const buffer = ctx.createBuffer(1, float32.length, 24000);
      buffer.copyToChannel(float32, 0);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);

      const startAt = Math.max(ctx.currentTime + 0.01, nextStartTimeRef.current);
      source.start(startAt);
      nextStartTimeRef.current = startAt + buffer.duration;

      activeSourcesRef.current.add(source);
      if (isMountedRef.current) setIsSpeaking(true);

      source.onended = () => {
        activeSourcesRef.current.delete(source);
        if (activeSourcesRef.current.size === 0 && isMountedRef.current) {
          setIsSpeaking(false);
        }
      };
    } catch (err) {
      console.warn('Audio decode/schedule error:', err);
    }
  }, []);

  const startLiveSession = async () => {
    cleanupSession();
    setErrorMsg(null);
    setMicWarning(null);
    setSaveNotice(null);
    sessionStartMsRef.current = Date.now();
    savedTurnCountRef.current = 0;
    escalationSuggestedRef.current = false;
    setIsMuted(false);
    isMutedRef.current = false;
    setConnectionState('connecting');
    connectionStateRef.current = 'connecting';

    try {
      const AudioCtxClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      let outputCtx: AudioContext;
      try {
        outputCtx = new AudioCtxClass({ sampleRate: 24000 });
      } catch {
        outputCtx = new AudioCtxClass();
      }
      await outputCtx.resume().catch(() => {});
      outputAudioCtxRef.current = outputCtx;

      // Attempt microphone capture; if denied or unavailable, continue live session in listen + text mode
      let stream: MediaStream | null = null;
      let inputCtx: AudioContext | null = null;
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              channelCount: 1,
            },
          });
          if (!isMountedRef.current) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          try {
            inputCtx = new AudioCtxClass({ sampleRate: 16000 });
          } catch {
            inputCtx = new AudioCtxClass();
          }
          await inputCtx.resume().catch(() => {});
          inputAudioCtxRef.current = inputCtx;
          mediaStreamRef.current = stream;
        } catch (micErr: any) {
          const denied =
            micErr?.name === 'NotAllowedError' || micErr?.name === 'PermissionDeniedError';
          setMicWarning(
            denied
              ? 'Mic access denied — listening via speaker. Allow mic or type below.'
              : 'No microphone detected — listening via speaker. Type below anytime.'
          );
          setIsMuted(true);
          isMutedRef.current = true;
        }
      } else {
        setMicWarning('Microphone unavailable in this browser — listening via speaker. Type below anytime.');
        setIsMuted(true);
        isMutedRef.current = true;
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/assistant/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!isMountedRef.current || !stream || !inputCtx) return;
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        const silentGain = inputCtx.createGain();
        silentGain.gain.value = 0;

        processor.onaudioprocess = (event) => {
          if (isMutedRef.current || ws.readyState !== WebSocket.OPEN) return;
          const channelData = event.inputBuffer.getChannelData(0);
          const base64Pcm = float32ToBase64Pcm16(channelData, inputCtx.sampleRate);
          ws.send(JSON.stringify({ type: 'audio', audio: base64Pcm }));
        };

        source.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(inputCtx.destination);

        sourceNodeRef.current = source;
        processorRef.current = processor;
      };

      ws.onmessage = (event) => {
        if (!isMountedRef.current) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ready') {
            setConnectionState('live');
            connectionStateRef.current = 'live';
            setCaptions([]);
          } else if (msg.type === 'audio' && msg.audio) {
            setConnectionState('live');
            connectionStateRef.current = 'live';
            scheduleAudioChunk(msg.audio);
          } else if (msg.type === 'inputTranscript' && msg.text) {
            appendTranscript('user', msg.text);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            appendTranscript('assistant', msg.text);
          } else if (msg.type === 'interrupted') {
            stopPlaybackQueue();
          } else if (msg.type === 'error') {
            setErrorMsg(msg.message || 'Live AI session failed.');
            setConnectionState('error');
            connectionStateRef.current = 'error';
            void persistVoiceTranscript(false);
            cleanupSession();
          } else if (msg.type === 'closed') {
            setConnectionState('idle');
            connectionStateRef.current = 'idle';
            void persistVoiceTranscript(false);
            cleanupSession();
          }
        } catch (parseErr) {
          console.warn('Invalid Live WS payload:', parseErr);
        }
      };

      ws.onerror = () => {
        if (!isMountedRef.current) return;
        setErrorMsg('Live voice WebSocket connection failed. Try Text Chat or retry.');
        setConnectionState('error');
        connectionStateRef.current = 'error';
        void persistVoiceTranscript(false);
        cleanupSession();
      };

      ws.onclose = () => {
        if (!isMountedRef.current) return;
        void persistVoiceTranscript(false);
        setConnectionState((prev) => {
          const next = prev === 'error' ? 'error' : 'idle';
          connectionStateRef.current = next;
          return next;
        });
      };
    } catch (err: any) {
      cleanupSession();
      if (!isMountedRef.current) return;
      setErrorMsg(err?.message || 'Unable to start live audio session.');
      setConnectionState('error');
      connectionStateRef.current = 'error';
    }
  };

  startLiveSessionRef.current = startLiveSession;

  useEffect(() => {
    if (autoStartNonce > 0 && autoStartNonce !== lastHandledNonceRef.current) {
      lastHandledNonceRef.current = autoStartNonce;
      if (connectionStateRef.current === 'idle' || connectionStateRef.current === 'error') {
        startLiveSessionRef.current();
      }
    }
  }, [autoStartNonce]);

  const endLiveSession = () => {
    void persistVoiceTranscript(true);
    cleanupSession();
    setConnectionState('idle');
    connectionStateRef.current = 'idle';
    setIsMuted(false);
    isMutedRef.current = false;
    setMicWarning(null);
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    isMutedRef.current = nextMuted;
    if (nextMuted && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'audioStreamEnd' }));
    }
  };

  const sendLiveText = (overrideText?: string) => {
    const query = (overrideText ?? textInput).trim();
    if (!query || wsRef.current?.readyState !== WebSocket.OPEN) return;
    stopPlaybackQueue();
    appendTranscript('user', query);
    wsRef.current.send(JSON.stringify({ type: 'text', text: query }));
    if (!overrideText) setTextInput('');
  };

  const isLive = connectionState === 'live';
  const isConnecting = connectionState === 'connecting';

  return (
    <div className="flex flex-col h-[520px] max-h-[80vh] p-4 justify-between gap-3">
      {/* Top Status & Mode Controls */}
      <div className="flex items-center justify-between border-b border-edge pb-2.5 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isSpeaking
                ? 'bg-purple-500'
                : isLive && !isMuted
                ? 'bg-emerald-500'
                : isConnecting
                ? 'bg-amber-500'
                : connectionState === 'error'
                ? 'bg-rose-500'
                : 'bg-slate-500'
            }`}
          />
          <span className="text-xs font-mono font-bold text-ink-body truncate">
            {isSpeaking
              ? 'Nate AI Speaking (Live Audio)...'
              : isConnecting
              ? 'Connecting Gemini Live...'
              : isLive && isMuted
              ? 'Live Connected (Mic Muted)'
              : isLive
              ? 'Live Voice Active · Interrupt Anytime'
              : connectionState === 'error'
              ? 'Live Connection Interrupted'
              : 'Gemini Live Voice Ready'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowContactRow((v) => !v)}
            className="px-2 py-1 rounded-lg bg-surface-deep hover:bg-surface-hover text-sky-800 dark:text-sky-300 font-mono text-[10px] flex items-center gap-1 cursor-pointer"
            title="Optional contact info so Nate knows who called"
          >
            <UserPlus className="w-3 h-3" />
            <span>{showContactRow ? 'Hide Info' : 'My Info'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void persistVoiceTranscript(true);
            }}
            disabled={isSavingLog || captions.filter((c) => c.id !== 'intro').length === 0}
            className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 font-mono text-[10px] flex items-center gap-1 cursor-pointer disabled:opacity-40"
            title="Save conversation transcript to Firebase and notify Nate"
          >
            <BookmarkCheck className="w-3 h-3" />
            <span>{isSavingLog ? 'Saving...' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void persistVoiceTranscript(false);
              onSwitchToChat();
            }}
            className="px-2.5 py-1 rounded-lg bg-surface-deep hover:bg-surface-hover text-ink-body font-mono text-[11px] shrink-0 cursor-pointer"
          >
            Text
          </button>
        </div>
      </div>

      {showContactRow && (
        <div className="p-2 rounded-xl bg-surface-inset border border-edge grid grid-cols-3 gap-1.5">
          <input
            type="text"
            value={visitorName}
            onChange={(e) => setVisitorName(e.target.value)}
            placeholder="Name (optional)"
            className="px-2 py-1 rounded-lg bg-surface border border-edge-strong text-[10px] font-mono text-ink outline-none focus:border-emerald-500"
          />
          <input
            type="email"
            value={visitorEmail}
            onChange={(e) => setVisitorEmail(e.target.value)}
            placeholder="Email (optional)"
            className="px-2 py-1 rounded-lg bg-surface border border-edge-strong text-[10px] font-mono text-ink outline-none focus:border-emerald-500"
          />
          <input
            type="tel"
            value={visitorPhone}
            onChange={(e) => setVisitorPhone(e.target.value)}
            placeholder="Phone (optional)"
            className="px-2 py-1 rounded-lg bg-surface border border-edge-strong text-[10px] font-mono text-ink outline-none focus:border-emerald-500"
          />
        </div>
      )}

      {saveNotice && (
        <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
          <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      {/* Live Waveform + Call Controls */}
      <div className="flex flex-col items-center justify-center gap-3 py-1">
        <div className="flex items-center justify-center gap-1.5 h-12 w-full max-w-xs">
          {[40, 70, 95, 60, 85, 45, 90, 65, 30, 80, 50, 75].map((_, idx) => {
            const activeWave = isSpeaking || (isLive && !isMuted);
            const eqClass = activeWave ? `animate-eq-${(idx % 5) + 1}` : 'h-2';
            return (
              <div
                key={idx}
                className={`w-1.5 rounded-full transition-all duration-150 ${eqClass} ${
                  isSpeaking
                    ? 'bg-gradient-to-t from-purple-600 to-sky-400'
                    : isLive && !isMuted
                    ? 'bg-gradient-to-t from-emerald-500 to-cyan-400'
                    : 'bg-surface-deep'
                }`}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {!isLive && !isConnecting ? (
            <button
              type="button"
              onClick={startLiveSession}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-mono text-xs font-bold shadow-xl flex items-center gap-2 ring-4 ring-emerald-500/20 active:scale-95 transition-all cursor-pointer"
            >
              <Radio className="w-4 h-4" />
              <span>Start Live Voice Call</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleMute}
                disabled={isConnecting}
                className={`px-4 py-2.5 rounded-xl font-mono text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer disabled:opacity-50 ${
                  isMuted
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/30'
                    : 'bg-surface-deep border-edge-strong text-ink-body hover:bg-surface-hover'
                }`}
              >
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />}
                <span>{isMuted ? 'Unmute Mic' : 'Mute Mic'}</span>
              </button>

              <button
                type="button"
                onClick={endLiveSession}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-mono text-xs font-bold flex items-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <PhoneOff className="w-4 h-4" />
                <span>End Call</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live Quick Diagnostic Prompts (when Live is active) */}
      {isLive && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {LIVE_QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendLiveText(prompt)}
              className="px-2.5 py-1 rounded-lg bg-surface-inset hover:bg-surface-hover border border-edge text-[10px] font-mono text-emerald-800 dark:text-emerald-300 shrink-0 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Wrench className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      )}

      {micWarning && !errorMsg && (
        <div className="px-2.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <MicOff className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
          <span className="leading-snug">{micWarning}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] font-mono text-rose-300 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="leading-snug">{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={onSwitchToChat}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] shrink-0 cursor-pointer"
          >
            Text Chat
          </button>
        </div>
      )}

      {/* Real-Time Captions Feed */}
      <div className="flex-1 min-h-0 p-3 rounded-2xl bg-surface-inset border border-edge overflow-y-auto space-y-2">
        <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle font-bold flex items-center justify-between">
          <span>Nate&apos;s AI Clone · Live Transcript</span>
          {isSpeaking && (
            <span className="text-purple-700 dark:text-purple-400 flex items-center gap-1">
              <Volume2 className="w-3 h-3" /> Audio Output
            </span>
          )}
        </div>

        <div className="space-y-2">
          {captions.map((entry) => (
            <div
              key={entry.id}
              className={`text-xs font-sans leading-relaxed rounded-xl px-3 py-2 ${
                entry.role === 'user'
                  ? 'bg-accent-soft border border-emerald-500/20 text-emerald-900 dark:text-emerald-200 ml-4'
                  : 'bg-surface-elevated border border-edge text-ink-body mr-4'
              }`}
            >
              <span className="text-[10px] font-mono uppercase font-bold block mb-0.5 text-ink-muted">
                {entry.role === 'user' ? 'You' : "Nate's AI Clone"}
                {entry.timestamp ? ` · ${entry.timestamp}` : ''}
              </span>
              {entry.text}
            </div>
          ))}
          <div ref={captionsEndRef} />
        </div>
      </div>

      {/* Optional Silent Text Injection During Active Live Call */}
      {isLive && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                sendLiveText();
              }
            }}
            placeholder="Or type a message into the live voice session..."
            className="flex-1 px-3 py-2 rounded-xl bg-surface-inset border border-edge text-xs font-mono text-ink placeholder-slate-500 focus:border-emerald-500 outline-none"
          />
          <button
            type="button"
            onClick={() => sendLiveText()}
            disabled={!textInput.trim()}
            className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white cursor-pointer"
            title="Send text to live voice session"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 24/7 Escalation Banner */}
      <EscalationBanner compact={true} />
    </div>
  );
};
