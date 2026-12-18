import { useEffect, useMemo, useState } from 'react';
import {
  BookHeart,
  Brain,
  Check,
  Download,
  Heart,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Wind,
} from 'lucide-react';
import { toIsoDate } from '../../data/shecares';
import { useLanguage } from '../../i18n/LanguageContext';
import { SubTabBar } from './SubTabBar';
import {
  BoundaryScriptsPanel,
  GratitudePanel,
  MentalLifeStagesPanel,
  PmrAndSoundscapePanel,
  SleepStressCbtPanel,
  useMentalExtra,
} from './MentalExtras';

type MentalSubTab = 'breathe' | 'journal' | 'sleep' | 'habits' | 'stages';

const MENTAL_TABS = [
  { id: 'breathe', labelKey: 'sub.mental.breathe' },
  { id: 'journal', labelKey: 'sub.mental.journal' },
  { id: 'sleep', labelKey: 'sub.mental.sleep' },
  { id: 'habits', labelKey: 'sub.mental.habits' },
  { id: 'stages', labelKey: 'sub.mental.stages' },
] as const;

interface MentalWellnessModuleProps {
  onAskAi: (prompt: string) => void;
}

interface JournalEntry {
  id: string;
  dateLabel: string;
  emotions: string[];
  prompt: string;
  text: string;
}

interface MentalStorage {
  journal: JournalEntry[];
  favorites: string[];
  habitsDate: string;
  habitsDone: Record<string, boolean>;
}

const STORAGE_KEY = 'shecares-mental-v1';

interface BreathPhase {
  cue: 'Inhale' | 'Hold' | 'Exhale';
  seconds: number;
  scale: number;
}

const BREATH_PATTERNS: Record<'calm' | 'box' | 'relax', { label: string; desc: string; phases: BreathPhase[] }> = {
  calm: {
    label: '4-7-8 Calm',
    desc: 'Settles racing thoughts & prepares for rest',
    phases: [
      { cue: 'Inhale', seconds: 4, scale: 1.14 },
      { cue: 'Hold', seconds: 7, scale: 1.14 },
      { cue: 'Exhale', seconds: 8, scale: 0.72 },
    ],
  },
  box: {
    label: 'Box 4-4-4-4',
    desc: 'Steadies focus during busy moments',
    phases: [
      { cue: 'Inhale', seconds: 4, scale: 1.14 },
      { cue: 'Hold', seconds: 4, scale: 1.14 },
      { cue: 'Exhale', seconds: 4, scale: 0.72 },
      { cue: 'Hold', seconds: 4, scale: 0.72 },
    ],
  },
  relax: {
    label: 'Relax 4-6',
    desc: 'Gentle extended exhale for quick relief',
    phases: [
      { cue: 'Inhale', seconds: 4, scale: 1.12 },
      { cue: 'Exhale', seconds: 6, scale: 0.72 },
    ],
  },
};

const GROUNDING_STEPS = [
  { id: 'see', count: 5, sense: 'See', prompt: 'Name 5 quiet details around you.' },
  { id: 'touch', count: 4, sense: 'Touch', prompt: 'Notice 4 textures you can physically feel.' },
  { id: 'hear', count: 3, sense: 'Hear', prompt: 'Listen for 3 distinct sounds, near or far.' },
  { id: 'smell', count: 2, sense: 'Smell', prompt: 'Catch 2 subtle scents in the air.' },
  { id: 'taste', count: 1, sense: 'Taste', prompt: 'Focus on 1 taste or take a slow sip of water.' },
];

const EMOTIONS = ['Calm', 'Grateful', 'Hopeful', 'Anxious', 'Overwhelmed', 'Tired', 'Irritable', 'Low'];

const PROMPTS = [
  'What boundary would protect my energy most today?',
  'What is one thing my body handled for me this week that I can thank it for?',
  'Which worry can I set down until tomorrow morning?',
  'What would I tell a close friend carrying what I am carrying right now?',
  'Where did I feel even a brief moment of relief or warmth today?',
  'What is one small, non-negotiable act of rest I can claim tonight?',
  'Which expectation feels heavier than it needs to be right now?',
  'Who makes me feel genuinely heard, and can I send them a quick note?',
];

const AFFIRMATIONS = [
  'My worth is not measured by how much I hold together for everyone else.',
  'Rest is productive care, not something I have to earn by burning out.',
  'I can move through today gently and still make meaningful progress.',
  'My body deserves patience, nourishment, and kindness in every season.',
  'It is okay to pause, say no, and protect my peace without guilt.',
  'Hard feelings are visitors; they do not define who I am.',
  'I trust myself to take the very next small step.',
  'Asking for support is a quiet form of strength.',
  'I am allowed to outgrow habits that no longer feel supportive.',
  'Today, doing what is realistic is more than enough.',
];

const MICRO_HABITS = [
  { id: 'sun', label: '10 minutes of morning sunlight' },
  { id: 'screen', label: '15-minute screen-free break' },
  { id: 'stretch', label: 'Gentle neck, shoulder & hip stretch' },
  { id: 'friend', label: 'Message or call someone supportive' },
  { id: 'rest', label: '20 minutes of quiet, guilt-free rest' },
];

function loadInitial(): MentalStorage {
  const today = toIsoDate(new Date());
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MentalStorage>;
      const sameDay = parsed.habitsDate === today;
      return {
        journal: Array.isArray(parsed.journal) ? parsed.journal.slice(0, 30) : [],
        favorites: Array.isArray(parsed.favorites)
          ? parsed.favorites.filter((f): f is string => typeof f === 'string').slice(0, 15)
          : [],
        habitsDate: today,
        habitsDone: sameDay && parsed.habitsDone && typeof parsed.habitsDone === 'object' ? parsed.habitsDone : {},
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { journal: [], favorites: [], habitsDate: today, habitsDone: {} };
}

export function MentalWellnessModule({ onAskAi }: MentalWellnessModuleProps) {
  const { t } = useLanguage();
  const [subTab, setSubTab] = useState<MentalSubTab>('breathe');
  const [data, setData] = useState<MentalStorage>(loadInitial);
  const [mentalExtra, setMentalExtra] = useMentalExtra();

  // Breathing pacer state
  const [patternKey, setPatternKey] = useState<'calm' | 'box' | 'relax'>('calm');
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(BREATH_PATTERNS.calm.phases[0].seconds);
  const [cycles, setCycles] = useState(0);

  // Grounding state
  const [grounded, setGrounded] = useState<Record<string, boolean>>({});

  // Journal state
  const [selectedEmotions, setSelectedEmotions] = useState<string[]>([]);
  const [promptIdx, setPromptIdx] = useState(0);
  const [draft, setDraft] = useState('');
  const [journalQuery, setJournalQuery] = useState('');
  const [journalEmotion, setJournalEmotion] = useState('All');

  // Custom gentle habit input
  const [customHabitInput, setCustomHabitInput] = useState('');

  // Affirmation state
  const [affirmIdx, setAffirmIdx] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }, [data]);

  const pattern = BREATH_PATTERNS[patternKey];
  const currentPhase = pattern.phases[phaseIdx] ?? pattern.phases[0];

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIdx((pIdx) => {
          const nextIdx = (pIdx + 1) % pattern.phases.length;
          if (nextIdx === 0) setCycles((c) => c + 1);
          return nextIdx;
        });
        const nextPhase = pattern.phases[(phaseIdx + 1) % pattern.phases.length];
        return nextPhase.seconds;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, pattern.phases, phaseIdx]);

  const switchPattern = (key: 'calm' | 'box' | 'relax') => {
    setPatternKey(key);
    setRunning(false);
    setPhaseIdx(0);
    setSecondsLeft(BREATH_PATTERNS[key].phases[0].seconds);
    setCycles(0);
  };

  const resetBreathing = () => {
    setRunning(false);
    setPhaseIdx(0);
    setSecondsLeft(pattern.phases[0].seconds);
    setCycles(0);
  };

  const toggleEmotion = (emo: string) => {
    setSelectedEmotions((prev) =>
      prev.includes(emo) ? prev.filter((e) => e !== emo) : [...prev, emo],
    );
  };

  const saveJournalEntry = () => {
    const text = draft.trim();
    if (!text && selectedEmotions.length === 0) return;
    const entry: JournalEntry = {
      id: `je-${Date.now()}`,
      dateLabel: new Date().toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      emotions: selectedEmotions,
      prompt: PROMPTS[promptIdx],
      text: text || `Checked in feeling ${selectedEmotions.join(', ').toLowerCase()}.`,
    };
    setData((prev) => ({ ...prev, journal: [entry, ...prev.journal].slice(0, 30) }));
    setDraft('');
    setSelectedEmotions([]);
    setPromptIdx((i) => (i + 1) % PROMPTS.length);
  };

  const deleteJournalEntry = (id: string) => {
    setData((prev) => ({ ...prev, journal: prev.journal.filter((j) => j.id !== id) }));
  };

  const currentAffirmation = AFFIRMATIONS[affirmIdx];
  const isFav = data.favorites.includes(currentAffirmation);

  const toggleFavorite = (text: string) => {
    setData((prev) => ({
      ...prev,
      favorites: prev.favorites.includes(text)
        ? prev.favorites.filter((f) => f !== text)
        : [text, ...prev.favorites].slice(0, 15),
    }));
  };

  const toggleHabit = (id: string) => {
    setData((prev) => ({
      ...prev,
      habitsDone: { ...prev.habitsDone, [id]: !prev.habitsDone[id] },
    }));
  };

  const allHabits = useMemo(
    () => [
      ...MICRO_HABITS.map((h) => ({ ...h, custom: false })),
      ...mentalExtra.customHabits.map((h) => ({ ...h, custom: true })),
    ],
    [mentalExtra.customHabits],
  );

  const addCustomHabit = () => {
    const label = customHabitInput.trim();
    if (!label) return;
    setMentalExtra((p) => ({
      ...p,
      customHabits: [...p.customHabits, { id: `ch-${Date.now()}`, label: label.slice(0, 90) }].slice(0, 15),
    }));
    setCustomHabitInput('');
  };

  const filteredJournal = useMemo(() => {
    const q = journalQuery.trim().toLowerCase();
    return data.journal.filter((entry) => {
      if (journalEmotion !== 'All' && !entry.emotions.includes(journalEmotion)) return false;
      if (!q) return true;
      return entry.text.toLowerCase().includes(q) || entry.prompt.toLowerCase().includes(q);
    });
  }, [data.journal, journalQuery, journalEmotion]);

  const exportJournalTxt = () => {
    const content = data.journal
      .map(
        (e) =>
          `[${e.dateLabel}]${e.emotions.length ? ` (${e.emotions.join(', ')})` : ''}\nPrompt: ${e.prompt}\n${e.text}\n`,
      )
      .join('\n---\n\n');
    const blob = new Blob([content || 'No journal entries yet.'], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shecares-journal-${toIsoDate(new Date())}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const completedGroundCount = Object.values(grounded).filter(Boolean).length;
  const totalGroundSlots = 15;
  const habitsDoneCount = allHabits.filter((h) => Boolean(data.habitsDone[h.id])).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)] sm:text-2xl">
            <Brain className="h-6 w-6 text-[var(--primary)]" />
            {t('pillar.mental.title')}
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t('pillar.mental.desc')}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onAskAi(
              selectedEmotions.length > 0
                ? `I'm feeling ${selectedEmotions.join(', ').toLowerCase()} today. Can you offer a gentle, grounding check-in and 2 practical next steps?`
                : 'I would like a brief, gentle mental wellness check-in to decompress from a busy day.',
            )
          }
          className="sc-btn sc-btn-primary sc-btn-sm"
        >
          <Sparkles className="h-4 w-4" />
          Talk through my mood with AI
        </button>
      </div>

      <SubTabBar
        items={MENTAL_TABS}
        active={subTab}
        onChange={setSubTab}
        ariaLabel="Mental wellness sections"
      />

      {subTab === 'breathe' && (
        <div className="space-y-5">
      {/* Breathing Pacer + 5-4-3-2-1 Grounding */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Breathing Pacer */}
        <div className="flex flex-col items-center rounded-3xl border border-[var(--edge-2)] bg-[var(--glass-2)] p-6 text-center">
          <div className="mb-3 flex w-full items-center justify-between gap-2">
            <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <Wind className="h-[18px] w-[18px] text-[var(--secondary)]" />
              Guided Breathing
            </h4>
            <span className="text-xs font-bold text-[var(--muted)] tabular-nums">
              {cycles} {cycles === 1 ? 'cycle' : 'cycles'}
            </span>
          </div>

          <div className="mb-2 flex flex-wrap justify-center gap-1.5">
            {(Object.keys(BREATH_PATTERNS) as Array<'calm' | 'box' | 'relax'>).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => switchPattern(key)}
                className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                  patternKey === key
                    ? 'border-transparent bg-[var(--secondary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {BREATH_PATTERNS[key].label}
              </button>
            ))}
          </div>
          <p className="mb-5 text-xs text-[var(--muted)]">{pattern.desc}</p>

          <div className="relative my-2 grid h-48 w-48 place-items-center">
            <div
              aria-hidden="true"
              className="absolute inset-4 rounded-full opacity-30 transition-transform ease-in-out"
              style={{
                background: 'radial-gradient(circle, var(--primary-2), var(--secondary))',
                transform: `scale(${running ? currentPhase.scale * 1.08 : 0.9})`,
                transitionDuration: `${running ? currentPhase.seconds : 0.5}s`,
              }}
            />
            <div
              className="relative grid h-36 w-36 place-items-center rounded-full border border-[var(--edge-2)] text-white shadow-[0_18px_44px_-18px_var(--glow)] transition-transform ease-in-out"
              style={{
                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                transform: `scale(${running ? currentPhase.scale : 0.9})`,
                transitionDuration: `${running ? currentPhase.seconds : 0.5}s`,
              }}
            >
              <div>
                <p className="font-display text-lg font-extrabold">
                  {running ? currentPhase.cue : 'Ready'}
                </p>
                <p className="font-display text-2xl font-extrabold tabular-nums">
                  {running ? `${secondsLeft}s` : pattern.label.split(' ')[1]}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="sc-btn sc-btn-primary sc-btn-sm min-w-[130px]"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  {cycles > 0 || phaseIdx > 0 ? 'Resume' : 'Start'}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={resetBreathing}
              aria-label="Reset breathing exercise"
              className="sc-icon-btn h-10 w-10"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 5-4-3-2-1 Grounding */}
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-base font-bold text-[var(--text)]">
                5-4-3-2-1 Grounding
              </h4>
              <p className="text-xs text-[var(--muted)] tabular-nums">
                {completedGroundCount} of {totalGroundSlots} noticed
              </p>
            </div>
            {completedGroundCount > 0 && (
              <button
                type="button"
                onClick={() => setGrounded({})}
                className="cursor-pointer text-xs font-bold text-[var(--primary)] hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {GROUNDING_STEPS.map((step) => (
              <div
                key={step.id}
                className="rounded-2xl bg-[var(--glass-2)] px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-xs font-extrabold text-[var(--text)]">
                      <span className="mr-1.5 text-[var(--primary)] tabular-nums">{step.count}</span>
                      {step.sense}
                    </p>
                    <p className="text-xs text-[var(--muted)]">{step.prompt}</p>
                  </div>
                  <div className="flex gap-1.5">
                    {Array.from({ length: step.count }).map((_, i) => {
                      const key = `${step.id}-${i}`;
                      const done = Boolean(grounded[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            setGrounded((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          aria-pressed={done}
                          aria-label={`${step.sense} item ${i + 1}`}
                          className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full border text-xs font-bold transition-colors ${
                            done
                              ? 'border-transparent bg-[var(--secondary)] text-white'
                              : 'border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--muted)] hover:border-[var(--secondary)]'
                          }`}
                        >
                          {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {completedGroundCount === totalGroundSlots && (
            <p className="mt-3 text-center text-xs font-bold text-emerald-600 dark:text-emerald-400">
              Beautifully done. Take one slow breath and notice how your shoulders feel.
            </p>
          )}
        </div>
      </div>
          <PmrAndSoundscapePanel />
        </div>
      )}

      {subTab === 'journal' && (
      /* Private Journal + Gratitude */
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_1fr]">
        {/* Private Journal */}
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <BookHeart className="h-[18px] w-[18px] text-[var(--primary)]" />
              Private Journal
            </h4>
            <span className="text-[0.7rem] font-semibold text-[var(--muted)]">
              Stored only in this browser
            </span>
          </div>

          <p className="mb-1.5 text-xs font-bold text-[var(--muted)]">How are you feeling?</p>
          <div className="mb-4 flex flex-wrap gap-1.5">
            {EMOTIONS.map((emo) => {
              const active = selectedEmotions.includes(emo);
              return (
                <button
                  key={emo}
                  type="button"
                  onClick={() => toggleEmotion(emo)}
                  aria-pressed={active}
                  className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-transparent bg-[var(--primary)] text-white'
                      : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)] hover:border-[var(--primary)] hover:text-[var(--text)]'
                  }`}
                >
                  {emo}
                </button>
              );
            })}
          </div>

          <div className="mb-2 flex items-start justify-between gap-2 rounded-2xl bg-[var(--glass-2)] px-3.5 py-2.5 text-xs">
            <p className="italic text-[var(--text)]">&ldquo;{PROMPTS[promptIdx]}&rdquo;</p>
            <button
              type="button"
              onClick={() => setPromptIdx((i) => (i + 1) % PROMPTS.length)}
              aria-label="Next reflection prompt"
              className="shrink-0 cursor-pointer text-[var(--primary)] hover:rotate-90 transition-transform"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <textarea
            rows={4}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write freely — no one else can see this…"
            className="sc-input resize-y bg-[var(--glass-2)]"
          />

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={saveJournalEntry}
              disabled={!draft.trim() && selectedEmotions.length === 0}
              className="sc-btn sc-btn-primary sc-btn-sm disabled:opacity-45"
            >
              Save Entry
            </button>
          </div>

          {data.journal.length > 0 && (
            <div className="mt-5 border-t border-[var(--edge-hairline)] pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[var(--muted)]">
                  Past entries ({filteredJournal.length}/{data.journal.length})
                </p>
                <button
                  type="button"
                  onClick={exportJournalTxt}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[var(--secondary)] hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export .txt
                </button>
              </div>
              <div className="mb-2.5 flex flex-wrap gap-2">
                <input
                  type="search"
                  value={journalQuery}
                  onChange={(e) => setJournalQuery(e.target.value)}
                  placeholder="Search entries…"
                  className="sc-input min-w-[140px] flex-1 bg-[var(--glass-2)] py-1.5 text-xs"
                />
                <select
                  value={journalEmotion}
                  onChange={(e) => setJournalEmotion(e.target.value)}
                  aria-label="Filter journal by emotion"
                  className="sc-input w-36 bg-[var(--glass-2)] py-1.5 text-xs"
                >
                  <option value="All">All moods</option>
                  {EMOTIONS.map((e) => (
                    <option key={e} value={e}>{e}</option>
                  ))}
                </select>
              </div>
              <div className="max-h-[220px] space-y-2.5 overflow-y-auto pr-1">
                {filteredJournal.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-2xl bg-[var(--glass-2)] p-3.5 text-xs"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--muted)]">{entry.dateLabel}</span>
                      <button
                        type="button"
                        onClick={() => deleteJournalEntry(entry.id)}
                        aria-label="Delete journal entry"
                        className="cursor-pointer text-[var(--muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {entry.emotions.length > 0 && (
                      <p className="mb-1 font-bold text-[var(--primary)]">
                        {entry.emotions.join(' · ')}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap leading-relaxed text-[var(--text)]">
                      {entry.text}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>

        <GratitudePanel />
      </div>
      )}

      {subTab === 'sleep' && <SleepStressCbtPanel todayIso={toIsoDate(new Date())} />}

      {subTab === 'habits' && (
        <div className="space-y-5">
        {/* Affirmation & Daily Micro-Habits */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div
            className="rounded-3xl border border-[var(--edge-2)] p-5"
            style={{
              background:
                'linear-gradient(145deg, rgba(255,122,156,0.14), rgba(94,234,212,0.12))',
            }}
          >
            <p className="text-xs font-bold text-[var(--primary)]">Daily affirmation</p>
            <blockquote className="font-display my-3 text-lg leading-snug font-bold text-[var(--text)]">
              &ldquo;{currentAffirmation}&rdquo;
            </blockquote>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAffirmIdx((i) => (i + 1) % AFFIRMATIONS.length)}
                className="sc-btn sc-btn-ghost sc-btn-sm"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Next
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(currentAffirmation)}
                aria-pressed={isFav}
                className={`sc-btn sc-btn-sm ${
                  isFav ? 'sc-btn-primary' : 'sc-btn-ghost'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                {isFav ? 'Saved' : 'Save'}
              </button>
            </div>

            {data.favorites.length > 0 && (
              <div className="mt-4 border-t border-[var(--edge-hairline)] pt-3">
                <p className="mb-1.5 text-[0.72rem] font-bold text-[var(--muted)]">
                  Saved favorites
                </p>
                <ul className="space-y-1.5 text-xs">
                  {data.favorites.map((fav) => (
                    <li
                      key={fav}
                      className="flex items-start justify-between gap-2 rounded-xl bg-[var(--glass-2)] px-3 py-2 text-[var(--text)]"
                    >
                      <span>{fav}</span>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(fav)}
                        aria-label="Remove favorite"
                        className="mt-0.5 shrink-0 cursor-pointer text-[var(--muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-[var(--text)]">
                Today&apos;s Gentle Habits
              </h4>
              <span className="text-xs font-bold text-[var(--secondary)] tabular-nums">
                {habitsDoneCount}/{allHabits.length}
                {habitsDoneCount === allHabits.length && allHabits.length > 0 ? ' · All done!' : ''}
              </span>
            </div>
            <ul className="space-y-2">
              {allHabits.map((habit) => {
                const done = Boolean(data.habitsDone[habit.id]);
                return (
                  <li key={habit.id} className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--glass-2)] px-3.5 py-2.5 text-xs">
                    <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => toggleHabit(habit.id)}
                        className="h-4 w-4 accent-[var(--secondary)]"
                      />
                      <span className={done ? 'text-[var(--muted)] line-through' : 'font-medium text-[var(--text)]'}>
                        {habit.label}
                      </span>
                    </label>
                    {habit.custom && (
                      <button
                        type="button"
                        onClick={() =>
                          setMentalExtra((p) => ({
                            ...p,
                            customHabits: p.customHabits.filter((h) => h.id !== habit.id),
                          }))
                        }
                        aria-label="Remove habit"
                        className="cursor-pointer text-[var(--muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addCustomHabit();
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                value={customHabitInput}
                onChange={(e) => setCustomHabitInput(e.target.value)}
                placeholder="Add your own gentle habit…"
                className="sc-input flex-1 bg-[var(--glass-2)] py-2 text-xs"
              />
              <button type="submit" className="sc-btn sc-btn-ghost sc-btn-sm">
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>
        </div>
          <BoundaryScriptsPanel />
        </div>
      )}

      {subTab === 'stages' && <MentalLifeStagesPanel />}
    </div>
  );
}
