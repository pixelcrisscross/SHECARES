import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Coffee,
  Copy,
  Minus,
  Plus,
  ShoppingBasket,
  Target,
  Trash2,
} from 'lucide-react';
import {
  CAFFEINE_ITEMS,
  CRAVING_DECODER,
  FOOD_SAFETY_DB,
  IRON_PAIRINGS_SWAPS,
  SAMPLE_MEAL_PLANS,
} from '../../data/hubDetails';
import { toIsoDate } from '../../data/shecares';
import type { FoodAnalysisResult } from '../../data/shecares';

const EXTRA_KEY = 'shecares-food-extra-v1';
const GROCERY_KEY = 'shecares-food-grocery-v1';

export interface GroceryItem {
  id: string;
  label: string;
  checked: boolean;
}

interface MacroTargets {
  kcal: number;
  protein: number;
  carbs: number;
  fiber: number;
}

interface FoodExtraStorage {
  targets: MacroTargets;
  caffeineDate: string;
  caffeineCounts: Record<string, number>;
}

const TARGET_PRESETS: Record<string, MacroTargets> = {
  General: { kcal: 1900, protein: 65, carbs: 230, fiber: 28 },
  Pregnancy: { kcal: 2250, protein: 80, carbs: 275, fiber: 30 },
  Lactation: { kcal: 2400, protein: 85, carbs: 290, fiber: 30 },
  PCOS: { kcal: 1800, protein: 85, carbs: 160, fiber: 34 },
  Menstrual: { kcal: 2000, protein: 70, carbs: 235, fiber: 30 },
};

function loadExtra(): FoodExtraStorage {
  const today = toIsoDate(new Date());
  try {
    const raw = localStorage.getItem(EXTRA_KEY);
    if (!raw) return { targets: TARGET_PRESETS.General, caffeineDate: today, caffeineCounts: {} };
    const p = JSON.parse(raw) as Partial<FoodExtraStorage>;
    return {
      targets: {
        kcal: Number(p.targets?.kcal) || 1900,
        protein: Number(p.targets?.protein) || 65,
        carbs: Number(p.targets?.carbs) || 230,
        fiber: Number(p.targets?.fiber) || 28,
      },
      caffeineDate: today,
      caffeineCounts:
        p.caffeineDate === today && p.caffeineCounts && typeof p.caffeineCounts === 'object'
          ? p.caffeineCounts
          : {},
    };
  } catch {
    return { targets: TARGET_PRESETS.General, caffeineDate: today, caffeineCounts: {} };
  }
}

function useFoodExtra() {
  const [extra, setExtra] = useState<FoodExtraStorage>(loadExtra);
  useEffect(() => {
    try {
      localStorage.setItem(EXTRA_KEY, JSON.stringify(extra));
    } catch {
      // Ignore storage errors
    }
  }, [extra]);
  return [extra, setExtra] as const;
}

export function useGroceryList() {
  const [items, setItems] = useState<GroceryItem[]>(() => {
    try {
      const raw = localStorage.getItem(GROCERY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, 60) as GroceryItem[];
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(GROCERY_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items]);

  const addMany = useCallback((labels: string[]) => {
    setItems((prev) => {
      const existing = new Set(prev.map((i) => i.label.toLowerCase()));
      const next = [...prev];
      labels.forEach((lbl) => {
        const clean = lbl.trim().slice(0, 80);
        if (clean && !existing.has(clean.toLowerCase())) {
          existing.add(clean.toLowerCase());
          next.push({ id: `grc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label: clean, checked: false });
        }
      });
      return next.slice(0, 60);
    });
  }, []);

  const toggle = useCallback((id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)));
  }, []);

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clearChecked = useCallback(() => {
    setItems((prev) => prev.filter((i) => !i.checked));
  }, []);

  return { items, addMany, toggle, remove, clearChecked };
}

export function DailyGoalsPanel({
  history,
  onAddManualMeal,
}: {
  history: FoodAnalysisResult[];
  onAddManualMeal: (meal: FoodAnalysisResult) => void;
}) {
  const [extra, setExtra] = useFoodExtra();
  const [mName, setMName] = useState('');
  const [mKcal, setMKcal] = useState('');
  const [mProt, setMProt] = useState('');
  const [mCarbs, setMCarbs] = useState('');
  const [mFiber, setMFiber] = useState('');

  const today = useMemo(() => {
    const iso = toIsoDate(new Date());
    return history.reduce(
      (acc, h) => {
        if (h.analyzedAt.startsWith(iso)) {
          acc.kcal += h.calories;
          acc.protein += h.proteinG;
          acc.carbs += h.carbsG;
          acc.fiber += h.fiberG;
        }
        return acc;
      },
      { kcal: 0, protein: 0, carbs: 0, fiber: 0 },
    );
  }, [history]);

  const addManual = () => {
    const name = mName.trim();
    const kcal = Math.max(0, Math.min(4000, Math.round(Number(mKcal) || 0)));
    if (!name || kcal <= 0) return;
    const now = new Date();
    onAddManualMeal({
      id: `fm-${now.getTime()}`,
      analyzedAt: `${toIsoDate(now)}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      goal: 'Manual Log',
      mealName: name.slice(0, 80),
      servingSummary: 'Quick manual entry',
      wellnessScore: 78,
      glycemicImpact: 'Moderate',
      pregnancySafety: 'Safe',
      pregnancySafetyNote: 'Manual entry — scan a photo or text for AI pregnancy-safety review.',
      bestCyclePhase: 'All phases',
      calories: kcal,
      proteinG: Math.max(0, Math.min(300, Math.round(Number(mProt) || 0))),
      carbsG: Math.max(0, Math.min(500, Math.round(Number(mCarbs) || 0))),
      fatG: 0,
      fiberG: Math.max(0, Math.min(100, Math.round(Number(mFiber) || 0))),
      micronutrients: [],
      highlights: ['Logged manually toward your daily targets.'],
      suggestions: [],
    });
    setMName('');
    setMKcal('');
    setMProt('');
    setMCarbs('');
    setMFiber('');
  };

  const bars = [
    { key: 'kcal', label: 'Calories', val: today.kcal, target: extra.targets.kcal, unit: 'kcal', color: 'var(--primary)' },
    { key: 'protein', label: 'Protein', val: today.protein, target: extra.targets.protein, unit: 'g', color: 'var(--secondary)' },
    { key: 'carbs', label: 'Carbs', val: today.carbs, target: extra.targets.carbs, unit: 'g', color: '#f59e0b' },
    { key: 'fiber', label: 'Fiber', val: today.fiber, target: extra.targets.fiber, unit: 'g', color: '#10b981' },
  ] as const;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <Target className="h-4 w-4 text-[var(--primary)]" />
            Today&apos;s Nutrition Targets
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(TARGET_PRESETS).map(([label, preset]) => (
              <button
                key={label}
                type="button"
                onClick={() => setExtra((p) => ({ ...p, targets: preset }))}
                className="cursor-pointer rounded-full border border-[var(--edge-hairline)] bg-[var(--glass-2)] px-3 py-1 text-xs font-bold text-[var(--text)] hover:border-[var(--primary)]"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {bars.map((b) => {
            const pct = b.target > 0 ? Math.min(100, Math.round((b.val / b.target) * 100)) : 0;
            return (
              <div key={b.key} className="rounded-2xl bg-[var(--glass-2)] p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--muted)]">{b.label}</span>
                  <span className="font-bold text-[var(--text)] tabular-nums">{pct}%</span>
                </div>
                <p className="font-display mt-1 text-xl font-extrabold text-[var(--text)] tabular-nums">
                  {b.val} <span className="text-xs font-semibold text-[var(--muted)]">/ {b.target}{b.unit}</span>
                </p>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--chip)]">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: b.color }} />
                </div>
                <input
                  type="number"
                  min={1}
                  value={b.target}
                  aria-label={`${b.label} daily target`}
                  onChange={(e) =>
                    setExtra((p) => ({
                      ...p,
                      targets: { ...p.targets, [b.key]: Math.max(1, Number(e.target.value) || 1) },
                    }))
                  }
                  className="sc-input mt-2.5 bg-[var(--chip)] py-1 text-[0.72rem] tabular-nums"
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <h4 className="font-display mb-2 text-sm font-bold text-[var(--text)]">
          Quick Manual Meal Log
        </h4>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addManual();
          }}
          className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]"
        >
          <input
            type="text"
            value={mName}
            onChange={(e) => setMName(e.target.value)}
            placeholder="Meal name (e.g. Ragi dosa)"
            required
            className="sc-input col-span-2 bg-[var(--glass-2)] py-2 text-xs sm:col-span-1"
          />
          <input type="number" min={1} value={mKcal} onChange={(e) => setMKcal(e.target.value)} placeholder="kcal" required className="sc-input bg-[var(--glass-2)] py-2 text-xs tabular-nums" />
          <input type="number" min={0} value={mProt} onChange={(e) => setMProt(e.target.value)} placeholder="Protein g" className="sc-input bg-[var(--glass-2)] py-2 text-xs tabular-nums" />
          <input type="number" min={0} value={mCarbs} onChange={(e) => setMCarbs(e.target.value)} placeholder="Carbs g" className="sc-input bg-[var(--glass-2)] py-2 text-xs tabular-nums" />
          <input type="number" min={0} value={mFiber} onChange={(e) => setMFiber(e.target.value)} placeholder="Fiber g" className="sc-input bg-[var(--glass-2)] py-2 text-xs tabular-nums" />
          <button type="submit" className="sc-btn sc-btn-primary sc-btn-sm col-span-2 sm:col-span-1">
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>
      </div>
    </div>
  );
}

export function FoodSafetyAndCaffeinePanel() {
  const [extra, setExtra] = useFoodExtra();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'All' | 'Safe' | 'Caution' | 'Avoid'>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FOOD_SAFETY_DB.filter((f) => {
      if (status !== 'All' && f.status !== status) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q) || f.reason.toLowerCase().includes(q);
    });
  }, [query, status]);

  const totalCaffeine = CAFFEINE_ITEMS.reduce(
    (sum, item) => sum + (extra.caffeineCounts[item.id] ?? 0) * item.mg,
    0,
  );
  const caffPct = Math.min(100, Math.round((totalCaffeine / 200) * 100));

  const bump = (id: string, delta: number) => {
    setExtra((p) => {
      const next = Math.max(0, Math.min(15, (p.caffeineCounts[id] ?? 0) + delta));
      return { ...p, caffeineCounts: { ...p.caffeineCounts, [id]: next } };
    });
  };

  return (
    <div className="space-y-5">
      {/* Caffeine calculator */}
      <div className="rounded-3xl border border-[var(--edge-2)] bg-[var(--glass-2)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <Coffee className="h-4 w-4 text-[var(--primary)]" />
              Daily Caffeine Calculator
            </h4>
            <p className="text-xs text-[var(--muted)]">
              ACOG pregnancy limit: <strong>200 mg/day</strong> (resets daily).
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`font-display text-lg font-extrabold tabular-nums ${
                totalCaffeine > 200
                  ? 'text-rose-600 dark:text-rose-400'
                  : totalCaffeine >= 150
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[var(--secondary)]'
              }`}
            >
              {totalCaffeine} / 200 mg
            </span>
            {totalCaffeine > 0 && (
              <button
                type="button"
                onClick={() => setExtra((p) => ({ ...p, caffeineCounts: {} }))}
                className="cursor-pointer text-xs font-bold text-[var(--muted)] hover:text-rose-500"
              >
                Reset
              </button>
            )}
          </div>
        </div>
        <div className="mb-4 h-2.5 w-full overflow-hidden rounded-full bg-[var(--chip)]">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${caffPct}%`,
              background: totalCaffeine > 200 ? '#e11d48' : totalCaffeine >= 150 ? '#f59e0b' : 'var(--secondary)',
            }}
          />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {CAFFEINE_ITEMS.map((item) => {
            const count = extra.caffeineCounts[item.id] ?? 0;
            return (
              <div key={item.id} className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--chip)] px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-bold text-[var(--text)]">{item.name}</p>
                  <p className="text-[0.66rem] text-[var(--muted)] tabular-nums">{item.mg} mg</p>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => bump(item.id, -1)} aria-label={`Remove ${item.name}`} className="sc-icon-btn h-6 w-6">
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-4 text-center font-bold tabular-nums">{count}</span>
                  <button type="button" onClick={() => bump(item.id, 1)} aria-label={`Add ${item.name}`} className="sc-icon-btn h-6 w-6">
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 32-food safety lookup */}
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-base font-bold text-[var(--text)]">
            Pregnancy &amp; Breastfeeding Food Safety Guide ({filtered.length})
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Safe', 'Caution', 'Avoid'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${
                  status === s
                    ? 'border-transparent bg-[var(--primary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search papaya, sushi, paneer, green tea, saffron…"
          className="sc-input mb-4 bg-[var(--glass-2)] py-2 text-xs"
        />
        <div className="grid max-h-[380px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((f) => {
            const badge =
              f.status === 'Safe'
                ? 'text-emerald-700 bg-emerald-500/12 dark:text-emerald-300'
                : f.status === 'Avoid'
                  ? 'text-rose-700 bg-rose-500/12 dark:text-rose-300'
                  : 'text-amber-700 bg-amber-500/12 dark:text-amber-300';
            return (
              <div key={f.name} className="rounded-2xl bg-[var(--glass-2)] p-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-display font-bold text-[var(--text)]">{f.name}</p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-extrabold ${badge}`}>
                    {f.status}
                  </span>
                </div>
                <p className="mt-1 leading-relaxed text-[var(--muted)]">{f.reason}</p>
                <p className="mt-1 text-[0.66rem] font-semibold text-[var(--secondary)]">
                  Breastfeeding: {f.breastfeeding}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MealPlansAndSwapsPanel({ onAddToGrocery }: { onAddToGrocery: (items: string[]) => void }) {
  const [stage, setStage] = useState<'Pregnancy' | 'Menstrual' | 'PCOS' | 'Lactation'>('Pregnancy');
  const [added, setAdded] = useState(false);
  const plan = SAMPLE_MEAL_PLANS.find((p) => p.stage === stage) ?? SAMPLE_MEAL_PLANS[0];

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_MEAL_PLANS.map((p) => (
              <button
                key={p.stage}
                type="button"
                onClick={() => {
                  setStage(p.stage);
                  setAdded(false);
                }}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                  stage === p.stage
                    ? 'border-transparent bg-[var(--primary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)]'
                }`}
              >
                {p.stage}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              onAddToGrocery(plan.ingredients);
              setAdded(true);
              window.setTimeout(() => setAdded(false), 2200);
            }}
            className="sc-btn sc-btn-primary sc-btn-sm"
          >
            {added ? <Check className="h-3.5 w-3.5" /> : <ShoppingBasket className="h-3.5 w-3.5" />}
            {added ? 'Added to Grocery List' : 'Add Ingredients to Grocery'}
          </button>
        </div>
        <p className="mb-3 text-xs font-semibold text-[var(--secondary)]">Focus: {plan.focus}</p>
        <div className="space-y-2">
          {plan.meals.map((m) => (
            <div key={m.slot} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--glass-2)] px-4 py-3 text-xs">
              <div>
                <p className="font-display font-bold text-[var(--text)]">
                  <span className="mr-2 text-[var(--primary)] tabular-nums">{m.time}</span>
                  {m.slot}
                </p>
                <p className="mt-0.5 text-[var(--text)]">{m.dish}</p>
              </div>
              <span className="font-semibold text-[var(--muted)]">{m.note}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <h4 className="font-display mb-3 text-base font-bold text-[var(--text)]">
          Smart Nutrient Pairings &amp; Swaps
        </h4>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {IRON_PAIRINGS_SWAPS.map((item) => {
            const tone =
              item.kind === 'Boost'
                ? 'text-emerald-700 dark:text-emerald-400'
                : item.kind === 'Block'
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-[var(--primary)]';
            return (
              <div key={item.pair} className="rounded-2xl bg-[var(--glass-2)] p-3.5 text-xs">
                <span className={`font-extrabold ${tone}`}>{item.kind}</span>
                <p className="font-display mt-0.5 font-bold text-[var(--text)]">{item.pair}</p>
                <p className="mt-1 text-[var(--muted)]">{item.benefit}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CravingsAndGroceryPanel({
  items,
  onAddMany,
  onToggle,
  onRemove,
  onClearChecked,
}: {
  items: GroceryItem[];
  onAddMany: (labels: string[]) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onClearChecked: () => void;
}) {
  const [input, setInput] = useState('');
  const [copied, setCopied] = useState(false);

  const add = () => {
    if (!input.trim()) return;
    onAddMany([input.trim()]);
    setInput('');
  };

  const copyList = async () => {
    const text = items.map((i) => `${i.checked ? '[x]' : '[ ]'} ${i.label}`).join('\n');
    try {
      await navigator.clipboard.writeText(text || 'Grocery list is empty.');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Craving decoder */}
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <h4 className="font-display mb-3 text-base font-bold text-[var(--text)]">
          Craving Decoder
        </h4>
        <div className="space-y-2.5 text-xs">
          {CRAVING_DECODER.map((c) => (
            <div
              key={c.craving}
              className={`rounded-2xl p-3.5 ${
                c.warning ? 'border border-amber-500/40 bg-amber-500/10' : 'bg-[var(--glass-2)]'
              }`}
            >
              <p className="font-display flex items-center gap-1.5 font-bold text-[var(--text)]">
                {c.warning && <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />}
                {c.craving}
              </p>
              <p className="mt-1 text-[var(--muted)]">
                <strong className="text-[var(--text)]">Possible signal:</strong> {c.possibleSignal}
              </p>
              <p className="mt-1 text-[var(--secondary)]">
                <strong>Try instead:</strong> {c.smarterPick}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Grocery list */}
      <div className="flex flex-col rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <ShoppingBasket className="h-4 w-4 text-[var(--primary)]" />
            Smart Grocery List ({items.length})
          </h4>
          <div className="flex gap-1.5">
            {items.some((i) => i.checked) && (
              <button type="button" onClick={onClearChecked} className="cursor-pointer text-xs font-bold text-rose-600 hover:underline dark:text-rose-400">
                Clear checked
              </button>
            )}
            <button type="button" onClick={() => void copyList()} className="sc-btn sc-btn-ghost sc-btn-sm">
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
          className="mb-3 flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Add grocery item…"
            className="sc-input flex-1 bg-[var(--glass-2)] py-2 text-xs"
          />
          <button type="submit" className="sc-btn sc-btn-primary sc-btn-sm">
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>

        {items.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">
            Your grocery list is empty. Add items above or tap &ldquo;Add Ingredients to Grocery&rdquo; inside the Meal Plans tab.
          </p>
        ) : (
          <ul className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1 text-xs">
            {items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--glass-2)] px-3 py-2">
                <label className="flex flex-1 cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => onToggle(item.id)}
                    className="h-3.5 w-3.5 accent-[var(--primary)]"
                  />
                  <span className={item.checked ? 'text-[var(--muted)] line-through' : 'font-medium text-[var(--text)]'}>
                    {item.label}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove ${item.label}`}
                  className="cursor-pointer text-[var(--muted)] hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
