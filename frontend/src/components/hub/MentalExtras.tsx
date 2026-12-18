import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BOUNDARY_SCRIPTS,
  BURNOUT_QUESTIONS,
  MENTAL_LIFE_STAGES,
  PMR_STEPS,
} from '../../data/hubDetails';
import { HELPLINES, toIsoDate } from '../../data/shecares';

const EXTRA_KEY = 'shecares-mental-extra-v1';

interface GratitudeEntry {
  id: string;
  date: string;
  items: string[];
}

interface SleepMoodEntry {
  date: string;
  hours: number;
  mood: number;
}

interface CbtEntry {
  id: string;
  date: string;
  situation: string;
  thought: string;
  reframe: string;
}

interface MentalExtraStorage {
  gratitude: GratitudeEntry[];
  sleepLog: SleepMoodEntry[];
  windDown: Record<string, boolean>;
  cbt: CbtEntry[];
  customHabits: Array<{ id: string; label: string }>;
}

const WIND_DOWN = [
  { id: 'wd-1', label: 'Dim bright overhead lights 45 min before bed' },
  { id: 'wd-2', label: 'Park phone outside reach / silent mode' },
  { id: 'wd-3', label: 'Write tomorrow’s #1 priority so your mind can let go' },
  { id: 'wd-4', label: 'Sip warm water or caffeine-free chamomile/haldi milk' },
  { id: 'wd-5', label: 'Cool, comfortable room & 3 slow belly breaths' },
];

const DEFAULT_EXTRA: MentalExtraStorage = {
  gratitude: [],
  sleepLog: [],
  windDown: {},
  cbt: [],
  customHabits: [],
};

function loadExtra(): MentalExtraStorage {
  try {
    const raw = localStorage.getItem(EXTRA_KEY);
    if (!raw) return DEFAULT_EXTRA;
    const p = JSON.parse(raw) as Partial<MentalExtraStorage>;
    return {
      gratitude: Array.isArray(p.gratitude) ? p.gratitude.slice(0, 30) : [],
      sleepLog: Array.isArray(p.sleepLog) ? p.sleepLog.slice(0, 14) : [],
      windDown: p.windDown && typeof p.windDown === 'object' ? p.windDown : {},
      cbt: Array.isArray(p.cbt) ? p.cbt.slice(0, 25) : [],
      customHabits: Array.isArray(p.customHabits) ? p.customHabits.slice(0, 15) : [],
    };
  } catch {
    return DEFAULT_EXTRA;
  }
}

export function useMentalExtra() {
  const [extra, setExtra] = useState<MentalExtraStorage>(loadExtra);
  useEffect(() => {
    try {
      localStorage.setItem(EXTRA_KEY, JSON.stringify(extra));
    } catch {
      // Ignore storage errors
    }
  }, [extra]);
  return [extra, setExtra] as const;
}

type SoundId = 'rain' | 'pink' | 'drone' | 'ocean';
const SOUNDS: Array<{ id: SoundId; label: string; desc: string }> = [
  { id: 'rain', label: 'Soft Rain', desc: 'Filtered gentle rainfall' },
  { id: 'pink', label: 'Pink Noise', desc: 'Warm, steady focus hush' },
  { id: 'drone', label: 'Warm Drone', desc: 'Low soothing harmonic hum' },
  { id: 'ocean', label: 'Ocean Waves', desc: 'Slow rising & falling tide' },
];

export function PmrAndSoundscapePanel() {
  // PMR timer
  const [pmrRunning, setPmrRunning] = useState(false);
  const [pmrIdx, setPmrIdx] = useState(0);
  const [pmrSec, setPmrSec] = useState(PMR_STEPS[0].seconds);

  useEffect(() => {
    if (!pmrRunning) return;
    const id = window.setInterval(() => {
      setPmrSec((prev) => {
        if (prev > 1) return prev - 1;
        setPmrIdx((idx) => {
          const next = idx + 1;
          if (next >= PMR_STEPS.length) {
            setPmrRunning(false);
            return 0;
          }
          return next;
        });
        const nextIdx = pmrIdx + 1 < PMR_STEPS.length ? pmrIdx + 1 : 0;
        return PMR_STEPS[nextIdx].seconds;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pmrRunning, pmrIdx]);

  const step = PMR_STEPS[pmrIdx] ?? PMR_STEPS[0];
  const isTensing = pmrSec > step.seconds - 4 && pmrIdx < PMR_STEPS.length - 1;

  // Soundscape Web Audio synthesizer
  const [activeSound, setActiveSound] = useState<SoundId | null>(null);
  const [volume, setVolume] = useState(0.25);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  const stopSound = () => {
    if (ctxRef.current) {
      void ctxRef.current.close();
      ctxRef.current = null;
      masterGainRef.current = null;
    }
    setActiveSound(null);
  };

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        void ctxRef.current.close();
        ctxRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (masterGainRef.current && ctxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(volume, ctxRef.current.currentTime, 0.08);
    }
  }, [volume]);

  const startSound = (id: SoundId) => {
    if (activeSound === id) {
      stopSound();
      return;
    }
    stopSound();
    try {
      const WinAudio =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!WinAudio) return;
      const ctx = new WinAudio();
      const master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
      ctxRef.current = ctx;
      masterGainRef.current = master;

      if (id === 'drone') {
        [130.81, 196.0, 261.63].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          g.gain.value = i === 0 ? 0.28 : i === 1 ? 0.14 : 0.08;
          osc.connect(g);
          g.connect(master);
          osc.start();
        });
      } else {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2 + white * 0.18) * 0.5;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = id === 'rain' ? 'bandpass' : 'lowpass';
        filter.frequency.value = id === 'rain' ? 1100 : id === 'ocean' ? 420 : 850;
        filter.Q.value = id === 'rain' ? 0.6 : 0.7;
        noise.connect(filter);

        if (id === 'ocean') {
          const waveGain = ctx.createGain();
          waveGain.gain.value = 0.55;
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.frequency.value = 0.12;
          lfoGain.gain.value = 0.35;
          lfo.connect(lfoGain);
          lfoGain.connect(waveGain.gain);
          filter.connect(waveGain);
          waveGain.connect(master);
          lfo.start();
        } else {
          filter.connect(master);
        }
        noise.start();
      }
      setActiveSound(id);
    } catch {
      stopSound();
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* PMR */}
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h4 className="font-display text-base font-bold text-[var(--text)]">
            Progressive Muscle Relaxation
          </h4>
          <span className="text-xs font-bold text-[var(--muted)] tabular-nums">
            {pmrIdx + 1}/{PMR_STEPS.length}
          </span>
        </div>
        <div className="mb-4 rounded-2xl bg-[var(--glass-2)] p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-sm font-extrabold text-[var(--primary)]">{step.group}</p>
            <span className="font-display text-lg font-extrabold text-[var(--text)] tabular-nums">
              {pmrSec}s
            </span>
          </div>
          <p className="mt-1 text-xs font-bold text-[var(--secondary)]">
            {pmrRunning ? (isTensing ? 'Gently tense…' : 'Release & soften…') : 'Ready'}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text)]">
            {pmrRunning && isTensing ? step.tense : step.relax}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPmrRunning((r) => !r)}
            className="sc-btn sc-btn-primary sc-btn-sm flex-1"
          >
            {pmrRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {pmrRunning ? 'Pause' : 'Start Guided PMR'}
          </button>
          <button
            type="button"
            onClick={() => {
              setPmrRunning(false);
              setPmrIdx(0);
              setPmrSec(PMR_STEPS[0].seconds);
            }}
            aria-label="Reset PMR"
            className="sc-icon-btn h-10 w-10"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Soundscapes */}
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
            {activeSound ? <Volume2 className="h-4 w-4 text-[var(--secondary)]" /> : <VolumeX className="h-4 w-4 text-[var(--muted)]" />}
            Calm Soundscapes
          </h4>
          {activeSound && (
            <button type="button" onClick={stopSound} className="cursor-pointer text-xs font-bold text-rose-600 hover:underline dark:text-rose-400">
              Stop
            </button>
          )}
        </div>
        <div className="mb-4 grid grid-cols-2 gap-2">
          {SOUNDS.map((s) => {
            const on = activeSound === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => startSound(s.id)}
                aria-pressed={on}
                className={`cursor-pointer rounded-2xl border px-3 py-2.5 text-left text-xs transition-colors ${
                  on
                    ? 'border-transparent bg-[var(--secondary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--text)] hover:border-[var(--secondary)]'
                }`}
              >
                <p className="font-display font-bold">{s.label}</p>
                <p className={`text-[0.68rem] ${on ? 'text-white/85' : 'text-[var(--muted)]'}`}>{s.desc}</p>
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-3 text-xs text-[var(--muted)]">
          <span className="font-semibold">Volume</span>
          <input
            type="range"
            min={0.02}
            max={0.6}
            step={0.02}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="sc-range flex-1"
            style={{ ['--pct' as string]: `${Math.round(((volume - 0.02) / 0.58) * 100)}%` }}
          />
          <span className="w-8 text-right font-bold text-[var(--text)] tabular-nums">
            {Math.round((volume / 0.6) * 100)}%
          </span>
        </label>
      </div>
    </div>
  );
}

export function GratitudePanel() {
  const [extra, setExtra] = useMentalExtra();
  const [g1, setG1] = useState('');
  const [g2, setG2] = useState('');
  const [g3, setG3] = useState('');

  const save = () => {
    const items = [g1, g2, g3].map((s) => s.trim()).filter(Boolean);
    if (items.length === 0) return;
    setExtra((p) => ({
      ...p,
      gratitude: [{ id: `gr-${Date.now()}`, date: toIsoDate(new Date()), items }, ...p.gratitude].slice(0, 30),
    }));
    setG1('');
    setG2('');
    setG3('');
  };

  return (
    <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
      <h4 className="font-display mb-1 flex items-center gap-2 text-base font-bold text-[var(--text)]">
        <Sparkles className="h-4 w-4 text-[var(--secondary)]" />
        3 Good Things · Gratitude Log
      </h4>
      <p className="mb-3 text-xs text-[var(--muted)]">
        Even tiny moments count—a warm cup of chai, a laugh, or getting through a tough call.
      </p>
      <div className="space-y-2">
        {[
          [g1, setG1, '1. One small bright spot today…'],
          [g2, setG2, '2. Someone or something that helped…'],
          [g3, setG3, '3. One kind thing you did for yourself…'],
        ].map(([val, setter, ph], idx) => (
          <input
            key={idx}
            type="text"
            value={val as string}
            onChange={(e) => (setter as (v: string) => void)(e.target.value.slice(0, 140))}
            placeholder={ph as string}
            className="sc-input bg-[var(--glass-2)] py-2 text-xs"
          />
        ))}
      </div>
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={save}
          disabled={!g1.trim() && !g2.trim() && !g3.trim()}
          className="sc-btn sc-btn-primary sc-btn-sm disabled:opacity-45"
        >
          <Plus className="h-3.5 w-3.5" />
          Save Gratitude
        </button>
      </div>
      {extra.gratitude.length > 0 && (
        <ul className="mt-4 max-h-[190px] space-y-2 overflow-y-auto border-t border-[var(--edge-hairline)] pt-3 pr-1 text-xs">
          {extra.gratitude.map((entry) => (
            <li key={entry.id} className="rounded-2xl bg-[var(--glass-2)] p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-bold text-[var(--secondary)] tabular-nums">{entry.date}</span>
                <button
                  type="button"
                  onClick={() => setExtra((p) => ({ ...p, gratitude: p.gratitude.filter((x) => x.id !== entry.id) }))}
                  aria-label="Delete gratitude entry"
                  className="cursor-pointer text-[var(--muted)] hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <ul className="list-disc space-y-0.5 pl-4 text-[var(--text)]">
                {entry.items.map((it, i) => (
                  <li key={i}>{it}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SleepStressCbtPanel({ todayIso }: { todayIso: string }) {
  const [extra, setExtra] = useMentalExtra();
  const [hours, setHours] = useState('7.5');
  const [mood, setMood] = useState(4);
  const [burnout, setBurnout] = useState<Record<string, number>>({});
  const [situation, setSituation] = useState('');
  const [thought, setThought] = useState('');
  const [reframe, setReframe] = useState('');

  const saveSleep = () => {
    const h = Number(hours);
    if (!Number.isFinite(h) || h < 0 || h > 20) return;
    setExtra((p) => ({
      ...p,
      sleepLog: [
        { date: todayIso, hours: Number(h.toFixed(1)), mood },
        ...p.sleepLog.filter((s) => s.date !== todayIso),
      ].slice(0, 14),
    }));
  };

  const burnoutTotal = BURNOUT_QUESTIONS.reduce((sum, q) => sum + (burnout[q.id] ?? 0), 0);
  const burnoutAnswered = BURNOUT_QUESTIONS.filter((q) => burnout[q.id] !== undefined).length;
  const burnoutBand =
    burnoutTotal <= 4
      ? 'Low strain — keep protecting your rest routines.'
      : burnoutTotal <= 9
        ? 'Moderate strain — try dropping one non-essential task and prioritizing sleep this week.'
        : 'High strain — you are carrying a lot. Consider leaning on trusted support or a counselor.';

  const saveCbt = () => {
    if (!thought.trim() || !reframe.trim()) return;
    setExtra((p) => ({
      ...p,
      cbt: [
        {
          id: `cbt-${Date.now()}`,
          date: todayIso,
          situation: situation.trim().slice(0, 160),
          thought: thought.trim().slice(0, 220),
          reframe: reframe.trim().slice(0, 240),
        },
        ...p.cbt,
      ].slice(0, 25),
    }));
    setSituation('');
    setThought('');
    setReframe('');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Sleep & wind-down */}
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <h4 className="font-display mb-3 flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <Moon className="h-4 w-4 text-[var(--primary)]" />
            Sleep, Mood &amp; Wind-Down
          </h4>
          <div className="mb-3 grid grid-cols-[1fr_1fr_auto] gap-2">
            <input
              type="number"
              step="0.5"
              min={0}
              max={18}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              aria-label="Hours slept"
              className="sc-input bg-[var(--glass-2)] py-2 text-xs tabular-nums"
              placeholder="Hours slept"
            />
            <select
              value={mood}
              onChange={(e) => setMood(Number(e.target.value))}
              aria-label="Mood rating"
              className="sc-input bg-[var(--glass-2)] py-2 text-xs"
            >
              <option value={5}>Mood 5/5 · Great</option>
              <option value={4}>Mood 4/5 · Good</option>
              <option value={3}>Mood 3/5 · Okay</option>
              <option value={2}>Mood 2/5 · Low</option>
              <option value={1}>Mood 1/5 · Struggling</option>
            </select>
            <button type="button" onClick={saveSleep} className="sc-btn sc-btn-primary sc-btn-sm">
              Log
            </button>
          </div>

          {extra.sleepLog.length > 0 && (
            <div className="mb-4 flex items-end gap-2 rounded-2xl bg-[var(--glass-2)] px-3 py-3">
              {[...extra.sleepLog].slice(0, 7).reverse().map((s) => (
                <div key={s.date} className="flex flex-1 flex-col items-center gap-1 text-[0.65rem]">
                  <span className="font-bold text-[var(--text)] tabular-nums">{s.hours}h</span>
                  <div className="h-14 w-full max-w-[26px] overflow-hidden rounded-lg bg-[var(--chip)] flex items-end">
                    <div
                      className="w-full rounded-t-lg"
                      style={{
                        height: `${Math.min(100, Math.round((s.hours / 10) * 100))}%`,
                        background: s.hours >= 7 ? 'var(--secondary)' : 'var(--primary)',
                      }}
                    />
                  </div>
                  <span className="text-[var(--muted)] tabular-nums">{s.date.slice(5)}</span>
                </div>
              ))}
            </div>
          )}

          <p className="mb-2 text-xs font-bold text-[var(--muted)]">Evening wind-down</p>
          <ul className="space-y-1.5 text-xs">
            {WIND_DOWN.map((w) => (
              <li key={w.id}>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--glass-2)] px-3 py-2">
                  <input
                    type="checkbox"
                    checked={Boolean(extra.windDown[w.id])}
                    onChange={() =>
                      setExtra((p) => ({ ...p, windDown: { ...p.windDown, [w.id]: !p.windDown[w.id] } }))
                    }
                    className="h-3.5 w-3.5 accent-[var(--secondary)]"
                  />
                  <span className={extra.windDown[w.id] ? 'text-[var(--muted)] line-through' : 'text-[var(--text)]'}>
                    {w.label}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>

        {/* Burnout self-reflection */}
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-1 flex items-center justify-between gap-2">
            <h4 className="font-display text-base font-bold text-[var(--text)]">
              Stress &amp; Burnout Check-In
            </h4>
            <span className="font-display text-xs font-extrabold text-[var(--primary)] tabular-nums">
              {burnoutTotal} / 15
            </span>
          </div>
          <p className="mb-3 text-xs text-[var(--muted)]">
            Gentle self-reflection (not a clinical score). Rate each statement from 0 (Never) to 3 (Almost always).
          </p>
          <div className="space-y-2.5 text-xs">
            {BURNOUT_QUESTIONS.map((q) => (
              <div key={q.id} className="rounded-2xl bg-[var(--glass-2)] p-3">
                <p className="mb-2 text-[var(--text)]">{q.text}</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {['Never', 'Sometimes', 'Often', 'Always'].map((lbl, score) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setBurnout((p) => ({ ...p, [q.id]: score }))}
                      className={`cursor-pointer rounded-lg border py-1 text-[0.68rem] font-bold ${
                        burnout[q.id] === score
                          ? 'border-transparent bg-[var(--primary)] text-white'
                          : 'border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--muted)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {burnoutAnswered > 0 && (
            <p className="mt-3 rounded-2xl border border-[var(--edge-2)] bg-[var(--glass-2)] px-3.5 py-2.5 text-xs font-medium text-[var(--text)]">
              {burnoutBand}
            </p>
          )}
        </div>
      </div>

      {/* CBT Thought Record */}
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <h4 className="font-display mb-1 text-base font-bold text-[var(--text)]">
          CBT Thought Reframe
        </h4>
        <p className="mb-3 text-xs text-[var(--muted)]">
          Gently test a harsh or anxious thought and rewrite a kinder, more balanced perspective.
        </p>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          <input
            type="text"
            value={situation}
            onChange={(e) => setSituation(e.target.value)}
            placeholder="Situation (what happened?)"
            className="sc-input bg-[var(--glass-2)] py-2 text-xs"
          />
          <input
            type="text"
            value={thought}
            onChange={(e) => setThought(e.target.value)}
            placeholder="Anxious / harsh thought"
            className="sc-input bg-[var(--glass-2)] py-2 text-xs"
          />
          <input
            type="text"
            value={reframe}
            onChange={(e) => setReframe(e.target.value)}
            placeholder="Kinder, balanced reframe"
            className="sc-input bg-[var(--glass-2)] py-2 text-xs"
          />
        </div>
        <div className="mt-2.5 flex justify-end">
          <button
            type="button"
            onClick={saveCbt}
            disabled={!thought.trim() || !reframe.trim()}
            className="sc-btn sc-btn-primary sc-btn-sm disabled:opacity-45"
          >
            Save Reframe
          </button>
        </div>
        {extra.cbt.length > 0 && (
          <div className="mt-4 space-y-2 text-xs">
            {extra.cbt.map((c) => (
              <div key={c.id} className="rounded-2xl bg-[var(--glass-2)] p-3">
                <div className="flex items-center justify-between text-[0.7rem] text-[var(--muted)]">
                  <span>{c.date}{c.situation ? ` · ${c.situation}` : ''}</span>
                  <button
                    type="button"
                    onClick={() => setExtra((p) => ({ ...p, cbt: p.cbt.filter((x) => x.id !== c.id) }))}
                    aria-label="Delete thought record"
                    className="cursor-pointer hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-[var(--muted)] line-through">{c.thought}</p>
                <p className="mt-0.5 font-semibold text-[var(--secondary)]">{c.reframe}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function BoundaryScriptsPanel() {
  const [cat, setCat] = useState('All');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const cats = ['All', 'Family', 'Work', 'Partner', 'Friends'];
  const visible = cat === 'All' ? BOUNDARY_SCRIPTS : BOUNDARY_SCRIPTS.filter((s) => s.category === cat);

  const copyScript = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-display text-base font-bold text-[var(--text)]">
          Ready-to-Use Boundary Scripts
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${
                cat === c
                  ? 'border-transparent bg-[var(--primary)] text-white'
                  : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {visible.map((item, idx) => (
          <div key={item.situation} className="flex flex-col rounded-2xl bg-[var(--glass-2)] p-3.5 text-xs">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="font-bold text-[var(--primary)]">{item.category}</span>
              <button
                type="button"
                onClick={() => void copyScript(item.script, idx)}
                className="inline-flex cursor-pointer items-center gap-1 font-bold text-[var(--secondary)] hover:underline"
              >
                {copiedIdx === idx ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedIdx === idx ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="font-display font-bold text-[var(--text)]">{item.situation}</p>
            <p className="mt-1.5 italic leading-relaxed text-[var(--muted)]">{item.script}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MentalLifeStagesPanel() {
  const crisisLines = HELPLINES.filter((_, i) => i === 0 || i === 1 || i >= 3);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {MENTAL_LIFE_STAGES.map((stage) => (
          <article key={stage.title} className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5 text-xs">
            <span className="font-bold text-[var(--primary)]">{stage.tag}</span>
            <h4 className="font-display mt-0.5 text-sm font-extrabold text-[var(--text)]">{stage.title}</h4>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 leading-relaxed text-[var(--muted)]">
              {stage.signs.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <p className="mt-3 rounded-2xl bg-[var(--glass-2)] p-3 leading-relaxed text-[var(--text)]">
              <strong className="text-[var(--secondary)]">Next step:</strong> {stage.nextStep}
            </p>
          </article>
        ))}
      </div>

      <div className="rounded-3xl border border-rose-500/30 bg-rose-500/[0.06] p-5">
        <h4 className="font-display mb-2 text-sm font-bold text-[var(--text)]">
          Need to talk to someone right now? (24/7 Confidential)
        </h4>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {crisisLines.map((line) => (
            <a
              key={line.title}
              href={line.href}
              className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--edge-2)] bg-[var(--glass-2)] px-3.5 py-2.5 text-xs hover:border-[var(--primary)]"
            >
              <div className="min-w-0">
                <p className="font-display truncate font-bold text-[var(--text)]">{line.title}</p>
                <p className="truncate text-[0.68rem] text-[var(--muted)]">{line.desc}</p>
              </div>
              <span className="shrink-0 font-extrabold text-[var(--primary)] tabular-nums">{line.number}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
