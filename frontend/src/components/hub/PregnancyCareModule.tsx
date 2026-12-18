import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Baby,
  Check,
  Clock,
  Footprints,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Play,
  Trash2,
  Utensils,
  Heart,
} from 'lucide-react';
import { getPregnancyWeekInfo, toIsoDate } from '../../data/shecares';
import { useLanguage } from '../../i18n/LanguageContext';
import { SubTabBar } from './SubTabBar';
import {
  HospitalBagChecklist,
  LaborComparisonCard,
  PregnancyGuidesPanel,
  PregnancyVitalsPanel,
} from './PregnancyExtras';

type PregSubTab = 'overview' | 'kicks' | 'checklists' | 'vitals' | 'guides';

const PREG_TABS = [
  { id: 'overview', labelKey: 'sub.preg.overview' },
  { id: 'kicks', labelKey: 'sub.preg.kicks' },
  { id: 'checklists', labelKey: 'sub.preg.checklists' },
  { id: 'vitals', labelKey: 'sub.preg.vitals' },
  { id: 'guides', labelKey: 'sub.preg.guides' },
] as const;

interface PregnancyCareModuleProps {
  onAskAi: (prompt: string) => void;
}

interface KickSession {
  id: string;
  dateLabel: string;
  kicks: number;
  durationSec: number;
}

interface ContractionEntry {
  id: string;
  startedAt: number;
  timeLabel: string;
  durationSec: number;
  intervalSec: number | null;
}

interface CustomCheckItem {
  id: string;
  trimester: 1 | 2 | 3;
  label: string;
}

interface PregnancyStorage {
  mode: 'edd' | 'lmp';
  edd: string;
  lmp: string;
  checked: Record<string, boolean>;
  customItems: CustomCheckItem[];
  kickHistory: KickSession[];
  contractions: ContractionEntry[];
}

const STORAGE_KEY = 'shecares-pregnancy-v1';
const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_CHECKLIST: Record<1 | 2 | 3, Array<{ id: string; label: string }>> = {
  1: [
    { id: 't1-folate', label: 'Start daily prenatal vitamin with 400–600 mcg folate' },
    { id: 't1-visit', label: 'Schedule first prenatal confirmation & intake visit' },
    { id: 't1-scan', label: 'Dating ultrasound & baseline blood panel (CBC, thyroid, iron)' },
    { id: 't1-screen', label: 'Discuss NT scan & optional genetic screening (weeks 10–13)' },
    { id: 't1-nausea', label: 'Keep small nausea-friendly snacks & ginger tea handy' },
    { id: 't1-meds', label: 'Review current medications and supplements for safety' },
  ],
  2: [
    { id: 't2-anomaly', label: 'Book anatomy / anomaly ultrasound (weeks 18–22)' },
    { id: 't2-glucose', label: 'Complete gestational diabetes glucose screening (weeks 24–28)' },
    { id: 't2-iron', label: 'Recheck hemoglobin, ferritin, and vitamin D levels' },
    { id: 't2-dental', label: 'Schedule routine dental cleaning (gum sensitivity rises)' },
    { id: 't2-pelvic', label: 'Start gentle prenatal stretching & pelvic-floor exercises' },
    { id: 't2-sleep', label: 'Practice comfortable side-sleeping with pillow support' },
  ],
  3: [
    { id: 't3-kicks', label: 'Begin daily fetal kick-count sessions from week 28' },
    { id: 't3-vaccines', label: 'Discuss Tdap and seasonal vaccine timing with clinician' },
    { id: 't3-gbs', label: 'Group B Strep (GBS) swab screening (weeks 35–37)' },
    { id: 't3-bag', label: 'Pack hospital bag (IDs, comfy clothes, charger, baby items)' },
    { id: 't3-plan', label: 'Write birth preferences & confirm hospital route' },
    { id: 't3-help', label: 'Arrange postpartum caretaker or family meal support' },
  ],
};

function parseIsoUtc(iso: string): number {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    const now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return Date.UTC(parts[0], parts[1] - 1, parts[2]);
}

function addDaysIso(iso: string, days: number): string {
  const utc = parseIsoUtc(iso) + days * DAY_MS;
  const d = new Date(utc);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDate(iso: string): string {
  const d = new Date(parseIsoUtc(iso));
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function loadInitial(): PregnancyStorage {
  const todayIso = toIsoDate(new Date());
  const defaultEdd = addDaysIso(todayIso, 112); // ~Week 24
  const defaultLmp = addDaysIso(defaultEdd, -280);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PregnancyStorage>;
      const edd = typeof parsed.edd === 'string' && parsed.edd ? parsed.edd : defaultEdd;
      const lmp = typeof parsed.lmp === 'string' && parsed.lmp ? parsed.lmp : addDaysIso(edd, -280);
      return {
        mode: parsed.mode === 'lmp' ? 'lmp' : 'edd',
        edd,
        lmp,
        checked: parsed.checked && typeof parsed.checked === 'object' ? parsed.checked : {},
        customItems: Array.isArray(parsed.customItems) ? parsed.customItems.slice(0, 24) : [],
        kickHistory: Array.isArray(parsed.kickHistory) ? parsed.kickHistory.slice(0, 10) : [],
        contractions: Array.isArray(parsed.contractions) ? parsed.contractions.slice(0, 10) : [],
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    mode: 'edd',
    edd: defaultEdd,
    lmp: defaultLmp,
    checked: { 't1-folate': true, 't1-visit': true },
    customItems: [],
    kickHistory: [],
    contractions: [],
  };
}

export function PregnancyCareModule({ onAskAi }: PregnancyCareModuleProps) {
  const { t } = useLanguage();
  const [subTab, setSubTab] = useState<PregSubTab>('overview');
  const [data, setData] = useState<PregnancyStorage>(loadInitial);
  const [previewWeek, setPreviewWeek] = useState<number | null>(null);
  const [activeTri, setActiveTri] = useState<1 | 2 | 3>(2);
  const [newTask, setNewTask] = useState('');

  // Kick counter live state
  const [kicks, setKicks] = useState(0);
  const [kickStartMs, setKickStartMs] = useState<number | null>(null);
  const [kickElapsedSec, setKickElapsedSec] = useState(0);

  // Contraction timer live state
  const [contractionStartMs, setContractionStartMs] = useState<number | null>(null);
  const [contractionElapsedSec, setContractionElapsedSec] = useState(0);
  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  useEffect(() => {
    if (kickStartMs === null && contractionStartMs === null) {
      if (tickRef.current !== null) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
      return;
    }
    tickRef.current = window.setInterval(() => {
      const now = Date.now();
      if (kickStartMs !== null) setKickElapsedSec(Math.floor((now - kickStartMs) / 1000));
      if (contractionStartMs !== null) {
        setContractionElapsedSec(Math.floor((now - contractionStartMs) / 1000));
      }
    }, 500);
    return () => {
      if (tickRef.current !== null) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
  }, [kickStartMs, contractionStartMs]);

  const todayIso = toIsoDate(new Date());

  const stats = useMemo(() => {
    const effectiveEdd = data.mode === 'edd' ? data.edd : addDaysIso(data.lmp, 280);
    const lmpUtc = parseIsoUtc(effectiveEdd) - 280 * DAY_MS;
    const todayUtc = parseIsoUtc(todayIso);
    const elapsedDays = Math.max(0, Math.round((todayUtc - lmpUtc) / DAY_MS));
    const currentWeek = Math.max(1, Math.min(42, Math.floor(elapsedDays / 7)));
    const currentDay = elapsedDays % 7;
    const daysRemaining = Math.round((parseIsoUtc(effectiveEdd) - todayUtc) / DAY_MS);
    const trimester: 1 | 2 | 3 = currentWeek <= 13 ? 1 : currentWeek <= 27 ? 2 : 3;
    const pct = Math.max(0, Math.min(100, Math.round((elapsedDays / 280) * 100)));
    return { effectiveEdd, currentWeek, currentDay, daysRemaining, trimester, pct };
  }, [data.edd, data.lmp, data.mode, todayIso]);

  const displayedWeek = previewWeek ?? Math.min(40, stats.currentWeek);
  const weekInfo = useMemo(() => getPregnancyWeekInfo(displayedWeek), [displayedWeek]);
  const scrubberPct = ((displayedWeek - 1) / 39) * 100;

  const handleEddChange = (val: string) => {
    if (!val) return;
    setPreviewWeek(null);
    setData((prev) => ({ ...prev, mode: 'edd', edd: val, lmp: addDaysIso(val, -280) }));
  };

  const handleLmpChange = (val: string) => {
    if (!val) return;
    setPreviewWeek(null);
    setData((prev) => ({ ...prev, mode: 'lmp', lmp: val, edd: addDaysIso(val, 280) }));
  };

  // Kick counter handlers
  const handleLogKick = () => {
    if (kickStartMs === null) {
      setKickStartMs(Date.now());
      setKickElapsedSec(0);
    }
    setKicks((k) => k + 1);
  };

  const handleSaveKickSession = () => {
    if (kicks === 0) return;
    const now = new Date();
    const label = now.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const entry: KickSession = {
      id: `ks-${Date.now()}`,
      dateLabel: label,
      kicks,
      durationSec: kickElapsedSec,
    };
    setData((prev) => ({ ...prev, kickHistory: [entry, ...prev.kickHistory].slice(0, 10) }));
    setKicks(0);
    setKickStartMs(null);
    setKickElapsedSec(0);
  };

  const handleResetKicks = () => {
    setKicks(0);
    setKickStartMs(null);
    setKickElapsedSec(0);
  };

  // Contraction timer handlers
  const handleToggleContraction = () => {
    if (contractionStartMs === null) {
      setContractionStartMs(Date.now());
      setContractionElapsedSec(0);
    } else {
      const start = contractionStartMs;
      const durationSec = Math.max(1, Math.round((Date.now() - start) / 1000));
      const prior = data.contractions[0];
      const intervalSec = prior ? Math.max(0, Math.round((start - prior.startedAt) / 1000)) : null;
      const timeLabel = new Date(start).toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
      });
      const entry: ContractionEntry = {
        id: `ct-${start}`,
        startedAt: start,
        timeLabel,
        durationSec,
        intervalSec,
      };
      setData((prev) => ({ ...prev, contractions: [entry, ...prev.contractions].slice(0, 10) }));
      setContractionStartMs(null);
      setContractionElapsedSec(0);
    }
  };

  const contractionAverages = useMemo(() => {
    const recent = data.contractions.slice(0, 3);
    if (recent.length === 0) return null;
    const avgDur = Math.round(recent.reduce((sum, c) => sum + c.durationSec, 0) / recent.length);
    const intervals = recent.map((c) => c.intervalSec).filter((v): v is number => v !== null);
    const avgInt =
      intervals.length > 0
        ? Math.round(intervals.reduce((sum, v) => sum + v, 0) / intervals.length)
        : null;
    return { avgDur, avgInt };
  }, [data.contractions]);

  // Checklist helpers
  const triItems = useMemo(() => {
    const base = DEFAULT_CHECKLIST[activeTri].map((item) => ({ ...item, custom: false }));
    const custom = data.customItems
      .filter((c) => c.trimester === activeTri)
      .map((c) => ({ id: c.id, label: c.label, custom: true }));
    return [...base, ...custom];
  }, [activeTri, data.customItems]);

  const triCompleted = triItems.filter((item) => Boolean(data.checked[item.id])).length;

  const toggleCheck = (id: string) => {
    setData((prev) => ({
      ...prev,
      checked: { ...prev.checked, [id]: !prev.checked[id] },
    }));
  };

  const handleAddCustomTask = () => {
    const trimmed = newTask.trim();
    if (!trimmed) return;
    const item: CustomCheckItem = {
      id: `custom-${Date.now()}`,
      trimester: activeTri,
      label: trimmed.slice(0, 120),
    };
    setData((prev) => ({ ...prev, customItems: [...prev.customItems, item].slice(0, 24) }));
    setNewTask('');
  };

  const removeCustomTask = (id: string) => {
    setData((prev) => ({
      ...prev,
      customItems: prev.customItems.filter((c) => c.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header row + Ask AI */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)] sm:text-2xl">
            <Baby className="h-6 w-6 text-[var(--primary)]" />
            {t('pillar.pregnancy.title')}
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t('pillar.pregnancy.desc')}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onAskAi(
              `I am checking week ${displayedWeek} of pregnancy (trimester ${
                displayedWeek <= 13 ? 1 : displayedWeek <= 27 ? 2 : 3
              }). What are the top 3 helpful, gentle tips for nutrition, comfort, and prenatal prep this week?`,
            )
          }
          className="sc-btn sc-btn-primary sc-btn-sm"
        >
          <Sparkles className="h-4 w-4" />
          Ask AI about Week {displayedWeek}
        </button>
      </div>

      <SubTabBar
        items={PREG_TABS}
        active={subTab}
        onChange={setSubTab}
        ariaLabel="Pregnancy care sections"
      />

      {subTab === 'overview' && (
        <div className="space-y-6">
      {/* Date setup & key metrics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.05fr_1.45fr]">
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--muted)]">Calculate by</span>
            <div className="inline-flex rounded-full border border-[var(--edge-hairline)] bg-[var(--glass-2)] p-0.5">
              <button
                type="button"
                onClick={() => setData((p) => ({ ...p, mode: 'edd' }))}
                className={`cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                  data.mode === 'edd'
                    ? 'bg-[var(--primary)] text-white'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Due Date
              </button>
              <button
                type="button"
                onClick={() => setData((p) => ({ ...p, mode: 'lmp' }))}
                className={`cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                  data.mode === 'lmp'
                    ? 'bg-[var(--primary)] text-white'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Last Period
              </button>
            </div>
          </div>

          <label
            htmlFor="pregDateInput"
            className="mb-1.5 block text-xs font-semibold text-[var(--text)]"
          >
            {data.mode === 'edd' ? 'Estimated due date (EDD)' : 'First day of last period (LMP)'}
          </label>
          <input
            id="pregDateInput"
            type="date"
            value={data.mode === 'edd' ? data.edd : data.lmp}
            onChange={(e) =>
              data.mode === 'edd' ? handleEddChange(e.target.value) : handleLmpChange(e.target.value)
            }
            className="sc-input bg-[var(--glass-2)]"
          />
          <p className="mt-2 text-xs text-[var(--muted)]">
            {data.mode === 'edd'
              ? `Estimated LMP: ${formatShortDate(data.lmp)}`
              : `Estimated due date (+280 days): ${formatShortDate(stats.effectiveEdd)}`}
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-[var(--glass-2)] p-3.5">
              <p className="text-[0.72rem] font-semibold text-[var(--muted)]">Current</p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-[var(--text)] tabular-nums">
                W{stats.currentWeek} · D{stats.currentDay}
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--glass-2)] p-3.5">
              <p className="text-[0.72rem] font-semibold text-[var(--muted)]">Trimester</p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-[var(--primary)] tabular-nums">
                {stats.trimester} of 3
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--glass-2)] p-3.5">
              <p className="text-[0.72rem] font-semibold text-[var(--muted)]">
                {stats.daysRemaining >= 0 ? 'Days to go' : 'Past due'}
              </p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-[var(--text)] tabular-nums">
                {Math.abs(stats.daysRemaining)}
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--glass-2)] p-3.5">
              <p className="text-[0.72rem] font-semibold text-[var(--muted)]">Progress</p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-[var(--secondary)] tabular-nums">
                {stats.pct}%
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--glass-2)]">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${stats.pct}%`,
                  background: 'linear-gradient(90deg, var(--primary), var(--secondary))',
                }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[0.7rem] font-semibold text-[var(--muted)] tabular-nums">
              <span>W1 · T1</span>
              <span>W13 · T2</span>
              <span>W27 · T3</span>
              <span>W40 · Due</span>
            </div>
          </div>
        </div>
      </div>

      {/* Week scrubber & milestone detail */}
      <div className="rounded-3xl border border-[var(--edge-2)] bg-[var(--glass-2)] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[var(--primary)]">
              {previewWeek !== null && previewWeek !== Math.min(40, stats.currentWeek)
                ? `Previewing week ${displayedWeek}`
                : `Your week ${displayedWeek} guide`}
            </p>
            <h4 className="font-display mt-0.5 text-xl font-extrabold text-[var(--text)]">
              Size of a <span className="sc-grad-text">{weekInfo.size.toLowerCase()}</span>
            </h4>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[var(--text)] tabular-nums">
            <span>Length: {weekInfo.lengthCm}</span>
            <span>Weight: {weekInfo.weightG}</span>
            {previewWeek !== null && previewWeek !== Math.min(40, stats.currentWeek) && (
              <button
                type="button"
                onClick={() => setPreviewWeek(null)}
                className="cursor-pointer text-[var(--primary)] hover:underline"
              >
                Back to my week
              </button>
            )}
          </div>
        </div>

        <div className="mb-5">
          <label htmlFor="weekScrubber" className="mb-1.5 flex justify-between text-xs text-[var(--muted)]">
            <span>Explore weeks 1–40</span>
            <span className="font-bold text-[var(--text)] tabular-nums">Week {displayedWeek}</span>
          </label>
          <input
            id="weekScrubber"
            type="range"
            min={1}
            max={40}
            value={displayedWeek}
            onChange={(e) => setPreviewWeek(Number(e.target.value))}
            className="sc-range"
            style={{ ['--pct' as string]: `${scrubberPct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-[var(--chip)] p-4">
            <p className="font-display mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--primary)]">
              <Baby className="h-4 w-4" />
              Baby&apos;s development
            </p>
            <p className="text-sm leading-relaxed text-[var(--text)]">{weekInfo.baby}</p>
          </div>
          <div className="rounded-2xl bg-[var(--chip)] p-4">
            <p className="font-display mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--secondary)]">
              <Heart className="h-4 w-4" />
              Your body
            </p>
            <p className="text-sm leading-relaxed text-[var(--text)]">{weekInfo.mom}</p>
          </div>
          <div className="rounded-2xl bg-[var(--chip)] p-4">
            <p className="font-display mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--primary)]">
              <Utensils className="h-4 w-4" />
              Nutrition focus
            </p>
            <p className="text-sm leading-relaxed text-[var(--text)]">{weekInfo.nutrition}</p>
          </div>
        </div>
      </div>
        </div>
      )}

      {subTab === 'kicks' && (
        <div className="space-y-6">
      {/* Kick counter + Contraction timer */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Live Kick Counter */}
        <div className="flex flex-col rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <Footprints className="h-[18px] w-[18px] text-[var(--primary)]" />
              Live Kick Counter
            </h4>
            <span className="font-display text-xs font-bold text-[var(--muted)] tabular-nums">
              {formatDuration(kickElapsedSec)}
            </span>
          </div>
          <p className="mb-4 text-xs text-[var(--muted)]">
            Aim to count 10 distinct kicks, rolls, or flutters during an active window (often under 2 hours).
          </p>

          <div className="mb-4 rounded-2xl bg-[var(--glass-2)] p-4 text-center">
            <div className="font-display sc-grad-text text-4xl font-extrabold tabular-nums">
              {kicks} <span className="text-lg text-[var(--muted)]">/ 10</span>
            </div>
            <div className="mx-auto mt-3 h-2 max-w-[260px] overflow-hidden rounded-full bg-[var(--chip)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, (kicks / 10) * 100)}%`,
                  background: 'linear-gradient(90deg, var(--primary), var(--secondary))',
                }}
              />
            </div>
            {kicks >= 10 && (
              <p className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                10 movements reached — tap Save Session to log it.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleLogKick}
              className="sc-btn sc-btn-primary sc-btn-sm flex-1"
            >
              <Plus className="h-4 w-4" />
              Log Kick
            </button>
            <button
              type="button"
              onClick={handleSaveKickSession}
              disabled={kicks === 0}
              className="sc-btn sc-btn-ghost sc-btn-sm disabled:opacity-45"
            >
              <Check className="h-4 w-4" />
              Save
            </button>
            <button
              type="button"
              onClick={handleResetKicks}
              disabled={kicks === 0 && kickStartMs === null}
              aria-label="Reset kick counter"
              className="sc-icon-btn h-10 w-10 disabled:opacity-45"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          {data.kickHistory.length > 0 && (
            <div className="mt-4 border-t border-[var(--edge-hairline)] pt-3">
              <div className="mb-2 flex items-center justify-between text-xs font-bold text-[var(--muted)]">
                <span>Recent sessions</span>
                <button
                  type="button"
                  onClick={() => setData((p) => ({ ...p, kickHistory: [] }))}
                  className="cursor-pointer font-semibold text-rose-600 hover:underline dark:text-rose-400"
                >
                  Clear
                </button>
              </div>
              <ul className="max-h-[140px] space-y-1.5 overflow-y-auto pr-1 text-xs">
                {data.kickHistory.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--glass-2)] px-3 py-2"
                  >
                    <span className="text-[var(--muted)]">{item.dateLabel}</span>
                    <span className="font-bold text-[var(--text)] tabular-nums">
                      {item.kicks} kicks · {formatDuration(item.durationSec)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Contraction Timer */}
        <div className="flex flex-col rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <Activity className="h-[18px] w-[18px] text-[var(--secondary)]" />
              Contraction Timer
            </h4>
            {contractionAverages && (
              <span className="text-xs font-bold text-[var(--secondary)] tabular-nums">
                Avg {formatDuration(contractionAverages.avgDur)}
                {contractionAverages.avgInt !== null
                  ? ` · ${Math.round(contractionAverages.avgInt / 60)}m apart`
                  : ''}
              </span>
            )}
          </div>
          <p className="mb-4 text-xs text-[var(--muted)]">
            General 5-1-1 guide: contractions ~5 min apart, lasting ~1 min, for 1 hour (informational only — always follow your clinician&apos;s plan).
          </p>

          <div className="mb-4 rounded-2xl bg-[var(--glass-2)] p-4 text-center">
            <p className="text-xs font-bold text-[var(--muted)]">
              {contractionStartMs !== null ? 'Contraction in progress' : 'Ready to time'}
            </p>
            <div className="font-display mt-1 text-4xl font-extrabold text-[var(--text)] tabular-nums">
              {formatDuration(contractionElapsedSec)}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleToggleContraction}
              className={`sc-btn sc-btn-sm flex-1 ${
                contractionStartMs !== null
                  ? 'bg-gradient-to-br from-teal-500 to-teal-700 text-white'
                  : 'sc-btn-primary'
              }`}
            >
              {contractionStartMs !== null ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Stop Contraction
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start Contraction
                </>
              )}
            </button>
            {data.contractions.length > 0 && (
              <button
                type="button"
                onClick={() => setData((p) => ({ ...p, contractions: [] }))}
                aria-label="Clear contraction log"
                className="sc-icon-btn h-10 w-10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          {data.contractions.length > 0 ? (
            <div className="mt-4 max-h-[140px] space-y-1.5 overflow-y-auto border-t border-[var(--edge-hairline)] pt-3 pr-1 text-xs">
              {data.contractions.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl bg-[var(--glass-2)] px-3 py-2"
                >
                  <span className="flex items-center gap-1.5 text-[var(--muted)] tabular-nums">
                    <Clock className="h-3 w-3" />
                    {c.timeLabel}
                  </span>
                  <span className="font-bold text-[var(--text)] tabular-nums">
                    {formatDuration(c.durationSec)}
                    <span className="ml-2 font-medium text-[var(--muted)]">
                      {c.intervalSec !== null ? `· ${formatDuration(c.intervalSec)} apart` : '· first'}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-center text-xs text-[var(--muted)]">
              No contractions logged yet.
            </p>
          )}
        </div>
      </div>
          <LaborComparisonCard />
        </div>
      )}

      {subTab === 'checklists' && (
        <div className="space-y-6">
      {/* Trimester checklist */}
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-base font-bold text-[var(--text)]">
              Prenatal Checklist
            </h4>
            <p className="text-xs text-[var(--muted)] tabular-nums">
              {triCompleted} of {triItems.length} completed in Trimester {activeTri}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([1, 2, 3] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTri(t)}
                className={`cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  activeTri === t
                    ? 'border-transparent bg-[var(--primary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Trimester {t}
              </button>
            ))}
          </div>
        </div>

        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {triItems.map((item) => {
            const done = Boolean(data.checked[item.id]);
            return (
              <li
                key={item.id}
                className="flex items-start justify-between gap-2 rounded-2xl bg-[var(--glass-2)] px-3.5 py-3"
              >
                <label className="flex flex-1 cursor-pointer items-start gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleCheck(item.id)}
                    className="mt-1 h-4 w-4 shrink-0 accent-[var(--primary)]"
                  />
                  <span className={done ? 'text-[var(--muted)] line-through' : 'text-[var(--text)]'}>
                    {item.label}
                  </span>
                </label>
                {item.custom && (
                  <button
                    type="button"
                    onClick={() => removeCustomTask(item.id)}
                    aria-label="Remove custom item"
                    className="cursor-pointer p-1 text-[var(--muted)] hover:text-rose-500"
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
            handleAddCustomTask();
          }}
          className="mt-3 flex gap-2"
        >
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder={`Add a custom Trimester ${activeTri} reminder…`}
            className="sc-input bg-[var(--glass-2)] py-2.5 text-xs"
          />
          <button type="submit" className="sc-btn sc-btn-ghost sc-btn-sm">
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </div>
          <HospitalBagChecklist />
        </div>
      )}

      {subTab === 'vitals' && <PregnancyVitalsPanel currentWeek={stats.currentWeek} />}

      {subTab === 'guides' && <PregnancyGuidesPanel currentTrimester={stats.trimester} />}

      {/* Warning signs callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-[var(--text)]">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <p>
          <strong>When to seek prompt care:</strong> Noticeably reduced baby movement after week 28,
          vaginal bleeding, fluid leaking, severe headache or vision changes, sudden hand/face
          swelling, fever, or regular painful contractions before 37 weeks.
        </p>
      </div>
    </div>
  );
}
