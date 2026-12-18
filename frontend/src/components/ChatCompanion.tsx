import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  AlertTriangle,
  CalendarHeart,
  Loader2,
  Maximize2,
  Mic,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { hasEmergencySymptom } from '../data/shecares';
import type { ChatMessage, WellnessState } from '../data/shecares';
import { useLanguage } from '../i18n/LanguageContext';

interface ChatCompanionProps {
  open: boolean;
  wellness: WellnessState;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onToggle: () => void;
  onClose: () => void;
  onTriggerEmergency: () => void;
  onHandoffToDoctor: (summary: string) => void;
  onHoverOrbChange: (hovered: boolean) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: { 0: SpeechRecognitionResultLike };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  addEventListener: (event: string, cb: (e: SpeechRecognitionEventLike) => void) => void;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'bot',
  text: "Hi there — I'm **SheCares AI**, your real-time women's health companion.\n\nI can help with pregnancy care, period and cycle questions, mental wellness, emergency safety planning, home caretaker prep, and nutrition or meal ideas — alongside the 6 interactive tools in your Care Hub.\n\nWhat's on your mind today?",
};

const EMERGENCY_REPLY =
  '**This sounds urgent.** Please do not wait for a chat reply.\n\n- Call your local emergency number immediately (such as **112** or **911**).\n- You can also use the **Emergency SOS** drawer I just opened at the bottom-left.\n- If possible, stay with someone nearby until help arrives.\n\nSheCares AI is an informational companion and cannot provide emergency medical care.';

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderFormattedText(text: string): ReactNode {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let paraLines: string[] = [];

  const flushList = (key: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={key} className="my-2 list-disc space-y-1 pl-4 text-[0.83rem] leading-relaxed">
        {listItems.map((item, i) => (
          <li key={i}>{renderInline(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  const flushPara = (key: string) => {
    if (paraLines.length === 0) return;
    blocks.push(
      <p key={key} className="my-1.5 first:mt-0 last:mb-0">
        {paraLines.map((line, i) => (
          <span key={i}>
            {renderInline(line)}
            {i < paraLines.length - 1 && <br />}
          </span>
        ))}
      </p>,
    );
    paraLines = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushPara(`p-${idx}`);
      flushList(`l-${idx}`);
      return;
    }
    const bulletMatch = trimmed.match(/^(?:[-*•]|\d+\.)\s+(.*)$/);
    if (bulletMatch) {
      flushPara(`p-${idx}`);
      listItems.push(bulletMatch[1]);
    } else {
      flushList(`l-${idx}`);
      paraLines.push(trimmed);
    }
  });

  flushPara('p-end');
  flushList('l-end');

  return blocks;
}

export function ChatCompanion({
  open,
  wellness,
  pendingPrompt,
  onConsumePendingPrompt,
  onToggle,
  onClose,
  onTriggerEmergency,
  onHandoffToDoctor,
  onHoverOrbChange,
}: ChatCompanionProps) {
  const { language, languageMeta, t } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: 'welcome', role: 'bot', text: t('chat.welcome') },
  ]);
  const [input, setInput] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [emergencyBanner, setEmergencyBanner] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sessionIdRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;
  const wellnessRef = useRef<WellnessState>(wellness);
  wellnessRef.current = wellness;
  const sendingRef = useRef(isSending);
  sendingRef.current = isSending;
  const languageRef = useRef(language);
  languageRef.current = language;

  // Keep welcome message synced with language when no conversation has started yet
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome'
        ? [{ id: 'welcome', role: 'bot', text: t('chat.welcome') }]
        : prev,
    );
  }, [language, t]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, emergencyBanner]);

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 260);
      return () => window.clearTimeout(id);
    } else {
      setExpanded(false);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      recognitionRef.current?.stop();
    };
  }, []);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || sendingRef.current) return;

      setInput('');
      setVoiceHint('');

      const userId = `u-${Date.now()}`;
      const botId = `b-${Date.now() + 1}`;
      const priorHistory = messagesRef.current
        .filter((m) => m.id !== 'welcome' && !m.error && m.text.trim().length > 0)
        .map((m) => ({ role: m.role, text: m.text }));

      // Instant safety handling for urgent symptoms
      if (hasEmergencySymptom(trimmed)) {
        setEmergencyBanner(true);
        setMessages((prev) => [
          ...prev,
          { id: userId, role: 'user', text: trimmed },
          { id: botId, role: 'bot', text: t('chat.emergencyReply') || EMERGENCY_REPLY },
        ]);
        onTriggerEmergency();
        return;
      }

      setMessages((prev) => [
        ...prev,
        { id: userId, role: 'user', text: trimmed },
        { id: botId, role: 'bot', text: '', streaming: true },
      ]);
      setIsSending(true);
      sendingRef.current = true;

      const controller = new AbortController();
      abortRef.current = controller;

      const markError = (errMsg: string) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId
              ? { ...m, text: errMsg, streaming: false, error: true, retryPrompt: trimmed }
              : m,
          ),
        );
      };

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            sessionId: sessionIdRef.current,
            history: priorHistory,
            wellness: wellnessRef.current,
            language: languageRef.current,
          }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          let errMsg = 'Could not reach SheCares AI. Please try again.';
          try {
            const payload = (await res.json()) as { error?: string };
            if (payload?.error) errMsg = payload.error;
          } catch {
            // Keep default message
          }
          markError(errMsg);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let receivedError = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            let eventName = 'message';
            let dataStr = '';
            for (const line of frame.split('\n')) {
              if (line.startsWith('event:')) eventName = line.slice(6).trim();
              else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
            }
            if (!dataStr) continue;

            try {
              const parsed = JSON.parse(dataStr) as {
                sessionId?: string;
                text?: string;
                error?: string;
              };
              if (eventName === 'session' && parsed.sessionId) {
                sessionIdRef.current = parsed.sessionId;
              } else if (eventName === 'delta' && parsed.text) {
                accumulated += parsed.text;
                const snapshot = accumulated;
                setMessages((prev) =>
                  prev.map((m) => (m.id === botId ? { ...m, text: snapshot } : m)),
                );
              } else if (eventName === 'error') {
                receivedError = true;
                markError(parsed.error || 'SheCares AI encountered an error. Please try again.');
              }
            } catch {
              // Skip malformed chunk
            }
          }
        }

        if (!receivedError) {
          if (!accumulated.trim()) {
            markError('SheCares AI returned an empty response. Please try again.');
          } else {
            setMessages((prev) =>
              prev.map((m) => (m.id === botId ? { ...m, text: accumulated, streaming: false } : m)),
            );
          }
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        markError('Connection interrupted. Please check your network and try again.');
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsSending(false);
        sendingRef.current = false;
      }
    },
    [onTriggerEmergency, t],
  );

  // Send externally triggered prompt (e.g. from Wellness Check-In)
  useEffect(() => {
    if (open && pendingPrompt && !isSending) {
      onConsumePendingPrompt();
      void sendMessage(pendingPrompt);
    }
  }, [open, pendingPrompt, isSending, onConsumePendingPrompt, sendMessage]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    sessionIdRef.current = null;
    setIsSending(false);
    sendingRef.current = false;
    setEmergencyBanner(false);
    setMessages([{ id: 'welcome', role: 'bot', text: t('chat.welcome') || WELCOME_MESSAGE.text }]);
  };

  const handleRetry = (msgId: string, prompt: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
    void sendMessage(prompt);
  };

  const handleVoiceToggle = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceHint(t('chat.voiceUnsupported'));
      return;
    }

    if (recording && recognitionRef.current) {
      recognitionRef.current.stop();
      setRecording(false);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = languageMeta.speechLocale;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.addEventListener('result', (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript ?? '';
        if (transcript.trim()) {
          void sendMessage(transcript);
        }
      });
      rec.addEventListener('end', () => setRecording(false));
      rec.addEventListener('error', () => {
        setRecording(false);
        setVoiceHint(t('chat.voiceError'));
      });
      recognitionRef.current = rec;
      rec.start();
      setRecording(true);
      setVoiceHint('');
    } catch {
      setRecording(false);
    }
  };

  const userMessages = messages.filter((m) => m.role === 'user');
  const canHandoff = userMessages.length > 0 && !isSending;

  const handleHandoff = async () => {
    if (!canHandoff || summarizing) return;

    const fallbackSummary = `[SheCares AI Summary]\n${userMessages
      .slice(-6)
      .map((m) => `• ${m.text}`)
      .join('\n')}`;

    setSummarizing(true);
    try {
      const history = messages
        .filter((m) => m.id !== 'welcome' && !m.error && m.text.trim())
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/chat/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ history, wellness, language: languageRef.current }),
      });

      if (res.ok) {
        const data = (await res.json()) as { summary?: string };
        onHandoffToDoctor(data.summary?.trim() || fallbackSummary);
      } else {
        onHandoffToDoctor(fallbackSummary);
      }
    } catch {
      onHandoffToDoctor(fallbackSummary);
    } finally {
      setSummarizing(false);
    }
  };

  const panelSizeClasses = expanded
    ? 'inset-0 h-[100dvh] w-screen rounded-none sm:inset-auto sm:right-1/2 sm:bottom-1/2 sm:h-[min(86vh,860px)] sm:w-[min(920px,94vw)] sm:translate-x-1/2 sm:translate-y-1/2 sm:rounded-[28px]'
    : 'right-3 bottom-20 h-[min(640px,calc(100dvh-110px))] w-[calc(100vw-24px)] rounded-[26px] sm:right-5 sm:bottom-[100px] sm:w-[420px]';

  return (
    <>
      {/* Floating AI orb */}
      <button
        type="button"
        onClick={onToggle}
        onMouseEnter={() => onHoverOrbChange(true)}
        onMouseLeave={() => onHoverOrbChange(false)}
        aria-label={open ? 'Close SheCares AI' : 'Open SheCares AI'}
        aria-expanded={open}
        className="sc-chat-orb fixed right-4 bottom-4 z-[95] grid h-14 w-14 cursor-pointer place-items-center rounded-full text-white sm:right-5 sm:bottom-5 sm:h-16 sm:w-16"
      >
        {open ? (
          <X className="relative z-[2] h-6 w-6" />
        ) : (
          <Sparkles className="relative z-[2] h-6 w-6 sm:h-7 sm:w-7" />
        )}
      </button>

      {/* Chat panel */}
      <section
        aria-label="SheCares AI health companion"
        aria-hidden={!open}
        className={`sc-glass-strong fixed z-[97] flex flex-col overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${panelSizeClasses} ${
          open ? 'visible opacity-100' : 'invisible opacity-0 pointer-events-none translate-y-4 scale-[0.97]'
        }`}
      >
        {/* Header */}
        <div
          className="flex shrink-0 items-center gap-3 border-b border-[var(--edge-hairline)] px-4 py-3.5"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,122,156,0.16), rgba(94,234,212,0.12))',
          }}
        >
          <div
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white"
            style={{
              background: 'radial-gradient(circle at 32% 26%, #ffc2d1, #ff4d79 66%)',
              boxShadow: '0 8px 20px -10px var(--glow)',
            }}
          >
            <Sparkles className="h-[17px] w-[17px]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display truncate text-sm font-bold text-[var(--text)]">
              SheCares AI
            </h2>
            <p className="text-[0.7rem] font-semibold text-[var(--secondary)]">
              {t('chat.subtitle')}
            </p>
          </div>
          <div className="flex-1" />
          <button
            type="button"
            onClick={handleReset}
            aria-label="Start new conversation"
            title="New conversation"
            className="sc-icon-btn h-8 w-8"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Restore chat size' : 'Expand chat'}
            className="sc-icon-btn h-8 w-8"
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="sc-icon-btn h-8 w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Message stream */}
        <div ref={bodyRef} className="flex-1 space-y-3.5 overflow-y-auto px-4 py-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isThinking = msg.streaming && msg.text.length === 0;
            return (
              <div
                key={msg.id}
                className={`sc-msg-in flex max-w-[92%] gap-2.5 ${
                  isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[0.65rem] font-extrabold text-white"
                  style={{
                    background: isUser
                      ? 'linear-gradient(135deg, var(--secondary-2), var(--secondary))'
                      : 'radial-gradient(circle at 32% 26%, #ffc2d1, #ff4d79 68%)',
                  }}
                >
                  {isUser ? t('chat.you') : 'AI'}
                </div>

                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-[0.86rem] leading-relaxed ${
                    isUser
                      ? 'rounded-br-md bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-white'
                      : msg.error
                        ? 'rounded-bl-md border border-rose-500/35 bg-rose-500/10 text-[var(--text)]'
                        : 'rounded-bl-md border border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--text)]'
                  }`}
                >
                  {isThinking ? (
                    <div className="flex items-center gap-2.5 py-1" aria-label="SheCares AI is typing">
                      <div className="sc-aur relative h-5 w-12">
                        <span />
                        <span />
                        <span />
                      </div>
                      <div className="sc-typing-dots flex gap-1">
                        <i />
                        <i />
                        <i />
                      </div>
                    </div>
                  ) : isUser ? (
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                  ) : (
                    <div className="break-words">
                      {renderFormattedText(msg.text)}
                      {msg.streaming && <span className="sc-cursor" aria-hidden="true" />}
                      {msg.error && msg.retryPrompt && (
                        <button
                          type="button"
                          onClick={() => handleRetry(msg.id, msg.retryPrompt!)}
                          className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--primary)] px-3 py-1 text-xs font-bold text-[var(--primary)] transition-colors hover:bg-[var(--primary)] hover:text-white"
                        >
                          <RotateCcw className="h-3 w-3" />
                          {t('chat.retry')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Emergency warning banner */}
        {emergencyBanner && (
          <div
            role="alert"
            className="mx-4 mb-2.5 rounded-2xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5"
          >
            <p className="font-display flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-400">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {t('chat.urgentTitle')}
            </p>
            <p className="mt-1 text-[0.73rem] leading-snug text-[var(--muted)]">
              {t('chat.urgentDesc')}
            </p>
          </div>
        )}

        {/* Handoff button */}
        {canHandoff && (
          <button
            type="button"
            onClick={handleHandoff}
            disabled={summarizing}
            className="mx-4 mb-2.5 flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[var(--secondary)]/40 bg-[var(--secondary)]/12 px-3 py-2.5 text-xs font-bold text-[var(--secondary)] transition-colors hover:bg-[var(--secondary)]/20 disabled:opacity-60"
          >
            {summarizing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {t('chat.preparing')}
              </>
            ) : (
              <>
                <CalendarHeart className="h-3.5 w-3.5" />
                {t('chat.handoff')}
              </>
            )}
          </button>
        )}

        {/* Quick prompt chips (shown before first few turns or when space allows) */}
        {userMessages.length === 0 && (
          <div className="flex flex-wrap gap-1.5 px-4 pb-2.5">
            {(['chat.chip1', 'chat.chip2', 'chat.chip3', 'chat.chip4', 'chat.chip5'] as const).map((chipKey) => {
              const chip = t(chipKey);
              return (
                <button
                  key={chipKey}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessage(chip)}
                  className="cursor-pointer whitespace-nowrap rounded-full border border-[var(--edge-2)] bg-[var(--chip)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] transition-all hover:-translate-y-0.5 hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:opacity-50"
                >
                  {chip}
                </button>
              );
            })}
          </div>
        )}

        {voiceHint && (
          <p className="px-4 pb-1.5 text-[0.72rem] text-[var(--muted)]">{voiceHint}</p>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="flex shrink-0 items-center gap-2 border-t border-[var(--edge-hairline)] bg-[var(--glass)] px-3.5 py-3"
        >
          <button
            type="button"
            onClick={handleVoiceToggle}
            aria-label={recording ? 'Stop voice input' : 'Start voice input'}
            title={recording ? 'Listening…' : 'Voice input'}
            className={`grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border transition-all ${
              recording
                ? 'border-transparent bg-gradient-to-br from-red-500 to-red-700 text-white'
                : 'border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--muted)] hover:border-[var(--primary)] hover:text-[var(--primary)]'
            }`}
          >
            <Mic className="h-4 w-4" />
          </button>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('chat.placeholder')}
            autoComplete="off"
            disabled={isSending}
            className="min-w-0 flex-1 rounded-full border border-[var(--edge-hairline)] bg-[var(--chip)] px-4 py-2.5 text-sm text-[var(--text)] outline-none transition-all placeholder:text-[var(--muted)]/80 focus:border-[var(--primary)] focus:bg-[var(--glass-2)] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Send message"
            className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-white shadow-[0_10px_22px_-12px_var(--glow)] transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </section>
    </>
  );
}
