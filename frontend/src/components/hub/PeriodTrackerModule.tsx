import { useEffect, useMemo, useState } from 'react';
import {
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toIsoDate } from '../../data/shecares';
import { useLanguage } from '../../i18n/LanguageContext';
import { SubTabBar } from './SubTabBar';
import {
  HormonePhaseBar,
  PeriodHygienePanel,
  PeriodInsightsPanel,
  PeriodPcosFertilityPanel,
} from './PeriodExtras';

type PeriodSubTab = 'overview' | 'calendar' | 'insights' | 'pcos' | 'hygiene';

const PERIOD_TABS = [
  { id: 'overview', labelKey: 'sub.period.overview' },
  { id: 'calendar', labelKey: 'sub.period.calendar' },
  { id: 'insights', labelKey: 'sub.period.insights' },
  { id: 'pcos', labelKey: 'sub.period.pcos' },
  { id: 'hygiene', labelKey: 'sub.period.hygiene' },
] as const;

interface PeriodTrackerModuleProps {
  onAskAi: (prompt: string) => void;
}

type FlowLevel = 'None' | 'Spotting' | 'Light' | 'Medium' | 'Heavy';

interface DayLog {
  flow: FlowLevel;
  symptoms: string[];
  note: string;
  pain?: number;
  mucus?: string;
  sleep?: string;
}

interface PeriodStorage {
  lastPeriodStart: string;
  cycleLength: number;
  periodLength: number;
  starts: string[];
  logs: Record<string, DayLog>;
}

const STORAGE_KEY = 'shecares-period-v1';
const DAY_MS = 24 * 60 * 60 * 1000;

const FLOW_LEVELS: FlowLevel[] = ['None', 'Spotting', 'Light', 'Medium', 'Heavy'];

const SYMPTOMS = [
  'Cramps',
  'Bloating',
  'Headache',
  'Fatigue',
  'Mood swings',
  'Tender breasts',
  'Back pain',
  'Acne',
  'Cravings',
  'Nausea',
  'Clear skin',
  'Good energy',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface PhaseInfo {
  name: 'Menstrual' | 'Follicular' | 'Ovulation' | 'Luteal';
  summary: string;
  nutrition: string;
  movement: string;
  energy: string;
}

const PHASE_GUIDE: Record<PhaseInfo['name'], PhaseInfo> = {
  Menstrual: {
    name: 'Menstrual',
    summary: 'Progesterone and estrogen dip as shedding begins. Prioritize warmth, rest, and gentle replenishment.',
    nutrition: 'Iron-rich foods (lentils, spinach, dates) paired with vitamin C, plus warm herbal teas.',
    movement: 'Restorative yoga, light walking, and gentle hip-opening stretches.',
    energy: 'Lower — keep schedules kind and leave buffer room.',
  },
  Follicular: {
    name: 'Follicular',
    summary: 'Rising estrogen boosts clarity, mood, and recovery. A great window for fresh routines and planning.',
    nutrition: 'Lean protein, fermented foods, berries, flax seeds, and fresh leafy greens.',
    movement: 'Strength training, brisk cardio, or trying a new class.',
    energy: 'Rising steadily — lean into creative and focused work.',
  },
  Ovulation: {
    name: 'Ovulation',
    summary: 'Estrogen peaks around egg release. Communication, confidence, and stamina are often at their highest.',
    nutrition: 'Antioxidant-rich produce, fiber, omega-3s, and plenty of hydration.',
    movement: 'Higher-energy workouts, dance, cycling, or endurance sessions.',
    energy: 'Peak — balanced with cool-downs and good sleep.',
  },
  Luteal: {
    name: 'Luteal',
    summary: 'Progesterone rises to prepare the body, then tapers before your next bleed. PMS cues can appear late.',
    nutrition: 'Complex carbs (oats, sweet potato), magnesium (pumpkin seeds, dark cocoa), and vitamin B6.',
    movement: 'Moderate Pilates, steady strength work, or calming evening walks.',
    energy: 'Tapering — guard sleep and reduce excess caffeine or salt.',
  },
};

function parseIsoUtc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) {
    const now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return Date.UTC(y, m - 1, d);
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(parseIsoUtc(iso) + days * DAY_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate(),
  ).padStart(2, '0')}`;
}

function formatReadable(iso: string): string {
  const d = new Date(parseIsoUtc(iso));
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]}`;
}

function formatFull(iso: string): string {
  const d = new Date(parseIsoUtc(iso));
  return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function loadInitial(): PeriodStorage {
  const todayIso = toIsoDate(new Date());
  const defaultStart = addDaysIso(todayIso, -10);
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PeriodStorage>;
      const last =
        typeof parsed.lastPeriodStart === 'string' && parsed.lastPeriodStart
          ? parsed.lastPeriodStart
          : defaultStart;
      const starts = Array.isArray(parsed.starts)
        ? Array.from(new Set(parsed.starts.filter((s): s is string => typeof s === 'string')))
            .sort()
            .reverse()
            .slice(0, 18)
        : [last];
      return {
        lastPeriodStart: starts[0] ?? last,
        cycleLength: Math.min(40, Math.max(21, Math.round(Number(parsed.cycleLength ?? 28)))),
        periodLength: Math.min(8, Math.max(2, Math.round(Number(parsed.periodLength ?? 5)))),
        starts: starts.length > 0 ? starts : [last],
        logs: parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {},
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    lastPeriodStart: defaultStart,
    cycleLength: 28,
    periodLength: 5,
    starts: [defaultStart, addDaysIso(defaultStart, -28)],
    logs: {},
  };
}

export function PeriodTrackerModule({ onAskAi }: PeriodTrackerModuleProps) {
  const { t } = useLanguage();
  const todayIso = toIsoDate(new Date());
  const [subTab, setSubTab] = useState<PeriodSubTab>('overview');
  const [data, setData] = useState<PeriodStorage>(loadInitial);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }, [data]);

  const cycleStats = useMemo(() => {
    const startUtc = parseIsoUtc(data.lastPeriodStart);
    const todayUtc = parseIsoUtc(todayIso);
    const diff = Math.round((todayUtc - startUtc) / DAY_MS);
    const rawDay = diff >= 0 ? diff + 1 : 1;
    const isLate = diff >= data.cycleLength;
    const lateBy = isLate ? diff - data.cycleLength + 1 : 0;
    const cycleDay = isLate ? rawDay : ((rawDay - 1) % data.cycleLength) + 1;

    const ovulationOffset = Math.max(data.periodLength + 2, data.cycleLength - 14);
    const fertileStartOffset = Math.max(data.periodLength + 1, ovulationOffset - 5);
    const fertileEndOffset = ovulationOffset + 1;

    let phaseName: PhaseInfo['name'] = 'Luteal';
    if (cycleDay <= data.periodLength) phaseName = 'Menstrual';
    else if (cycleDay < ovulationOffset - 1) phaseName = 'Follicular';
    else if (cycleDay <= ovulationOffset + 1) phaseName = 'Ovulation';

    const nextPeriodIso = addDaysIso(data.lastPeriodStart, data.cycleLength);
    const daysUntilNext = Math.round((parseIsoUtc(nextPeriodIso) - todayUtc) / DAY_MS);
    const ovulationIso = addDaysIso(data.lastPeriodStart, ovulationOffset - 1);
    const fertileStartIso = addDaysIso(data.lastPeriodStart, fertileStartOffset - 1);
    const fertileEndIso = addDaysIso(data.lastPeriodStart, fertileEndOffset - 1);

    return {
      cycleDay,
      isLate,
      lateBy,
      phase: PHASE_GUIDE[phaseName],
      nextPeriodIso,
      daysUntilNext,
      ovulationIso,
      fertileStartIso,
      fertileEndIso,
      ovulationOffset,
      fertileStartOffset,
      fertileEndOffset,
    };
  }, [data.lastPeriodStart, data.cycleLength, data.periodLength, todayIso]);

  const averageCycle = useMemo(() => {
    const sortedAsc = [...data.starts].sort();
    if (sortedAsc.length < 2) return null;
    const diffs: number[] = [];
    for (let i = 1; i < sortedAsc.length; i++) {
      const d = Math.round((parseIsoUtc(sortedAsc[i]) - parseIsoUtc(sortedAsc[i - 1])) / DAY_MS);
      if (d >= 18 && d <= 60) diffs.push(d);
    }
    if (diffs.length === 0) return null;
    return Math.round(diffs.reduce((s, v) => s + v, 0) / diffs.length);
  }, [data.starts]);

  const classifyDate = (iso: string): 'period' | 'predicted' | 'ovulation' | 'fertile' | 'normal' => {
    const utc = parseIsoUtc(iso);
    const log = data.logs[iso];
    if (log && log.flow !== 'None' && log.flow !== 'Spotting') return 'period';

    for (const start of data.starts) {
      const diff = Math.round((utc - parseIsoUtc(start)) / DAY_MS);
      if (diff >= 0 && diff < data.periodLength) return 'period';
    }

    const latestDiff = Math.round((utc - parseIsoUtc(data.lastPeriodStart)) / DAY_MS);
    if (latestDiff >= 0) {
      const mod = (latestDiff % data.cycleLength) + 1;
      if (latestDiff >= data.cycleLength && mod <= data.periodLength) return 'predicted';
      if (mod === cycleStats.ovulationOffset) return 'ovulation';
      if (mod >= cycleStats.fertileStartOffset && mod <= cycleStats.fertileEndOffset) return 'fertile';
    }
    return 'normal';
  };

  const calendarCells = useMemo(() => {
    const firstDay = new Date(Date.UTC(viewYear, viewMonth, 1));
    const startWeekday = firstDay.getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const cells: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < startWeekday; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const d = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(d.getUTCFullYear());
    setViewMonth(d.getUTCMonth());
  };

  const logPeriodStart = (iso: string) => {
    if (!iso) return;
    setData((prev) => {
      const starts = Array.from(new Set([iso, ...prev.starts]))
        .sort()
        .reverse()
        .slice(0, 18);
      const existingLog = prev.logs[iso];
      const nextLogs = { ...prev.logs };
      if (!existingLog || existingLog.flow === 'None') {
        nextLogs[iso] = {
          flow: 'Medium',
          symptoms: existingLog?.symptoms ?? [],
          note: existingLog?.note ?? '',
        };
      }
      return {
        ...prev,
        lastPeriodStart: starts[0],
        starts,
        logs: nextLogs,
      };
    });
    setSelectedDate(iso);
  };

  const removePeriodStart = (iso: string) => {
    setData((prev) => {
      const nextStarts = prev.starts.filter((s) => s !== iso);
      if (nextStarts.length === 0) return prev;
      return { ...prev, starts: nextStarts, lastPeriodStart: nextStarts[0] };
    });
  };

  const selectedLog: DayLog = data.logs[selectedDate] ?? { flow: 'None', symptoms: [], note: '' };

  const updateSelectedLog = (patch: Partial<DayLog>) => {
    setData((prev) => {
      const current = prev.logs[selectedDate] ?? { flow: 'None', symptoms: [], note: '' };
      const merged: DayLog = { ...current, ...patch };
      const nextLogs = { ...prev.logs };
      if (
        merged.flow === 'None' &&
        merged.symptoms.length === 0 &&
        !merged.note.trim() &&
        !merged.pain &&
        !merged.mucus &&
        !merged.sleep
      ) {
        delete nextLogs[selectedDate];
      } else {
        nextLogs[selectedDate] = merged;
      }
      return { ...prev, logs: nextLogs };
    });
  };

  const toggleSymptom = (sym: string) => {
    const exists = selectedLog.symptoms.includes(sym);
    const next = exists
      ? selectedLog.symptoms.filter((s) => s !== sym)
      : [...selectedLog.symptoms, sym];
    updateSelectedLog({ symptoms: next });
  };

  const recentLogs = useMemo(() => {
    return Object.entries(data.logs)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 5);
  }, [data.logs]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)] sm:text-2xl">
            <CalendarHeart className="h-6 w-6 text-[var(--primary)]" />
            {t('pillar.period.title')}
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t('pillar.period.desc')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => logPeriodStart(todayIso)}
            className="sc-btn sc-btn-ghost sc-btn-sm"
          >
            <Droplets className="h-4 w-4 text-[var(--primary)]" />
            Log Period Start Today
          </button>
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `I am on cycle day ${cycleStats.cycleDay} (${cycleStats.phase.name} phase) of a ${data.cycleLength}-day cycle.${
                  selectedLog.symptoms.length > 0
                    ? ` Recent symptoms: ${selectedLog.symptoms.join(', ')}.`
                    : ''
                } Please share practical food, comfort, and movement tips for this phase.`,
              )
            }
            className="sc-btn sc-btn-primary sc-btn-sm"
          >
            <Sparkles className="h-4 w-4" />
            Ask AI about my phase
          </button>
        </div>
      </div>

      <SubTabBar
        items={PERIOD_TABS}
        active={subTab}
        onChange={setSubTab}
        ariaLabel="Period tracking sections"
      />

      {subTab === 'overview' && (
      /* Top stats + phase insights */
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="rounded-3xl border border-[var(--edge-2)] bg-[var(--glass-2)] p-5">
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-[var(--chip)] p-3">
              <p className="text-[0.7rem] font-semibold text-[var(--muted)]">Cycle day</p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-[var(--text)] tabular-nums">
                Day {cycleStats.cycleDay}
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--chip)] p-3">
              <p className="text-[0.7rem] font-semibold text-[var(--muted)]">Current phase</p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-[var(--primary)]">
                {cycleStats.phase.name}
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--chip)] p-3">
              <p className="text-[0.7rem] font-semibold text-[var(--muted)]">
                {cycleStats.isLate ? 'Period late' : 'Next period'}
              </p>
              <p className="font-display mt-0.5 text-lg font-extrabold text-[var(--text)] tabular-nums">
                {cycleStats.isLate
                  ? `+${cycleStats.lateBy}d`
                  : `${Math.max(0, cycleStats.daysUntilNext)}d`}
              </p>
              <p className="text-[0.68rem] text-[var(--muted)]">
                {formatReadable(cycleStats.nextPeriodIso)}
              </p>
            </div>
            <div className="rounded-2xl bg-[var(--chip)] p-3">
              <p className="text-[0.7rem] font-semibold text-[var(--muted)]">Fertile window</p>
              <p className="font-display mt-0.5 text-sm font-extrabold text-[var(--secondary)] tabular-nums">
                {formatReadable(cycleStats.fertileStartIso)}–{formatReadable(cycleStats.fertileEndIso)}
              </p>
              <p className="text-[0.68rem] text-[var(--muted)]">
                Ovul. ~{formatReadable(cycleStats.ovulationIso)}
              </p>
            </div>
          </div>

          <HormonePhaseBar
            cycleDay={cycleStats.cycleDay}
            cycleLength={data.cycleLength}
            periodLength={data.periodLength}
            ovulationOffset={cycleStats.ovulationOffset}
          />

          <p className="mb-3 text-sm leading-relaxed text-[var(--text)]">
            <strong className="font-display text-[var(--primary)]">
              {cycleStats.phase.name} phase:
            </strong>{' '}
            {cycleStats.phase.summary}
          </p>
          <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-3">
            <div className="rounded-xl bg-[var(--chip)] p-3">
              <p className="font-bold text-[var(--text)]">Energy</p>
              <p className="mt-0.5 text-[var(--muted)]">{cycleStats.phase.energy}</p>
            </div>
            <div className="rounded-xl bg-[var(--chip)] p-3">
              <p className="font-bold text-[var(--text)]">Nutrition</p>
              <p className="mt-0.5 text-[var(--muted)]">{cycleStats.phase.nutrition}</p>
            </div>
            <div className="rounded-xl bg-[var(--chip)] p-3">
              <p className="font-bold text-[var(--text)]">Movement</p>
              <p className="mt-0.5 text-[var(--muted)]">{cycleStats.phase.movement}</p>
            </div>
          </div>
        </div>

        {/* Cycle settings */}
        <div className="flex flex-col justify-between rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div>
            <h4 className="font-display mb-3 text-sm font-bold text-[var(--text)]">
              Cycle Settings
            </h4>
            <div className="space-y-3">
              <div>
                <label htmlFor="lastPeriodDate" className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                  Last period start date
                </label>
                <input
                  id="lastPeriodDate"
                  type="date"
                  value={data.lastPeriodStart}
                  onChange={(e) => {
                    if (e.target.value) logPeriodStart(e.target.value);
                  }}
                  className="sc-input bg-[var(--glass-2)] py-2.5 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cycleLenInput" className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                    Cycle length (days)
                  </label>
                  <input
                    id="cycleLenInput"
                    type="number"
                    min={21}
                    max={40}
                    value={data.cycleLength}
                    onChange={(e) =>
                      setData((p) => ({
                        ...p,
                        cycleLength: Math.min(40, Math.max(21, Number(e.target.value) || 28)),
                      }))
                    }
                    className="sc-input bg-[var(--glass-2)] py-2.5 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="periodLenInput" className="mb-1 block text-xs font-semibold text-[var(--muted)]">
                    Period length (days)
                  </label>
                  <input
                    id="periodLenInput"
                    type="number"
                    min={2}
                    max={8}
                    value={data.periodLength}
                    onChange={(e) =>
                      setData((p) => ({
                        ...p,
                        periodLength: Math.min(8, Math.max(2, Number(e.target.value) || 5)),
                      }))
                    }
                    className="sc-input bg-[var(--glass-2)] py-2.5 text-xs tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>

          <p className="mt-4 text-[0.7rem] leading-relaxed text-[var(--muted)]">
            Estimates are for wellness tracking and are not a method of contraception.
          </p>
        </div>
      </div>
      )}

      {subTab === 'calendar' && (
      /* Calendar + Daily log */
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_1fr]">
        {/* Interactive monthly calendar */}
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h4 className="font-display text-base font-bold text-[var(--text)]">
              {MONTHS_LONG[viewMonth]} {viewYear}
            </h4>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="sc-icon-btn h-8 w-8 bg-[var(--glass-2)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                  setSelectedDate(todayIso);
                }}
                className="cursor-pointer rounded-full border border-[var(--edge-hairline)] bg-[var(--glass-2)] px-3 py-1 text-xs font-bold text-[var(--text)] hover:border-[var(--primary)]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="sc-icon-btn h-8 w-8 bg-[var(--glass-2)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-1.5 grid grid-cols-7 text-center text-[0.7rem] font-bold text-[var(--muted)]">
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-1">
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.iso || cell.day === null) {
                return <div key={`empty-${idx}`} className="h-10 sm:h-11" />;
              }
              const iso = cell.iso;
              const kind = classifyDate(iso);
              const isToday = iso === todayIso;
              const isSelected = iso === selectedDate;
              const hasLog = Boolean(data.logs[iso]);

              let cellStyle = 'bg-[var(--glass-2)] text-[var(--text)] border-transparent';
              let marker = '';
              if (kind === 'period') {
                cellStyle = 'bg-rose-500/85 text-white border-rose-500 font-extrabold';
                marker = '●';
              } else if (kind === 'predicted') {
                cellStyle = 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-dashed border-rose-400';
                marker = '○';
              } else if (kind === 'ovulation') {
                cellStyle = 'bg-teal-500 text-white border-teal-500 font-extrabold';
                marker = '★';
              } else if (kind === 'fertile') {
                cellStyle = 'bg-teal-500/15 text-teal-800 dark:text-teal-200 border-teal-400/50';
                marker = '◆';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  aria-label={`${formatFull(iso)}${kind !== 'normal' ? `, ${kind}` : ''}${
                    hasLog ? ', has log' : ''
                  }`}
                  aria-pressed={isSelected}
                  className={`relative flex h-10 cursor-pointer flex-col items-center justify-center rounded-xl border text-xs transition-transform hover:scale-[1.04] sm:h-11 ${cellStyle} ${
                    isSelected ? 'ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--bg)]' : ''
                  } ${isToday && !isSelected ? 'ring-1 ring-[var(--text)]' : ''}`}
                >
                  <span className="tabular-nums leading-none">{cell.day}</span>
                  {(marker || hasLog) && (
                    <span className="mt-0.5 flex items-center gap-0.5 text-[0.52rem] leading-none opacity-90">
                      {marker && <span aria-hidden="true">{marker}</span>}
                      {hasLog && <span aria-hidden="true">✓</span>}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-[var(--edge-hairline)] pt-3 text-[0.7rem] font-semibold text-[var(--muted)]">
            <span className="flex items-center gap-1">
              <span className="text-rose-500" aria-hidden="true">●</span> Period
            </span>
            <span className="flex items-center gap-1">
              <span className="text-rose-400" aria-hidden="true">○</span> Predicted
            </span>
            <span className="flex items-center gap-1">
              <span className="text-teal-500" aria-hidden="true">◆</span> Fertile
            </span>
            <span className="flex items-center gap-1">
              <span className="text-teal-500" aria-hidden="true">★</span> Ovulation
            </span>
            <span className="flex items-center gap-1">
              <span className="text-[var(--text)]" aria-hidden="true">✓</span> Logged
            </span>
          </div>
        </div>

        {/* Daily log for selected date */}
        <div className="flex flex-col rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-base font-bold text-[var(--text)]">
                Daily Log · {selectedDate === todayIso ? 'Today' : formatFull(selectedDate)}
              </h4>
              <p className="text-xs text-[var(--muted)]">Changes save automatically.</p>
            </div>
            <button
              type="button"
              onClick={() => logPeriodStart(selectedDate)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--edge-2)] bg-[var(--glass-2)] px-3 py-1 text-xs font-bold text-[var(--primary)] hover:border-[var(--primary)]"
            >
              <Plus className="h-3 w-3" />
              Mark start
            </button>
          </div>

          <p className="mb-1.5 text-xs font-bold text-[var(--muted)]">Flow</p>
          <div className="mb-4 flex flex-wrap gap-1.5">
            {FLOW_LEVELS.map((level) => {
              const active = selectedLog.flow === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => updateSelectedLog({ flow: level })}
                  className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                    active
                      ? 'border-transparent bg-[var(--primary)] text-white'
                      : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--text)] hover:border-[var(--primary)]'
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>

          <p className="mb-1.5 text-xs font-bold text-[var(--muted)]">Symptoms &amp; mood</p>
          <div className="mb-4 flex flex-wrap gap-1.5">
            {SYMPTOMS.map((sym) => {
              const active = selectedLog.symptoms.includes(sym);
              return (
                <button
                  key={sym}
                  type="button"
                  onClick={() => toggleSymptom(sym)}
                  aria-pressed={active}
                  className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-transparent bg-[var(--secondary)] text-white'
                      : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)] hover:border-[var(--secondary)] hover:text-[var(--text)]'
                  }`}
                >
                  {sym}
                </button>
              );
            })}
          </div>

          <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div>
              <label htmlFor="periodPain" className="mb-1 flex justify-between text-[0.7rem] font-bold text-[var(--muted)]">
                <span>Pain / cramps</span>
                <span className="text-[var(--text)] tabular-nums">{selectedLog.pain ?? 0}/10</span>
              </label>
              <input
                id="periodPain"
                type="range"
                min={0}
                max={10}
                value={selectedLog.pain ?? 0}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updateSelectedLog({ pain: v > 0 ? v : undefined });
                }}
                className="sc-range"
                style={{ ['--pct' as string]: `${((selectedLog.pain ?? 0) / 10) * 100}%` }}
              />
            </div>
            <div>
              <label htmlFor="periodMucus" className="mb-1 block text-[0.7rem] font-bold text-[var(--muted)]">
                Cervical mucus
              </label>
              <select
                id="periodMucus"
                value={selectedLog.mucus ?? ''}
                onChange={(e) => updateSelectedLog({ mucus: e.target.value || undefined })}
                className="sc-input bg-[var(--glass-2)] py-1.5 text-xs"
              >
                <option value="">Not logged</option>
                <option value="Dry">Dry</option>
                <option value="Sticky">Sticky</option>
                <option value="Creamy">Creamy</option>
                <option value="Watery">Watery</option>
                <option value="Egg-white">Egg-white (fertile)</option>
              </select>
            </div>
            <div>
              <label htmlFor="periodSleep" className="mb-1 block text-[0.7rem] font-bold text-[var(--muted)]">
                Sleep quality
              </label>
              <select
                id="periodSleep"
                value={selectedLog.sleep ?? ''}
                onChange={(e) => updateSelectedLog({ sleep: e.target.value || undefined })}
                className="sc-input bg-[var(--glass-2)] py-1.5 text-xs"
              >
                <option value="">Not logged</option>
                <option value="Restful">Restful</option>
                <option value="Okay">Okay</option>
                <option value="Interrupted">Interrupted</option>
                <option value="Poor">Poor</option>
              </select>
            </div>
          </div>

          <label htmlFor="periodDayNote" className="mb-1 text-xs font-bold text-[var(--muted)]">
            Personal note
          </label>
          <textarea
            id="periodDayNote"
            rows={2}
            value={selectedLog.note}
            onChange={(e) => updateSelectedLog({ note: e.target.value })}
            placeholder="Sleep, cramps, cravings, medication…"
            className="sc-input resize-none bg-[var(--glass-2)] py-2.5 text-xs"
          />

          {data.logs[selectedDate] && (
            <button
              type="button"
              onClick={() =>
                updateSelectedLog({ flow: 'None', symptoms: [], note: '', pain: undefined, mucus: undefined, sleep: undefined })
              }
              className="mt-2 self-end text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
            >
              Clear this day
            </button>
          )}
        </div>
      </div>
      )}

      {subTab === 'insights' && (
        <div className="space-y-5">
          <PeriodInsightsPanel
            starts={data.starts}
            logs={data.logs}
            cycleLength={data.cycleLength}
            periodLength={data.periodLength}
            averageCycle={averageCycle}
          />
      {/* Cycle history + recent logs */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-sm font-bold text-[var(--text)]">Cycle History</h4>
            {averageCycle !== null && (
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-[var(--secondary)] tabular-nums">
                  Avg: {averageCycle} days
                </span>
                {averageCycle !== data.cycleLength && (
                  <button
                    type="button"
                    onClick={() => setData((p) => ({ ...p, cycleLength: averageCycle }))}
                    className="cursor-pointer font-bold text-[var(--primary)] hover:underline"
                  >
                    Apply
                  </button>
                )}
              </div>
            )}
          </div>
          <ul className="space-y-1.5 text-xs">
            {data.starts.map((start, idx) => {
              const prevStart = data.starts[idx + 1];
              const len = prevStart
                ? Math.round((parseIsoUtc(prevStart) - parseIsoUtc(start)) / -DAY_MS)
                : null;
              return (
                <li
                  key={start}
                  className="flex items-center justify-between rounded-xl bg-[var(--glass-2)] px-3 py-2"
                >
                  <span className="font-semibold text-[var(--text)]">{formatFull(start)}</span>
                  <div className="flex items-center gap-3">
                    {len !== null && (
                      <span className="text-[var(--muted)] tabular-nums">{len}d from prior</span>
                    )}
                    {data.starts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePeriodStart(start)}
                        aria-label={`Remove ${formatFull(start)}`}
                        className="cursor-pointer text-[var(--muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <h4 className="font-display mb-3 text-sm font-bold text-[var(--text)]">
            Recent Logged Entries
          </h4>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">
              Tap any date on the calendar to log flow, symptoms, or a short note.
            </p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {recentLogs.map(([iso, log]) => (
                <li key={iso}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(iso);
                      const [y, m] = iso.split('-').map(Number);
                      if (y && m) {
                        setViewYear(y);
                        setViewMonth(m - 1);
                      }
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl bg-[var(--glass-2)] px-3 py-2 text-left transition-colors hover:border-[var(--primary)]"
                  >
                    <span className="shrink-0 font-bold text-[var(--text)]">{formatFull(iso)}</span>
                    <span className="truncate text-[var(--muted)]">
                      {[
                        log.flow !== 'None' ? `${log.flow} flow` : '',
                        ...log.symptoms.slice(0, 3),
                        log.note.trim() ? log.note.trim() : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
        </div>
      )}

      {subTab === 'pcos' && <PeriodPcosFertilityPanel todayIso={todayIso} />}

      {subTab === 'hygiene' && <PeriodHygienePanel />}
    </div>
  );
}
