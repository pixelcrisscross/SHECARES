import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BriefcaseMedical,
  Check,
  Copy,
  FileText,
  HeartPulse,
  Plus,
  Scale,
  Trash2,
} from 'lucide-react';
import {
  HOSPITAL_BAG_ITEMS,
  LABOR_COMPARISON,
  POSTPARTUM_GUIDE,
  PREGNANCY_FOOD_QUICK,
  PRENATAL_SCANS_VACCINES,
  PRENATAL_YOGA,
} from '../../data/hubDetails';
import type { HospitalBagCategory } from '../../data/hubDetails';
import { toIsoDate } from '../../data/shecares';

const EXTRA_KEY = 'shecares-preg-extra-v1';

interface CustomBagItem {
  id: string;
  category: HospitalBagCategory;
  label: string;
}

interface WeightEntry {
  id: string;
  date: string;
  kg: number;
}

interface VitalEntry {
  id: string;
  date: string;
  sys: number;
  dia: number;
  sugar?: number;
  sugarType?: 'Fasting' | '1h Post-meal' | '2h Post-meal';
}

interface PregExtraStorage {
  bagChecked: Record<string, boolean>;
  bagCustom: CustomBagItem[];
  scansDone: Record<string, boolean>;
  heightCm: string;
  preWeightKg: string;
  weights: WeightEntry[];
  vitals: VitalEntry[];
  birthPlan: Record<string, boolean>;
  birthPlanNote: string;
}

const DEFAULT_EXTRA: PregExtraStorage = {
  bagChecked: {},
  bagCustom: [],
  scansDone: {},
  heightCm: '162',
  preWeightKg: '58',
  weights: [],
  vitals: [],
  birthPlan: {
    'bp-partner': true,
    'bp-move': true,
    'bp-cord': true,
    'bp-skin': true,
  },
  birthPlanNote: '',
};

function loadExtra(): PregExtraStorage {
  try {
    const raw = localStorage.getItem(EXTRA_KEY);
    if (!raw) return DEFAULT_EXTRA;
    const p = JSON.parse(raw) as Partial<PregExtraStorage>;
    return {
      bagChecked: p.bagChecked && typeof p.bagChecked === 'object' ? p.bagChecked : {},
      bagCustom: Array.isArray(p.bagCustom) ? p.bagCustom.slice(0, 30) : [],
      scansDone: p.scansDone && typeof p.scansDone === 'object' ? p.scansDone : {},
      heightCm: typeof p.heightCm === 'string' ? p.heightCm : '162',
      preWeightKg: typeof p.preWeightKg === 'string' ? p.preWeightKg : '58',
      weights: Array.isArray(p.weights) ? p.weights.slice(0, 40) : [],
      vitals: Array.isArray(p.vitals) ? p.vitals.slice(0, 40) : [],
      birthPlan: p.birthPlan && typeof p.birthPlan === 'object' ? p.birthPlan : DEFAULT_EXTRA.birthPlan,
      birthPlanNote: typeof p.birthPlanNote === 'string' ? p.birthPlanNote : '',
    };
  } catch {
    return DEFAULT_EXTRA;
  }
}

function usePregExtra() {
  const [extra, setExtra] = useState<PregExtraStorage>(loadExtra);
  useEffect(() => {
    try {
      localStorage.setItem(EXTRA_KEY, JSON.stringify(extra));
    } catch {
      // Ignore storage quota errors
    }
  }, [extra]);
  return [extra, setExtra] as const;
}

const BIRTH_PLAN_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'bp-partner', label: 'Have my chosen birth partner / companion present throughout' },
  { id: 'bp-lights', label: 'Keep lighting dim and voices calm during labor' },
  { id: 'bp-move', label: 'Freedom to walk, change positions, or use a birth ball if safe' },
  { id: 'bp-sips', label: 'Allow clear water sips and light hydration during early labor' },
  { id: 'bp-natural', label: 'Start with non-medication comfort (breathing, warm compress, massage)' },
  { id: 'bp-epidural', label: 'Open to epidural or pain medication when requested' },
  { id: 'bp-explain', label: 'Explain interventions (induction, episiotomy, C-section) before proceeding when non-urgent' },
  { id: 'bp-cord', label: 'Delayed cord clamping (1–3 min) if baby and I are stable' },
  { id: 'bp-skin', label: 'Immediate skin-to-skin contact right after delivery' },
  { id: 'bp-feed', label: 'Support early breastfeeding within the first golden hour' },
];

export function LaborComparisonCard() {
  return (
    <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
      <h4 className="font-display mb-1 text-base font-bold text-[var(--text)]">
        Braxton Hicks vs. True Labor
      </h4>
      <p className="mb-4 text-xs text-[var(--muted)]">
        Quick reference to help tell practice tightenings apart from active labor. When unsure, always call your OB/midwife.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--edge-hairline)] text-[var(--muted)]">
              <th className="py-2 pr-3 font-bold">Sign</th>
              <th className="py-2 px-3 font-bold">Braxton Hicks (Practice)</th>
              <th className="py-2 pl-3 font-bold text-[var(--primary)]">True Labor</th>
            </tr>
          </thead>
          <tbody>
            {LABOR_COMPARISON.map((row) => (
              <tr key={row.feature} className="border-b border-[var(--edge-hairline)]/60 last:border-0">
                <td className="py-2.5 pr-3 font-bold text-[var(--text)]">{row.feature}</td>
                <td className="py-2.5 px-3 text-[var(--muted)]">{row.braxtonHicks}</td>
                <td className="py-2.5 pl-3 font-medium text-[var(--text)]">{row.trueLabor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function HospitalBagChecklist() {
  const [extra, setExtra] = usePregExtra();
  const [cat, setCat] = useState<'All' | HospitalBagCategory>('All');
  const [newLabel, setNewLabel] = useState('');
  const [newCat, setNewCat] = useState<HospitalBagCategory>('Mom');

  const allItems = useMemo(() => {
    const base = HOSPITAL_BAG_ITEMS.map((i) => ({ ...i, custom: false }));
    const custom = extra.bagCustom.map((c) => ({ ...c, detail: 'Custom item', custom: true }));
    return [...base, ...custom];
  }, [extra.bagCustom]);

  const visible = cat === 'All' ? allItems : allItems.filter((i) => i.category === cat);
  const doneCount = allItems.filter((i) => Boolean(extra.bagChecked[i.id])).length;
  const pct = allItems.length > 0 ? Math.round((doneCount / allItems.length) * 100) : 0;

  const addItem = () => {
    const label = newLabel.trim();
    if (!label) return;
    setExtra((prev) => ({
      ...prev,
      bagCustom: [...prev.bagCustom, { id: `hbc-${Date.now()}`, category: newCat, label: label.slice(0, 100) }].slice(0, 30),
    }));
    setNewLabel('');
  };

  return (
    <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <BriefcaseMedical className="h-4 w-4 text-[var(--secondary)]" />
            Hospital Bag Checklist
          </h4>
          <p className="text-xs text-[var(--muted)] tabular-nums">
            {doneCount} of {allItems.length} packed ({pct}%) · Aim to pack by week 35–36
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Mom', 'Baby', 'Documents'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                cat === c
                  ? 'border-transparent bg-[var(--secondary)] text-white'
                  : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-[var(--glass-2)]">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: 'var(--secondary)' }}
        />
      </div>

      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {visible.map((item) => {
          const done = Boolean(extra.bagChecked[item.id]);
          return (
            <li
              key={item.id}
              className="flex items-start justify-between gap-2 rounded-2xl bg-[var(--glass-2)] px-3.5 py-2.5 text-xs"
            >
              <label className="flex flex-1 cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() =>
                    setExtra((p) => ({ ...p, bagChecked: { ...p.bagChecked, [item.id]: !p.bagChecked[item.id] } }))
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--secondary)]"
                />
                <span>
                  <span className={done ? 'text-[var(--muted)] line-through' : 'font-semibold text-[var(--text)]'}>
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-[0.7rem] text-[var(--muted)]">
                    {item.category} · {item.detail}
                  </span>
                </span>
              </label>
              {item.custom && (
                <button
                  type="button"
                  onClick={() =>
                    setExtra((p) => ({ ...p, bagCustom: p.bagCustom.filter((x) => x.id !== item.id) }))
                  }
                  aria-label="Remove item"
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
          addItem();
        }}
        className="mt-3 flex flex-wrap gap-2"
      >
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Add a custom hospital bag item…"
          className="sc-input min-w-[180px] flex-1 bg-[var(--glass-2)] py-2 text-xs"
        />
        <select
          value={newCat}
          onChange={(e) => setNewCat(e.target.value as HospitalBagCategory)}
          aria-label="Bag category"
          className="sc-input w-32 bg-[var(--glass-2)] py-2 text-xs"
        >
          <option value="Mom">Mom</option>
          <option value="Baby">Baby</option>
          <option value="Documents">Documents</option>
        </select>
        <button type="submit" className="sc-btn sc-btn-ghost sc-btn-sm">
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </form>
    </div>
  );
}

export function PregnancyVitalsPanel({ currentWeek }: { currentWeek: number }) {
  const [extra, setExtra] = usePregExtra();
  const [newKg, setNewKg] = useState('');
  const [sys, setSys] = useState('');
  const [dia, setDia] = useState('');
  const [sugar, setSugar] = useState('');
  const [sugarType, setSugarType] = useState<'Fasting' | '1h Post-meal' | '2h Post-meal'>('Fasting');

  const bmiInfo = useMemo(() => {
    const h = Number(extra.heightCm) / 100;
    const w = Number(extra.preWeightKg);
    if (!Number.isFinite(h) || !Number.isFinite(w) || h < 1 || h > 2.3 || w < 30 || w > 220) {
      return null;
    }
    const bmi = w / (h * h);
    let label = 'Normal';
    let range: [number, number] = [11.5, 16];
    if (bmi < 18.5) {
      label = 'Underweight';
      range = [12.5, 18];
    } else if (bmi >= 30) {
      label = 'Obese';
      range = [5, 9];
    } else if (bmi >= 25) {
      label = 'Overweight';
      range = [7, 11.5];
    }
    return { bmi: bmi.toFixed(1), label, range, preKg: w };
  }, [extra.heightCm, extra.preWeightKg]);

  const latestWeight = extra.weights[0]?.kg ?? null;
  const gained = bmiInfo && latestWeight !== null ? Number((latestWeight - bmiInfo.preKg).toFixed(1)) : null;

  const latestVital = extra.vitals[0] ?? null;
  const bpHigh = latestVital ? latestVital.sys >= 140 || latestVital.dia >= 90 : false;
  const sugarHigh = latestVital?.sugar
    ? (latestVital.sugarType === 'Fasting' && latestVital.sugar >= 95) ||
      (latestVital.sugarType === '1h Post-meal' && latestVital.sugar >= 140) ||
      (latestVital.sugarType === '2h Post-meal' && latestVital.sugar >= 120)
    : false;

  const addWeight = () => {
    const val = Number(newKg);
    if (!Number.isFinite(val) || val < 30 || val > 250) return;
    setExtra((p) => ({
      ...p,
      weights: [{ id: `wt-${Date.now()}`, date: toIsoDate(new Date()), kg: Number(val.toFixed(1)) }, ...p.weights].slice(0, 40),
    }));
    setNewKg('');
  };

  const addVital = () => {
    const s = Math.round(Number(sys));
    const d = Math.round(Number(dia));
    if (!Number.isFinite(s) || !Number.isFinite(d) || s < 60 || s > 250 || d < 35 || d > 160) return;
    const sg = sugar.trim() ? Math.round(Number(sugar)) : undefined;
    const validSugar = sg !== undefined && Number.isFinite(sg) && sg >= 30 && sg <= 500 ? sg : undefined;
    setExtra((p) => ({
      ...p,
      vitals: [
        {
          id: `vt-${Date.now()}`,
          date: toIsoDate(new Date()),
          sys: s,
          dia: d,
          sugar: validSugar,
          sugarType: validSugar !== undefined ? sugarType : undefined,
        },
        ...p.vitals,
      ].slice(0, 40),
    }));
    setSys('');
    setDia('');
    setSugar('');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Weight & BMI gain tracker */}
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <h4 className="font-display mb-1 flex items-center gap-2 text-base font-bold text-[var(--text)]">
          <Scale className="h-4 w-4 text-[var(--primary)]" />
          Weight &amp; Healthy Gain Tracker
        </h4>
        <p className="mb-4 text-xs text-[var(--muted)]">
          General IOM singleton-pregnancy guidance (week {currentWeek}). Ask your OB for your personalized target.
        </p>

        <div className="mb-4 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="pregHeight" className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Height (cm)
            </label>
            <input
              id="pregHeight"
              type="number"
              min={120}
              max={220}
              value={extra.heightCm}
              onChange={(e) => setExtra((p) => ({ ...p, heightCm: e.target.value }))}
              className="sc-input bg-[var(--glass-2)] py-2 text-xs tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="pregPreWeight" className="mb-1 block text-xs font-semibold text-[var(--muted)]">
              Pre-pregnancy weight (kg)
            </label>
            <input
              id="pregPreWeight"
              type="number"
              step="0.1"
              min={30}
              max={200}
              value={extra.preWeightKg}
              onChange={(e) => setExtra((p) => ({ ...p, preWeightKg: e.target.value }))}
              className="sc-input bg-[var(--glass-2)] py-2 text-xs tabular-nums"
            />
          </div>
        </div>

        {bmiInfo && (
          <div className="mb-4 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-2xl bg-[var(--glass-2)] p-3">
              <p className="text-[0.68rem] text-[var(--muted)]">Pre-BMI</p>
              <p className="font-display mt-0.5 text-base font-extrabold text-[var(--text)] tabular-nums">
                {bmiInfo.bmi}
              </p>
              <p className="text-[0.68rem] text-[var(--primary)]">{bmiInfo.label}</p>
            </div>
            <div className="rounded-2xl bg-[var(--glass-2)] p-3">
              <p className="text-[0.68rem] text-[var(--muted)]">Full-term range</p>
              <p className="font-display mt-0.5 text-base font-extrabold text-[var(--secondary)] tabular-nums">
                {bmiInfo.range[0]}–{bmiInfo.range[1]} kg
              </p>
              <p className="text-[0.68rem] text-[var(--muted)]">Total gain</p>
            </div>
            <div className="rounded-2xl bg-[var(--glass-2)] p-3">
              <p className="text-[0.68rem] text-[var(--muted)]">Logged change</p>
              <p className="font-display mt-0.5 text-base font-extrabold text-[var(--text)] tabular-nums">
                {gained !== null ? `${gained >= 0 ? '+' : ''}${gained} kg` : '—'}
              </p>
              <p className="text-[0.68rem] text-[var(--muted)]">
                {latestWeight !== null ? `Now ${latestWeight} kg` : 'Log below'}
              </p>
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addWeight();
          }}
          className="flex gap-2"
        >
          <input
            type="number"
            step="0.1"
            min={30}
            max={250}
            value={newKg}
            onChange={(e) => setNewKg(e.target.value)}
            placeholder="Today's weight (kg)"
            className="sc-input flex-1 bg-[var(--glass-2)] py-2 text-xs tabular-nums"
          />
          <button type="submit" className="sc-btn sc-btn-primary sc-btn-sm">
            <Plus className="h-3.5 w-3.5" />
            Log
          </button>
        </form>

        {extra.weights.length > 0 && (
          <ul className="mt-3 max-h-[160px] space-y-1.5 overflow-y-auto pr-1 text-xs">
            {extra.weights.map((w) => (
              <li key={w.id} className="flex items-center justify-between rounded-xl bg-[var(--glass-2)] px-3 py-2">
                <span className="text-[var(--muted)] tabular-nums">{w.date}</span>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[var(--text)] tabular-nums">{w.kg} kg</span>
                  <button
                    type="button"
                    onClick={() => setExtra((p) => ({ ...p, weights: p.weights.filter((x) => x.id !== w.id) }))}
                    aria-label="Delete weight entry"
                    className="cursor-pointer text-[var(--muted)] hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* BP & Blood Sugar log */}
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <h4 className="font-display mb-1 flex items-center gap-2 text-base font-bold text-[var(--text)]">
          <HeartPulse className="h-4 w-4 text-[var(--secondary)]" />
          Blood Pressure &amp; Glucose Log
        </h4>
        <p className="mb-4 text-xs text-[var(--muted)]">
          Keep readings ready for prenatal visits. Alerts are informational—always contact your clinic if readings are elevated.
        </p>

        {(bpHigh || sugarHigh) && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-500/40 bg-amber-500/12 px-3.5 py-2.5 text-xs text-[var(--text)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              {bpHigh && (
                <p>
                  <strong>Elevated BP logged ({latestVital?.sys}/{latestVital?.dia}):</strong> Rest 5 minutes, recheck, and contact your OB/GYN—seek urgent care for headache, vision changes, or upper-belly pain.
                </p>
              )}
              {sugarHigh && (
                <p className={bpHigh ? 'mt-1' : ''}>
                  <strong>Above typical pregnancy glucose target:</strong> Share this {latestVital?.sugarType} reading ({latestVital?.sugar} mg/dL) with your care team.
                </p>
              )}
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addVital();
          }}
          className="space-y-2.5"
        >
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={60}
              max={250}
              value={sys}
              onChange={(e) => setSys(e.target.value)}
              placeholder="Systolic (e.g. 118)"
              required
              className="sc-input bg-[var(--glass-2)] py-2 text-xs tabular-nums"
            />
            <input
              type="number"
              min={35}
              max={160}
              value={dia}
              onChange={(e) => setDia(e.target.value)}
              placeholder="Diastolic (e.g. 76)"
              required
              className="sc-input bg-[var(--glass-2)] py-2 text-xs tabular-nums"
            />
          </div>
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
            <input
              type="number"
              min={30}
              max={500}
              value={sugar}
              onChange={(e) => setSugar(e.target.value)}
              placeholder="Sugar mg/dL (opt)"
              className="sc-input bg-[var(--glass-2)] py-2 text-xs tabular-nums"
            />
            <select
              value={sugarType}
              onChange={(e) => setSugarType(e.target.value as 'Fasting' | '1h Post-meal' | '2h Post-meal')}
              aria-label="Blood sugar timing"
              className="sc-input bg-[var(--glass-2)] py-2 text-xs"
            >
              <option value="Fasting">Fasting</option>
              <option value="1h Post-meal">1h Post-meal</option>
              <option value="2h Post-meal">2h Post-meal</option>
            </select>
            <button type="submit" className="sc-btn sc-btn-primary sc-btn-sm">
              <Plus className="h-3.5 w-3.5" />
              Save
            </button>
          </div>
        </form>

        {extra.vitals.length > 0 ? (
          <ul className="mt-3 max-h-[180px] space-y-1.5 overflow-y-auto pr-1 text-xs">
            {extra.vitals.map((v) => {
              const high = v.sys >= 140 || v.dia >= 90;
              return (
                <li key={v.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--glass-2)] px-3 py-2">
                  <span className="text-[var(--muted)] tabular-nums">{v.date}</span>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className={high ? 'font-extrabold text-amber-600 dark:text-amber-400' : 'font-bold text-[var(--text)]'}>
                      {v.sys}/{v.dia} mmHg
                    </span>
                    {v.sugar !== undefined && (
                      <span className="text-[var(--secondary)]">
                        {v.sugar} ({v.sugarType})
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setExtra((p) => ({ ...p, vitals: p.vitals.filter((x) => x.id !== v.id) }))}
                      aria-label="Delete reading"
                      className="cursor-pointer text-[var(--muted)] hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 text-center text-xs text-[var(--muted)]">
            No BP or glucose readings saved yet.
          </p>
        )}
      </div>
    </div>
  );
}

export function PregnancyGuidesPanel({ currentTrimester }: { currentTrimester: 1 | 2 | 3 }) {
  const [extra, setExtra] = usePregExtra();
  const [section, setSection] = useState<'scans' | 'yoga' | 'food' | 'birth' | 'postpartum'>('scans');
  const [triFilter, setTriFilter] = useState<'all' | 1 | 2 | 3>(currentTrimester);
  const [copiedPlan, setCopiedPlan] = useState(false);

  const visibleScans =
    triFilter === 'all'
      ? PRENATAL_SCANS_VACCINES
      : PRENATAL_SCANS_VACCINES.filter((s) => s.trimester === triFilter);

  const copyBirthPlan = async () => {
    const selected = BIRTH_PLAN_OPTIONS.filter((o) => extra.birthPlan[o.id]).map((o) => `• ${o.label}`);
    const text = [
      'MY BIRTH PREFERENCES (SheCares)',
      'Note: Baby & mother safety always come first.',
      '',
      ...selected,
      extra.birthPlanNote.trim() ? `\nAdditional notes:\n${extra.birthPlanNote.trim()}` : '',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPlan(true);
      window.setTimeout(() => setCopiedPlan(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['scans', 'Scans & Vaccines'],
            ['yoga', 'Prenatal Yoga'],
            ['food', 'Food Quick Guide'],
            ['birth', 'Birth Plan Builder'],
            ['postpartum', 'Postpartum (4th Tri)'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              section === id
                ? 'border-transparent bg-[var(--secondary)] text-white'
                : 'border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {section === 'scans' && (
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-base font-bold text-[var(--text)]">
              Prenatal Scans, Labs &amp; Vaccines
            </h4>
            <div className="flex gap-1.5">
              {(['all', 1, 2, 3] as const).map((t) => (
                <button
                  key={String(t)}
                  type="button"
                  onClick={() => setTriFilter(t)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${
                    triFilter === t
                      ? 'border-transparent bg-[var(--primary)] text-white'
                      : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)]'
                  }`}
                >
                  {t === 'all' ? 'All' : `T${t}`}
                </button>
              ))}
            </div>
          </div>
          <ul className="space-y-2">
            {visibleScans.map((sv) => {
              const done = Boolean(extra.scansDone[sv.id]);
              return (
                <li key={sv.id} className="rounded-2xl bg-[var(--glass-2)] px-4 py-3 text-xs">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() =>
                        setExtra((p) => ({ ...p, scansDone: { ...p.scansDone, [sv.id]: !p.scansDone[sv.id] } }))
                      }
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]"
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`font-display font-bold ${done ? 'text-[var(--muted)] line-through' : 'text-[var(--text)]'}`}>
                          {sv.title}
                        </span>
                        <span className="font-bold text-[var(--primary)] tabular-nums">
                          {sv.weeks} · {sv.kind}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[var(--muted)]">{sv.purpose}</p>
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {section === 'yoga' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {PRENATAL_YOGA.map((pose) => (
            <article key={pose.id} className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-4 text-xs">
              <div className="mb-1 flex items-start justify-between gap-2">
                <h5 className="font-display flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
                  <Activity className="h-3.5 w-3.5 text-[var(--secondary)]" />
                  {pose.name}
                </h5>
                <span className="shrink-0 font-bold text-[var(--primary)]">{pose.trimesters}</span>
              </div>
              <p className="mb-2 italic text-[var(--muted)]">
                {pose.sanskrit} · {pose.duration}
              </p>
              <p className="leading-relaxed text-[var(--text)]">{pose.benefit}</p>
              <p className="mt-2 rounded-xl bg-[var(--glass-2)] px-2.5 py-2 text-[0.7rem] text-[var(--muted)]">
                <strong className="text-[var(--text)]">Caution:</strong> {pose.caution}
              </p>
            </article>
          ))}
        </div>
      )}

      {section === 'food' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PREGNANCY_FOOD_QUICK.map((col) => {
            const tone =
              col.group === 'Enjoy Often'
                ? 'border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                : col.group === 'Avoid'
                  ? 'border-rose-500/35 text-rose-700 dark:text-rose-400'
                  : 'border-amber-500/35 text-amber-700 dark:text-amber-400';
            return (
              <div key={col.group} className={`rounded-3xl border bg-[var(--chip)] p-4 ${tone.split(' ')[0]}`}>
                <h5 className={`font-display mb-2.5 text-sm font-extrabold ${tone.slice(tone.indexOf(' ') + 1)}`}>
                  {col.group}
                </h5>
                <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text)]">
                  {col.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {section === 'birth' && (
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
                <FileText className="h-4 w-4 text-[var(--primary)]" />
                Birth Preferences Builder
              </h4>
              <p className="text-xs text-[var(--muted)]">
                Check what matters most to you and copy a calm, flexible summary to discuss with your doctor.
              </p>
            </div>
            <button type="button" onClick={() => void copyBirthPlan()} className="sc-btn sc-btn-primary sc-btn-sm">
              {copiedPlan ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedPlan ? 'Copied Plan' : 'Copy Birth Plan'}
            </button>
          </div>
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {BIRTH_PLAN_OPTIONS.map((opt) => (
              <li key={opt.id}>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-[var(--glass-2)] px-3.5 py-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(extra.birthPlan[opt.id])}
                    onChange={() =>
                      setExtra((p) => ({
                        ...p,
                        birthPlan: { ...p.birthPlan, [opt.id]: !p.birthPlan[opt.id] },
                      }))
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]"
                  />
                  <span className="text-[var(--text)]">{opt.label}</span>
                </label>
              </li>
            ))}
          </ul>
          <textarea
            rows={2}
            value={extra.birthPlanNote}
            onChange={(e) => setExtra((p) => ({ ...p, birthPlanNote: e.target.value.slice(0, 400) }))}
            placeholder="Allergies, cultural traditions, music playlist, or special requests…"
            className="sc-input mt-3 resize-none bg-[var(--glass-2)] text-xs"
          />
        </div>
      )}

      {section === 'postpartum' && (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {POSTPARTUM_GUIDE.map((step) => (
            <article key={step.window} className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-4 text-xs">
              <p className="font-bold text-[var(--primary)]">{step.window}</p>
              <h5 className="font-display mt-0.5 text-sm font-bold text-[var(--text)]">{step.title}</h5>
              <p className="mt-2 leading-relaxed text-[var(--muted)]">
                <strong className="text-[var(--text)]">What&apos;s common:</strong> {step.expectations}
              </p>
              <p className="mt-1.5 leading-relaxed text-[var(--text)]">
                <strong className="text-[var(--secondary)]">Care tip:</strong> {step.careTip}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
