import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ClipboardList,
  Copy,
  Eye,
  HandHeart,
  Heart,
  Pill,
  Plus,
  RotateCcw,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { CARETAKERS, CARETAKER_CATEGORIES } from '../../data/shecares';
import type { CaretakerCategory, CaretakerProfile, ShiftType } from '../../data/shecares';
import { useLanguage } from '../../i18n/LanguageContext';
import { LANGUAGES } from '../../i18n/translations';
import { SubTabBar } from './SubTabBar';
import {
  CareActivityLog,
  CaretakerCostEstimator,
  CaretakerProfileModal,
  PhrasebookPanel,
  VettingAndInterviewPanel,
  parseHourlyRate,
} from './CaretakerExtras';

type CareSubTab = 'find' | 'duties' | 'handoff' | 'vetting' | 'phrasebook';

const CARE_TABS = [
  { id: 'find', labelKey: 'sub.care.find' },
  { id: 'duties', labelKey: 'sub.care.duties' },
  { id: 'handoff', labelKey: 'sub.care.handoff' },
  { id: 'vetting', labelKey: 'sub.care.vetting' },
  { id: 'phrasebook', labelKey: 'sub.care.phrasebook' },
] as const;

interface CaretakerModuleProps {
  onRequestCaretaker: (caretaker: CaretakerProfile) => void;
}

type DutyShift = 'Morning' | 'Afternoon' | 'Night';

interface DutyItem {
  id: string;
  title: string;
  shift: DutyShift;
  done: boolean;
}

interface MedItem {
  id: string;
  name: string;
  dosage: string;
  time: string;
  taken: boolean;
}

interface CaretakerStorage {
  savedIds: string[];
  duties: DutyItem[];
  meds: MedItem[];
  handoffNote: string;
}

const STORAGE_KEY = 'shecares-caretaker-v1';
const SHIFT_FILTERS: Array<'all' | ShiftType> = ['all', 'Day', 'Night', 'Live-in / 24h', 'Hourly'];

function loadInitial(): CaretakerStorage {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CaretakerStorage>;
      return {
        savedIds: Array.isArray(parsed.savedIds)
          ? parsed.savedIds.filter((s): s is string => typeof s === 'string')
          : [],
        duties: Array.isArray(parsed.duties) ? parsed.duties.slice(0, 30) : [],
        meds: Array.isArray(parsed.meds) ? parsed.meds.slice(0, 20) : [],
        handoffNote: typeof parsed.handoffNote === 'string' ? parsed.handoffNote : '',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    savedIds: ['ct-1'],
    duties: [
      { id: 'd-1', title: 'Warm breakfast & hydration carafe', shift: 'Morning', done: false },
      { id: 'd-2', title: 'Gentle 10-minute assisted walk', shift: 'Afternoon', done: false },
      { id: 'd-3', title: 'Sanitize bottles & prep overnight tray', shift: 'Night', done: false },
    ],
    meds: [
      { id: 'm-1', name: 'Iron + Vitamin C', dosage: '1 tablet', time: '09:00', taken: false },
      { id: 'm-2', name: 'Calcium + D3', dosage: '500 mg', time: '20:30', taken: false },
    ],
    handoffNote: 'Rested well after lunch. Prefers warm ginger water in the evening.',
  };
}

export function CaretakerModule({ onRequestCaretaker }: CaretakerModuleProps) {
  const { t } = useLanguage();
  const [subTab, setSubTab] = useState<CareSubTab>('find');
  const [data, setData] = useState<CaretakerStorage>(loadInitial);
  const [category, setCategory] = useState<'all' | CaretakerCategory>('all');
  const [shiftFilter, setShiftFilter] = useState<'all' | ShiftType>('all');
  const [langFilter, setLangFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'exp' | 'rate'>('rating');
  const [savedOnly, setSavedOnly] = useState(false);
  const [viewingCaretaker, setViewingCaretaker] = useState<CaretakerProfile | null>(null);

  // Structured handoff ratings
  const [handoffRatings, setHandoffRatings] = useState({
    sleep: 'Good',
    appetite: 'Good',
    mood: 'Calm',
    comfort: 'Comfortable',
  });

  // Duty form
  const [dutyTitle, setDutyTitle] = useState('');
  const [dutyShift, setDutyShift] = useState<DutyShift>('Morning');

  // Med form
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medTime, setMedTime] = useState('09:00');

  const [copiedNote, setCopiedNote] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }, [data]);

  const filteredCaretakers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = CARETAKERS.filter((ct) => {
      if (category !== 'all' && ct.category !== category) return false;
      if (shiftFilter !== 'all' && !ct.shifts.includes(shiftFilter)) return false;
      if (langFilter !== 'all' && !ct.languages.toLowerCase().includes(langFilter.toLowerCase())) return false;
      if (savedOnly && !data.savedIds.includes(ct.id)) return false;
      if (
        q &&
        !ct.name.toLowerCase().includes(q) &&
        !ct.role.toLowerCase().includes(q) &&
        !ct.skills.some((s) => s.toLowerCase().includes(q)) &&
        !ct.languages.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'exp') return b.exp - a.exp;
      if (sortBy === 'rate') return parseHourlyRate(a.rate) - parseHourlyRate(b.rate);
      return b.rating - a.rating || b.reviews - a.reviews;
    });
  }, [category, shiftFilter, langFilter, searchQuery, sortBy, savedOnly, data.savedIds]);

  const toggleSave = (id: string) => {
    setData((prev) => ({
      ...prev,
      savedIds: prev.savedIds.includes(id)
        ? prev.savedIds.filter((x) => x !== id)
        : [...prev.savedIds, id],
    }));
  };

  const addDuty = () => {
    const title = dutyTitle.trim();
    if (!title) return;
    setData((prev) => ({
      ...prev,
      duties: [...prev.duties, { id: `d-${Date.now()}`, title: title.slice(0, 100), shift: dutyShift, done: false }].slice(0, 30),
    }));
    setDutyTitle('');
  };

  const addMed = () => {
    const name = medName.trim();
    if (!name) return;
    setData((prev) => ({
      ...prev,
      meds: [
        ...prev.meds,
        {
          id: `m-${Date.now()}`,
          name: name.slice(0, 60),
          dosage: medDosage.trim().slice(0, 30) || '1 dose',
          time: medTime || '09:00',
          taken: false,
        },
      ].slice(0, 20),
    }));
    setMedName('');
    setMedDosage('');
  };

  const copyHandoff = async () => {
    const dutiesSummary = data.duties
      .map((d) => `${d.done ? '[x]' : '[ ]'} (${d.shift}) ${d.title}`)
      .join('\n');
    const medsSummary = data.meds
      .map((m) => `${m.taken ? '[Taken]' : '[Due]'} ${m.time} — ${m.name} (${m.dosage})`)
      .join('\n');
    const text = [
      'SheCares Shift Handoff Note',
      `Status: Sleep ${handoffRatings.sleep} · Appetite ${handoffRatings.appetite} · Mood ${handoffRatings.mood} · Comfort ${handoffRatings.comfort}`,
      '',
      data.handoffNote.trim() || 'No extra notes.',
      '',
      'Daily Duties:',
      dutiesSummary || 'None listed.',
      '',
      'Medications & Supplements:',
      medsSummary || 'None listed.',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNote(true);
      window.setTimeout(() => setCopiedNote(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const doneDuties = data.duties.filter((d) => d.done).length;
  const takenMeds = data.meds.filter((m) => m.taken).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)] sm:text-2xl">
          <HandHeart className="h-6 w-6 text-[var(--primary)]" />
          {t('pillar.caretaker.title')}
        </h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {t('pillar.caretaker.desc')}
        </p>
      </div>

      <SubTabBar
        items={CARE_TABS}
        active={subTab}
        onChange={setSubTab}
        ariaLabel="Caretaker support sections"
      />

      {subTab === 'find' && (
        <div className="space-y-5">
      {/* Filters */}
      <div className="space-y-3 rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-4">
        <div className="flex flex-wrap gap-1.5">
          {CARETAKER_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'border-transparent bg-[var(--primary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)] hover:border-[var(--primary)] hover:text-[var(--text)]'
                }`}
              >
                {cat === 'all' ? 'All care types' : cat}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--edge-hairline)] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {SHIFT_FILTERS.map((sh) => {
              const active = shiftFilter === sh;
              return (
                <button
                  key={sh}
                  type="button"
                  onClick={() => setShiftFilter(sh)}
                  className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-transparent bg-[var(--secondary)] text-white'
                      : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {sh === 'all' ? 'All shifts' : sh}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            aria-pressed={savedOnly}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1 text-xs font-bold transition-colors ${
              savedOnly
                ? 'border-transparent bg-[var(--primary)] text-white'
                : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--text)] hover:border-[var(--primary)]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`} />
            Saved ({data.savedIds.length})
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 border-t border-[var(--edge-hairline)] pt-3 sm:grid-cols-3">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, skill, or language…"
            className="sc-input bg-[var(--glass-2)] py-1.5 text-xs"
          />
          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            aria-label="Filter by spoken language"
            className="sc-input bg-[var(--glass-2)] py-1.5 text-xs"
          >
            <option value="all">All 7 languages</option>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.name}>
                {l.name} ({l.nativeName})
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'rating' | 'exp' | 'rate')}
            aria-label="Sort caretakers"
            className="sc-input bg-[var(--glass-2)] py-1.5 text-xs"
          >
            <option value="rating">Sort: Highest Rated</option>
            <option value="exp">Sort: Most Experienced</option>
            <option value="rate">Sort: Lowest Rate</option>
          </select>
        </div>
      </div>

      {/* Directory grid */}
      {filteredCaretakers.length === 0 ? (
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-8 text-center text-sm text-[var(--muted)]">
          No caretakers match those filters. Try switching the shift or care type.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCaretakers.map((ct) => {
            const isSaved = data.savedIds.includes(ct.id);
            return (
              <article
                key={ct.id}
                className="flex flex-col rounded-3xl border border-[var(--edge-hairline)] bg-[var(--glass-2)] p-5 transition-transform duration-300 hover:-translate-y-1 hover:border-[var(--edge-2)]"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="font-display grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-sm font-extrabold text-white"
                      style={{ background: ct.gradient }}
                    >
                      {ct.ini}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-display truncate text-base font-bold text-[var(--text)]">
                        {ct.name}
                      </h4>
                      <p className="truncate text-xs font-semibold text-[var(--primary)]">
                        {ct.role}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSave(ct.id)}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? `Remove ${ct.name} from saved` : `Save ${ct.name}`}
                    className={`sc-icon-btn h-8 w-8 shrink-0 ${
                      isSaved ? 'border-[var(--primary)] text-[var(--primary)]' : ''
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <p className="mb-3 text-xs leading-relaxed text-[var(--muted)]">{ct.bio}</p>

                <dl className="mb-3 space-y-1 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--muted)]">Experience</dt>
                    <dd className="font-bold text-[var(--text)] tabular-nums">{ct.exp} yrs</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--muted)]">Shifts</dt>
                    <dd className="text-right font-semibold text-[var(--text)]">
                      {ct.shifts.join(', ')}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--muted)]">Languages</dt>
                    <dd className="truncate text-right font-medium text-[var(--text)]">
                      {ct.languages}
                    </dd>
                  </div>
                </dl>

                <p className="mb-3 text-[0.72rem] leading-snug text-[var(--muted)]">
                  {ct.skills.join(' · ')}
                </p>

                <div className="mb-4 flex items-center justify-between gap-2 border-t border-[var(--edge-hairline)] pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--secondary)]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    ID &amp; background checked
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[var(--text)] tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {ct.rating} ({ct.reviews})
                  </span>
                </div>

                <div className="mt-auto flex items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-extrabold text-[var(--text)] tabular-nums">
                      {ct.rate}
                    </p>
                    <p
                      className={`text-[0.68rem] font-bold ${
                        ct.available
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      {ct.available ? 'Available this week' : 'Next opening: next wk'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewingCaretaker(ct)}
                      aria-label={`View ${ct.name} profile`}
                      className="sc-icon-btn h-9 w-9"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestCaretaker(ct)}
                      className="sc-btn sc-btn-primary sc-btn-sm"
                    >
                      Request
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
          <CaretakerCostEstimator />
        </div>
      )}

      {subTab === 'duties' && (
        <div className="space-y-5">
      {/* Daily coordination tools */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Shift & Duty Tracker */}
        <div className="flex flex-col rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="font-display flex items-center gap-2 text-sm font-bold text-[var(--text)]">
              <ClipboardList className="h-4 w-4 text-[var(--primary)]" />
              Daily Duty Tracker
            </h4>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-[var(--muted)] tabular-nums">
                {doneDuties}/{data.duties.length}
              </span>
              {doneDuties > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setData((p) => ({ ...p, duties: p.duties.map((d) => ({ ...d, done: false })) }))
                  }
                  aria-label="Reset completed duties"
                  title="Reset duties"
                  className="cursor-pointer text-[var(--primary)] hover:underline"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <ul className="mb-3 max-h-[200px] space-y-1.5 overflow-y-auto pr-1 text-xs">
            {data.duties.map((duty) => (
              <li
                key={duty.id}
                className="flex items-start justify-between gap-2 rounded-xl bg-[var(--glass-2)] px-3 py-2"
              >
                <label className="flex flex-1 cursor-pointer items-start gap-2">
                  <input
                    type="checkbox"
                    checked={duty.done}
                    onChange={() =>
                      setData((p) => ({
                        ...p,
                        duties: p.duties.map((d) => (d.id === duty.id ? { ...d, done: !d.done } : d)),
                      }))
                    }
                    className="mt-0.5 h-3.5 w-3.5 accent-[var(--primary)]"
                  />
                  <div>
                    <span className={duty.done ? 'text-[var(--muted)] line-through' : 'font-medium text-[var(--text)]'}>
                      {duty.title}
                    </span>
                    <span className="block text-[0.66rem] font-bold text-[var(--secondary)]">
                      {duty.shift}
                    </span>
                  </div>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setData((p) => ({ ...p, duties: p.duties.filter((d) => d.id !== duty.id) }))
                  }
                  aria-label="Delete duty"
                  className="cursor-pointer p-0.5 text-[var(--muted)] hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addDuty();
            }}
            className="mt-auto space-y-2"
          >
            <input
              type="text"
              value={dutyTitle}
              onChange={(e) => setDutyTitle(e.target.value)}
              placeholder="Add a care task…"
              className="sc-input bg-[var(--glass-2)] py-2 text-xs"
            />
            <div className="flex gap-1.5">
              <select
                value={dutyShift}
                onChange={(e) => setDutyShift(e.target.value as DutyShift)}
                aria-label="Task shift"
                className="sc-input flex-1 bg-[var(--glass-2)] py-2 text-xs"
              >
                <option value="Morning">Morning</option>
                <option value="Afternoon">Afternoon</option>
                <option value="Night">Night</option>
              </select>
              <button type="submit" className="sc-btn sc-btn-ghost sc-btn-sm">
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </form>
        </div>

        {/* Medication & Supplement Schedule */}
        <div className="flex flex-col rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="font-display flex items-center gap-2 text-sm font-bold text-[var(--text)]">
              <Pill className="h-4 w-4 text-[var(--secondary)]" />
              Meds &amp; Supplements
            </h4>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-[var(--muted)] tabular-nums">
                {takenMeds}/{data.meds.length}
              </span>
              {takenMeds > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setData((p) => ({ ...p, meds: p.meds.map((m) => ({ ...m, taken: false })) }))
                  }
                  aria-label="Reset taken status for today"
                  title="Reset day"
                  className="cursor-pointer text-[var(--primary)] hover:underline"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <ul className="mb-3 max-h-[200px] space-y-1.5 overflow-y-auto pr-1 text-xs">
            {data.meds.map((med) => (
              <li
                key={med.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[var(--glass-2)] px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    setData((p) => ({
                      ...p,
                      meds: p.meds.map((m) => (m.id === med.id ? { ...m, taken: !m.taken } : m)),
                    }))
                  }
                  className="flex flex-1 cursor-pointer items-center gap-2 text-left"
                >
                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                      med.taken
                        ? 'border-transparent bg-[var(--secondary)] text-white'
                        : 'border-[var(--edge-hairline)] bg-[var(--chip)]'
                    }`}
                  >
                    {med.taken && <Check className="h-3 w-3" />}
                  </span>
                  <div className="min-w-0">
                    <p className={`truncate font-bold ${med.taken ? 'text-[var(--muted)] line-through' : 'text-[var(--text)]'}`}>
                      {med.name}
                    </p>
                    <p className="text-[0.66rem] text-[var(--muted)] tabular-nums">
                      {med.dosage} · {med.time}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setData((p) => ({ ...p, meds: p.meds.filter((m) => m.id !== med.id) }))
                  }
                  aria-label="Delete medication"
                  className="cursor-pointer p-0.5 text-[var(--muted)] hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMed();
            }}
            className="mt-auto space-y-2"
          >
            <input
              type="text"
              value={medName}
              onChange={(e) => setMedName(e.target.value)}
              placeholder="Medicine or supplement…"
              className="sc-input bg-[var(--glass-2)] py-2 text-xs"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={medDosage}
                onChange={(e) => setMedDosage(e.target.value)}
                placeholder="Dose"
                className="sc-input w-24 bg-[var(--glass-2)] py-2 text-xs"
              />
              <input
                type="time"
                value={medTime}
                onChange={(e) => setMedTime(e.target.value)}
                aria-label="Time"
                className="sc-input flex-1 bg-[var(--glass-2)] py-2 text-xs"
              />
              <button
                type="submit"
                aria-label="Add medication"
                className="sc-icon-btn h-9 w-9 shrink-0 bg-[var(--secondary)] text-white"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
          <CareActivityLog />
        </div>
      )}

      {subTab === 'handoff' && (
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <h4 className="font-display mb-1 text-base font-bold text-[var(--text)]">
            Shift Handoff Note
          </h4>
          <p className="mb-4 text-xs text-[var(--muted)]">
            Capture sleep, appetite, mood, and comfort alongside notes—copied together with today&apos;s duties and medicines.
          </p>
          <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
            {(
              [
                ['sleep', 'Sleep', ['Great', 'Good', 'Fair', 'Restless']],
                ['appetite', 'Appetite', ['Strong', 'Good', 'Light', 'Low']],
                ['mood', 'Mood', ['Bright', 'Calm', 'Tired', 'Fussy / Low']],
                ['comfort', 'Comfort', ['Comfortable', 'Mild pain', 'Needs extra rest']],
              ] as const
            ).map(([key, label, opts]) => (
              <div key={key}>
                <label htmlFor={`ho-${key}`} className="mb-1 block font-bold text-[var(--muted)]">
                  {label}
                </label>
                <select
                  id={`ho-${key}`}
                  value={handoffRatings[key]}
                  onChange={(e) => setHandoffRatings((p) => ({ ...p, [key]: e.target.value }))}
                  className="sc-input bg-[var(--glass-2)] py-2 text-xs"
                >
                  {opts.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <textarea
            rows={7}
            value={data.handoffNote}
            onChange={(e) => setData((p) => ({ ...p, handoffNote: e.target.value }))}
            placeholder="Write handoff notes for the next caretaker or family member…"
            className="sc-input resize-y bg-[var(--glass-2)] text-xs leading-relaxed"
          />
          <button
            type="button"
            onClick={() => void copyHandoff()}
            className="sc-btn sc-btn-primary sc-btn-sm mt-3"
          >
            {copiedNote ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copiedNote ? 'Handoff Note Copied' : 'Copy Full Handoff Note'}
          </button>
        </div>
      )}

      {subTab === 'vetting' && <VettingAndInterviewPanel />}

      {subTab === 'phrasebook' && <PhrasebookPanel />}

      <CaretakerProfileModal
        caretaker={viewingCaretaker}
        isSaved={viewingCaretaker ? data.savedIds.includes(viewingCaretaker.id) : false}
        onClose={() => setViewingCaretaker(null)}
        onToggleSave={toggleSave}
        onRequest={onRequestCaretaker}
      />
    </div>
  );
}
