import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  Check,
  Copy,
  Heart,
  Languages,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  CAREGIVER_PHRASEBOOK,
  CARETAKER_INTERVIEW_QUESTIONS,
  CARETAKER_VETTING_CHECKLIST,
  HOUSE_RULES_TEMPLATE,
} from '../../data/hubDetails';
import type { PhraseCategory } from '../../data/hubDetails';
import { CARETAKERS } from '../../data/shecares';
import type { CaretakerProfile } from '../../data/shecares';
import { useLanguage } from '../../i18n/LanguageContext';
import { getLanguageMeta, LANGUAGES } from '../../i18n/translations';
import type { LanguageCode } from '../../i18n/translations';

const EXTRA_KEY = 'shecares-care-extra-v1';

type LogKind = 'Feed' | 'Diaper' | 'Nap' | 'Vitals' | 'Note';

interface ActivityEntry {
  id: string;
  time: string;
  kind: LogKind;
  detail: string;
}

interface CareExtraStorage {
  activities: ActivityEntry[];
  vetChecked: Record<string, boolean>;
  interviewNotes: Record<string, string>;
}

const DEFAULT_EXTRA: CareExtraStorage = { activities: [], vetChecked: {}, interviewNotes: {} };

function loadExtra(): CareExtraStorage {
  try {
    const raw = localStorage.getItem(EXTRA_KEY);
    if (!raw) return DEFAULT_EXTRA;
    const p = JSON.parse(raw) as Partial<CareExtraStorage>;
    return {
      activities: Array.isArray(p.activities) ? p.activities.slice(0, 50) : [],
      vetChecked: p.vetChecked && typeof p.vetChecked === 'object' ? p.vetChecked : {},
      interviewNotes: p.interviewNotes && typeof p.interviewNotes === 'object' ? p.interviewNotes : {},
    };
  } catch {
    return DEFAULT_EXTRA;
  }
}

function useCareExtra() {
  const [extra, setExtra] = useState<CareExtraStorage>(loadExtra);
  useEffect(() => {
    try {
      localStorage.setItem(EXTRA_KEY, JSON.stringify(extra));
    } catch {
      // Ignore storage errors
    }
  }, [extra]);
  return [extra, setExtra] as const;
}

export function parseHourlyRate(rate: string): number {
  const n = Number(rate.replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : 15;
}

export function CaretakerCostEstimator() {
  const [hourlyRate, setHourlyRate] = useState(16);
  const [hoursPerDay, setHoursPerDay] = useState(8);
  const [daysPerWeek, setDaysPerWeek] = useState(6);

  const daily = hourlyRate * hoursPerDay;
  const weekly = daily * daysPerWeek;
  const monthly = Math.round(weekly * 4.33);

  return (
    <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
          <Calculator className="h-4 w-4 text-[var(--secondary)]" />
          Care Cost Estimator
        </h4>
        <select
          aria-label="Fill rate from caretaker"
          onChange={(e) => {
            const ct = CARETAKERS.find((c) => c.id === e.target.value);
            if (ct) setHourlyRate(parseHourlyRate(ct.rate));
          }}
          defaultValue=""
          className="sc-input w-56 bg-[var(--glass-2)] py-1.5 text-xs"
        >
          <option value="">Pick a caretaker rate…</option>
          {CARETAKERS.map((ct) => (
            <option key={ct.id} value={ct.id}>
              {ct.name} ({ct.rate})
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="grid grid-cols-3 gap-2.5 text-xs">
          <div>
            <label htmlFor="estRate" className="mb-1 block font-semibold text-[var(--muted)]">
              Rate ($/hr)
            </label>
            <input
              id="estRate"
              type="number"
              min={1}
              max={200}
              value={hourlyRate}
              onChange={(e) => setHourlyRate(Math.max(1, Number(e.target.value) || 1))}
              className="sc-input bg-[var(--glass-2)] py-2 tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="estHours" className="mb-1 block font-semibold text-[var(--muted)]">
              Hours / day
            </label>
            <input
              id="estHours"
              type="number"
              min={1}
              max={24}
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(Math.min(24, Math.max(1, Number(e.target.value) || 1)))}
              className="sc-input bg-[var(--glass-2)] py-2 tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="estDays" className="mb-1 block font-semibold text-[var(--muted)]">
              Days / week
            </label>
            <input
              id="estDays"
              type="number"
              min={1}
              max={7}
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(Math.min(7, Math.max(1, Number(e.target.value) || 1)))}
              className="sc-input bg-[var(--glass-2)] py-2 tabular-nums"
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-2xl bg-[var(--glass-2)] p-3">
            <p className="text-[0.68rem] text-[var(--muted)]">Daily</p>
            <p className="font-display mt-0.5 text-base font-extrabold text-[var(--text)] tabular-nums">${daily}</p>
          </div>
          <div className="rounded-2xl bg-[var(--glass-2)] p-3">
            <p className="text-[0.68rem] text-[var(--muted)]">Weekly</p>
            <p className="font-display mt-0.5 text-base font-extrabold text-[var(--secondary)] tabular-nums">${weekly}</p>
          </div>
          <div className="rounded-2xl bg-[var(--glass-2)] p-3">
            <p className="text-[0.68rem] text-[var(--muted)]">Monthly</p>
            <p className="font-display mt-0.5 text-base font-extrabold text-[var(--primary)] tabular-nums">${monthly}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CaretakerProfileModal({
  caretaker,
  isSaved,
  onClose,
  onToggleSave,
  onRequest,
}: {
  caretaker: CaretakerProfile | null;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (id: string) => void;
  onRequest: (ct: CaretakerProfile) => void;
}) {
  useEffect(() => {
    if (!caretaker) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [caretaker, onClose]);

  if (!caretaker) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${caretaker.name} profile`}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-[var(--edge-2)] bg-[var(--bg)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div
              className="font-display grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-base font-extrabold text-white"
              style={{ background: caretaker.gradient }}
            >
              {caretaker.ini}
            </div>
            <div>
              <h4 className="font-display text-lg font-extrabold text-[var(--text)]">{caretaker.name}</h4>
              <p className="text-xs font-semibold text-[var(--primary)]">{caretaker.role}</p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[var(--text)] tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {caretaker.rating} ({caretaker.reviews} reviews) · {caretaker.exp} yrs exp
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close profile" className="sc-icon-btn h-9 w-9">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-[var(--text)]">{caretaker.bio}</p>

        <div className="mb-4 grid grid-cols-2 gap-2.5 rounded-2xl bg-[var(--chip)] p-4 text-xs">
          <div>
            <p className="text-[var(--muted)]">Category</p>
            <p className="font-bold text-[var(--text)]">{caretaker.category}</p>
          </div>
          <div>
            <p className="text-[var(--muted)]">Hourly Rate</p>
            <p className="font-bold text-[var(--text)] tabular-nums">{caretaker.rate}</p>
          </div>
          <div>
            <p className="text-[var(--muted)]">Languages</p>
            <p className="font-bold text-[var(--text)]">{caretaker.languages}</p>
          </div>
          <div>
            <p className="text-[var(--muted)]">Shifts</p>
            <p className="font-bold text-[var(--text)]">{caretaker.shifts.join(', ')}</p>
          </div>
        </div>

        <p className="mb-1.5 text-xs font-bold text-[var(--muted)]">Core skills &amp; training</p>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {caretaker.skills.map((sk) => (
            <span
              key={sk}
              className="rounded-full border border-[var(--edge-hairline)] bg-[var(--glass-2)] px-3 py-1 text-xs font-semibold text-[var(--text)]"
            >
              {sk}
            </span>
          ))}
        </div>

        <p className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--secondary)]">
          <ShieldCheck className="h-4 w-4" />
          Government ID checked · Reference interviews verified · Background screened
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onToggleSave(caretaker.id)}
            className="sc-btn sc-btn-ghost sc-btn-sm flex-1"
          >
            <Heart className={`h-4 w-4 ${isSaved ? 'fill-current text-[var(--primary)]' : ''}`} />
            {isSaved ? 'Saved' : 'Save Profile'}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRequest(caretaker);
            }}
            className="sc-btn sc-btn-primary sc-btn-sm flex-1"
          >
            Request {caretaker.name.split(' ')[0]}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CareActivityLog() {
  const [extra, setExtra] = useCareExtra();
  const [kind, setKind] = useState<LogKind>('Feed');
  const [filter, setFilter] = useState<'All' | LogKind>('All');
  const [detail, setDetail] = useState('');
  const [copied, setCopied] = useState(false);

  const add = () => {
    const text = detail.trim();
    if (!text) return;
    const entry: ActivityEntry = {
      id: `act-${Date.now()}`,
      time: new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
      kind,
      detail: text.slice(0, 140),
    };
    setExtra((p) => ({ ...p, activities: [entry, ...p.activities].slice(0, 50) }));
    setDetail('');
  };

  const visible = filter === 'All' ? extra.activities : extra.activities.filter((a) => a.kind === filter);

  const copyLog = async () => {
    const text = visible.map((a) => `[${a.time}] (${a.kind}) ${a.detail}`).join('\n');
    try {
      await navigator.clipboard.writeText(text || 'No care activities logged.');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-display text-base font-bold text-[var(--text)]">
          Baby &amp; Patient Care Log
        </h4>
        <button type="button" onClick={() => void copyLog()} className="sc-btn sc-btn-ghost sc-btn-sm">
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy Log'}
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
        className="mb-3 flex flex-wrap gap-2"
      >
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as LogKind)}
          aria-label="Activity type"
          className="sc-input w-28 bg-[var(--glass-2)] py-2 text-xs"
        >
          {(['Feed', 'Diaper', 'Nap', 'Vitals', 'Note'] as const).map((k) => (
            <option key={k} value={k}>{k}</option>
          ))}
        </select>
        <input
          type="text"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder="e.g. 90 ml warm milk, burped well"
          className="sc-input min-w-[180px] flex-1 bg-[var(--glass-2)] py-2 text-xs"
        />
        <button type="submit" className="sc-btn sc-btn-primary sc-btn-sm">
          <Plus className="h-3.5 w-3.5" />
          Log
        </button>
      </form>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {(['All', 'Feed', 'Diaper', 'Nap', 'Vitals', 'Note'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[0.7rem] font-bold ${
              filter === f
                ? 'border-transparent bg-[var(--secondary)] text-white'
                : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="text-xs text-[var(--muted)]">No entries yet. Log feeds, diapers, naps, or vitals with timestamps.</p>
      ) : (
        <ul className="max-h-[210px] space-y-1.5 overflow-y-auto pr-1 text-xs">
          {visible.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--glass-2)] px-3 py-2">
              <div className="min-w-0">
                <span className="font-bold text-[var(--primary)]">{a.kind}</span>
                <span className="mx-1.5 text-[var(--muted)] tabular-nums">{a.time}</span>
                <span className="text-[var(--text)]">{a.detail}</span>
              </div>
              <button
                type="button"
                onClick={() => setExtra((p) => ({ ...p, activities: p.activities.filter((x) => x.id !== a.id) }))}
                aria-label="Delete entry"
                className="cursor-pointer text-[var(--muted)] hover:text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function VettingAndInterviewPanel() {
  const [extra, setExtra] = useCareExtra();
  const [copiedRules, setCopiedRules] = useState(false);
  const done = CARETAKER_VETTING_CHECKLIST.filter((c) => extra.vetChecked[c.id]).length;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h4 className="font-display text-base font-bold text-[var(--text)]">
            Hiring &amp; Safety Vetting Checklist
          </h4>
          <span className="text-xs font-bold text-[var(--secondary)] tabular-nums">
            {done}/{CARETAKER_VETTING_CHECKLIST.length}
          </span>
        </div>
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 text-xs">
          {CARETAKER_VETTING_CHECKLIST.map((item) => (
            <li key={item.id}>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-[var(--glass-2)] px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={Boolean(extra.vetChecked[item.id])}
                  onChange={() =>
                    setExtra((p) => ({ ...p, vetChecked: { ...p.vetChecked, [item.id]: !p.vetChecked[item.id] } }))
                  }
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[var(--primary)]"
                />
                <span className={extra.vetChecked[item.id] ? 'text-[var(--muted)] line-through' : 'text-[var(--text)]'}>
                  {item.text}
                  {item.essential && (
                    <span className="ml-1 text-[0.65rem] font-extrabold text-[var(--primary)]">· Essential</span>
                  )}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <h4 className="font-display mb-3 text-base font-bold text-[var(--text)]">
          Interview Question Bank (with Notes)
        </h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {CARETAKER_INTERVIEW_QUESTIONS.map((q) => (
            <div key={q.id} className="rounded-2xl bg-[var(--glass-2)] p-3.5 text-xs">
              <span className="font-bold text-[var(--secondary)]">{q.category}</span>
              <p className="mt-0.5 font-semibold text-[var(--text)]">{q.question}</p>
              <input
                type="text"
                value={extra.interviewNotes[q.id] ?? ''}
                onChange={(e) =>
                  setExtra((p) => ({
                    ...p,
                    interviewNotes: { ...p.interviewNotes, [q.id]: e.target.value.slice(0, 200) },
                  }))
                }
                placeholder="Jot candidate's answer…"
                className="sc-input mt-2 bg-[var(--chip)] py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-base font-bold text-[var(--text)]">
            House Rules &amp; Expectations Template
          </h4>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(HOUSE_RULES_TEMPLATE).then(() => {
                setCopiedRules(true);
                window.setTimeout(() => setCopiedRules(false), 1800);
              });
            }}
            className="sc-btn sc-btn-ghost sc-btn-sm"
          >
            {copiedRules ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedRules ? 'Copied Template' : 'Copy Template'}
          </button>
        </div>
        <pre className="whitespace-pre-wrap rounded-2xl bg-[var(--glass-2)] p-4 font-sans text-xs leading-relaxed text-[var(--text)]">
          {HOUSE_RULES_TEMPLATE}
        </pre>
      </div>
    </div>
  );
}

export function PhrasebookPanel() {
  const { language } = useLanguage();
  const [sourceLang, setSourceLang] = useState<LanguageCode>('en');
  const [targetLang, setTargetLang] = useState<LanguageCode>(() => (language === 'en' ? 'hi' : language));
  const [category, setCategory] = useState<'All' | PhraseCategory>('All');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    if (language !== 'en') {
      setTargetLang(language);
    }
  }, [language]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CAREGIVER_PHRASEBOOK.filter((ph) => {
      if (category !== 'All' && ph.category !== category) return false;
      if (!q) return true;
      return (
        ph.text[sourceLang].toLowerCase().includes(q) ||
        ph.text[targetLang].toLowerCase().includes(q) ||
        ph.text.en.toLowerCase().includes(q)
      );
    });
  }, [category, query, sourceLang, targetLang]);

  const speak = (id: string, text: string, lang: LanguageCode) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (speakingId === id) {
      setSpeakingId(null);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = getLanguageMeta(lang).speechLocale;
    utter.rate = 0.92;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-[var(--edge-2)] bg-[var(--glass-2)] p-5">
        <h4 className="font-display mb-1 flex items-center gap-2 text-base font-bold text-[var(--text)]">
          <Languages className="h-4 w-4 text-[var(--primary)]" />
          7-Language Caregiver Phrasebook
        </h4>
        <p className="mb-4 text-xs text-[var(--muted)]">
          Communicate clearly across English, Hindi, Kannada, Marathi, Tamil, Telugu, and Bengali—show, copy, or play aloud.
        </p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto_1fr]">
          <select
            value={sourceLang}
            onChange={(e) => setSourceLang(e.target.value as LanguageCode)}
            aria-label="Your language"
            className="sc-input bg-[var(--chip)] py-2 text-xs font-semibold"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                From: {l.name} ({l.nativeName})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const s = sourceLang;
              setSourceLang(targetLang);
              setTargetLang(s);
            }}
            aria-label="Swap languages"
            className="sc-icon-btn mx-auto h-9 w-9"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value as LanguageCode)}
            aria-label="Caretaker language"
            className="sc-input bg-[var(--chip)] py-2 text-xs font-semibold"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                To: {l.name} ({l.nativeName})
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Baby Care', 'Mother & Recovery', 'Meals & Meds', 'Urgent'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${
                  category === c
                    ? 'border-transparent bg-[var(--primary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--muted)]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search phrases…"
            className="sc-input w-full bg-[var(--chip)] py-1.5 text-xs sm:w-52"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {visible.map((ph) => {
          const isUrgent = ph.category === 'Urgent';
          const isSpeaking = speakingId === ph.id;
          return (
            <div
              key={ph.id}
              className={`rounded-3xl border p-4 ${
                isUrgent
                  ? 'border-rose-500/35 bg-rose-500/[0.06]'
                  : 'border-[var(--edge-hairline)] bg-[var(--chip)]'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className={`text-[0.68rem] font-extrabold ${isUrgent ? 'text-rose-600 dark:text-rose-400' : 'text-[var(--secondary)]'}`}>
                  {ph.category}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => speak(ph.id, ph.text[targetLang], targetLang)}
                    aria-label={`Play phrase in ${getLanguageMeta(targetLang).name}`}
                    className={`sc-icon-btn h-8 w-8 ${isSpeaking ? 'border-[var(--primary)] text-[var(--primary)]' : ''}`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const text = `${ph.text[sourceLang]}\n${ph.text[targetLang]}`;
                      void navigator.clipboard.writeText(text).then(() => {
                        setCopiedId(ph.id);
                        window.setTimeout(() => setCopiedId(null), 1600);
                      });
                    }}
                    aria-label="Copy phrase"
                    className="sc-icon-btn h-8 w-8"
                  >
                    {copiedId === ph.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
              <p className="text-xs text-[var(--muted)]">{ph.text[sourceLang]}</p>
              <p className="font-display mt-1.5 text-base font-bold leading-snug text-[var(--text)]">
                {ph.text[targetLang]}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
