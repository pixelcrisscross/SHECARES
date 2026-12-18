import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { toIsoDate } from '../../data/shecares';
import type { FoodAnalysisResult } from '../../data/shecares';
import { useLanguage } from '../../i18n/LanguageContext';
import { SubTabBar } from './SubTabBar';
import {
  CravingsAndGroceryPanel,
  DailyGoalsPanel,
  FoodSafetyAndCaffeinePanel,
  MealPlansAndSwapsPanel,
  useGroceryList,
} from './FoodExtras';

type FoodSubTab = 'scan' | 'goals' | 'safety' | 'plans' | 'cravings';

const FOOD_TABS = [
  { id: 'scan', labelKey: 'sub.food.scan' },
  { id: 'goals', labelKey: 'sub.food.goals' },
  { id: 'safety', labelKey: 'sub.food.safety' },
  { id: 'plans', labelKey: 'sub.food.plans' },
  { id: 'cravings', labelKey: 'sub.food.cravings' },
] as const;

const DIETARY_RESTRICTIONS = [
  'Vegetarian',
  'Vegan',
  'Egg-free',
  'Dairy-free',
  'Gluten-free',
  'Nut-free',
  'Soy-free',
  'Low-sugar',
];

interface FoodAnalyzerModuleProps {
  onAskAi: (prompt: string) => void;
}

const STORAGE_KEY = 'shecares-food-v1';

const GOALS = [
  'General Wellness',
  'Pregnancy (T1/T2/T3)',
  'Menstrual Phase',
  'PCOS / Hormonal Balance',
  'Postpartum / Lactation',
  'Iron Boost',
];

const PRESETS = [
  {
    label: 'PCOS Breakfast Bowl',
    goal: 'PCOS / Hormonal Balance',
    text: '1 cup unsweetened Greek yogurt topped with 1 tbsp ground flaxseed, 1 tbsp pumpkin seeds, a handful of blueberries, 6 almonds, and cinnamon.',
  },
  {
    label: 'Pregnancy Lunch Plate',
    goal: 'Pregnancy (T1/T2/T3)',
    text: '1 bowl cooked spinach palak dal with a squeeze of lemon, 2 whole-wheat rotis, 1/2 cup pasteurized plain curd, and cucumber carrot salad.',
  },
  {
    label: 'Iron-Rich Period Snack',
    goal: 'Menstrual Phase',
    text: 'Roasted chickpeas (1/2 cup), 3 Medjool dates, a handful of soaked raisins, and 1 small orange.',
  },
  {
    label: 'Raw Tuna Sushi Roll',
    goal: 'Pregnancy (T1/T2/T3)',
    text: '6 pieces spicy raw tuna sushi roll with white rice, nori, avocado, and soy sauce.',
  },
];

function loadHistory(): FoodAnalysisResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.slice(0, 15) as FoodAnalysisResult[];
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

async function resizeImageToJpegBase64(file: File): Promise<{ base64: string; previewUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    el.src = dataUrl;
  });

  const maxDim = 1024;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not process image in this browser.');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const jpegUrl = canvas.toDataURL('image/jpeg', 0.82);
  const commaIdx = jpegUrl.indexOf(',');
  if (commaIdx === -1) throw new Error('Failed to encode image.');
  return { base64: jpegUrl.slice(commaIdx + 1), previewUrl: jpegUrl };
}

function clampNum(val: unknown, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function FoodAnalyzerModule({ onAskAi }: FoodAnalyzerModuleProps) {
  const { language, t } = useLanguage();
  const [subTab, setSubTab] = useState<FoodSubTab>('scan');
  const [goal, setGoal] = useState(GOALS[0]);
  const [restrictions, setRestrictions] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<FoodAnalysisResult[]>(loadHistory);
  const [selectedId, setSelectedId] = useState<string | null>(() => loadHistory()[0]?.id ?? null);
  const grocery = useGroceryList();

  const toggleRestriction = (r: string) => {
    setRestrictions((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]));
  };

  const handleAddManualMeal = (meal: FoodAnalysisResult) => {
    setHistory((prev) => [meal, ...prev].slice(0, 25));
    setSelectedId(meal.id);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  const currentResult = useMemo(() => {
    if (!selectedId) return history[0] ?? null;
    return history.find((item) => item.id === selectedId) ?? history[0] ?? null;
  }, [history, selectedId]);

  const todayTotals = useMemo(() => {
    const today = toIsoDate(new Date());
    return history.reduce(
      (acc, item) => {
        if (item.analyzedAt.startsWith(today)) {
          acc.calories += item.calories;
          acc.protein += item.proteinG;
          acc.count += 1;
        }
        return acc;
      },
      { calories: 0, protein: 0, count: 0 },
    );
  }, [history]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const { base64, previewUrl } = await resizeImageToJpegBase64(file);
      setImageBase64(base64);
      setImagePreview(previewUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load that image.');
    }
  };

  const clearImage = () => {
    setImageBase64('');
    setImagePreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const analyzeMeal = async () => {
    const trimmed = description.trim();
    if (!trimmed && !imageBase64) {
      setError('Describe a meal or upload a meal photo first.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: trimmed || undefined,
          goal,
          language,
          restrictions,
          imageBase64: imageBase64 || undefined,
          mimeType: imageBase64 ? 'image/jpeg' : undefined,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        analysis?: Record<string, unknown>;
        error?: string;
      };

      if (!res.ok || !payload.analysis) {
        setError(payload.error || 'Could not analyze this meal right now. Please try again.');
        return;
      }

      const a = payload.analysis;
      const now = new Date();
      const entry: FoodAnalysisResult = {
        id: `fa-${now.getTime()}`,
        analyzedAt: `${toIsoDate(now)}T${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes(),
        ).padStart(2, '0')}`,
        goal,
        mealName: typeof a.mealName === 'string' && a.mealName ? a.mealName : 'Analyzed Meal',
        servingSummary:
          typeof a.servingSummary === 'string' ? a.servingSummary : 'Estimated standard serving',
        wellnessScore: clampNum(a.wellnessScore, 0, 100),
        glycemicImpact:
          a.glycemicImpact === 'Low' || a.glycemicImpact === 'High'
            ? a.glycemicImpact
            : 'Moderate',
        pregnancySafety:
          a.pregnancySafety === 'Safe' || a.pregnancySafety === 'Avoid in Pregnancy'
            ? a.pregnancySafety
            : 'Eat with Caution',
        pregnancySafetyNote:
          typeof a.pregnancySafetyNote === 'string' ? a.pregnancySafetyNote : '',
        bestCyclePhase:
          typeof a.bestCyclePhase === 'string' ? a.bestCyclePhase : 'All phases',
        calories: clampNum(a.calories, 0, 5000),
        proteinG: clampNum(a.proteinG, 0, 400),
        carbsG: clampNum(a.carbsG, 0, 600),
        fatG: clampNum(a.fatG, 0, 300),
        fiberG: clampNum(a.fiberG, 0, 150),
        micronutrients: Array.isArray(a.micronutrients)
          ? a.micronutrients
              .filter(
                (m): m is { name: string; level: 'Low' | 'Moderate' | 'High'; note: string } =>
                  Boolean(m) && typeof m === 'object' && typeof (m as { name?: unknown }).name === 'string',
              )
              .slice(0, 6)
              .map((m) => ({
                name: m.name,
                level: m.level === 'High' || m.level === 'Low' ? m.level : 'Moderate',
                note: typeof m.note === 'string' ? m.note : '',
              }))
          : [],
        highlights: Array.isArray(a.highlights)
          ? a.highlights.filter((h): h is string => typeof h === 'string').slice(0, 4)
          : [],
        suggestions: Array.isArray(a.suggestions)
          ? a.suggestions.filter((s): s is string => typeof s === 'string').slice(0, 4)
          : [],
      };

      setHistory((prev) => [entry, ...prev].slice(0, 15));
      setSelectedId(entry.id);
    } catch {
      setError('Network error while contacting the Food Analyzer. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const deleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const safetyTone = (status: FoodAnalysisResult['pregnancySafety']) => {
    if (status === 'Safe') {
      return {
        box: 'border-emerald-500/35 bg-emerald-500/10',
        label: 'text-emerald-700 dark:text-emerald-300',
        icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />,
      };
    }
    if (status === 'Avoid in Pregnancy') {
      return {
        box: 'border-red-500/40 bg-red-500/10',
        label: 'text-red-700 dark:text-red-300',
        icon: <ShieldAlert className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />,
      };
    }
    return {
      box: 'border-amber-500/40 bg-amber-500/10',
      label: 'text-amber-700 dark:text-amber-300',
      icon: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />,
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)] sm:text-2xl">
            <UtensilsCrossed className="h-6 w-6 text-[var(--primary)]" />
            {t('pillar.food.title')}
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t('pillar.food.desc')}
          </p>
        </div>
        {todayTotals.count > 0 && (
          <div className="rounded-2xl border border-[var(--edge-2)] bg-[var(--chip)] px-4 py-2 text-right text-xs">
            <p className="font-semibold text-[var(--muted)]">Today&apos;s logged totals</p>
            <p className="font-display font-extrabold text-[var(--text)] tabular-nums">
              {todayTotals.calories} kcal · {todayTotals.protein}g protein
            </p>
          </div>
        )}
      </div>

      <SubTabBar
        items={FOOD_TABS}
        active={subTab}
        onChange={setSubTab}
        ariaLabel="Food analyzer sections"
      />

      {subTab === 'scan' && (
        <div className="space-y-6">
      {/* Input panel */}
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <p className="mb-2 text-xs font-bold text-[var(--muted)]">Your nutrition focus</p>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {GOALS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGoal(g)}
              className={`cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                goal === g
                  ? 'border-transparent bg-[var(--primary)] text-white'
                  : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)] hover:border-[var(--primary)] hover:text-[var(--text)]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <p className="mb-1.5 text-xs font-bold text-[var(--muted)]">Dietary preferences &amp; allergies (optional)</p>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {DIETARY_RESTRICTIONS.map((r) => {
            const active = restrictions.includes(r);
            return (
              <button
                key={r}
                type="button"
                onClick={() => toggleRestriction(r)}
                aria-pressed={active}
                className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-[0.72rem] font-semibold transition-colors ${
                  active
                    ? 'border-transparent bg-[var(--secondary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)] hover:border-[var(--secondary)] hover:text-[var(--text)]'
                }`}
              >
                {r}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_0.9fr]">
          <div>
            <label htmlFor="mealDesc" className="mb-1.5 block text-xs font-bold text-[var(--text)]">
              Describe your meal or snack
            </label>
            <textarea
              id="mealDesc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. 1 bowl oats with milk, chia seeds, sliced banana, and 1 tbsp peanut butter…"
              className="sc-input resize-y bg-[var(--glass-2)]"
            />
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setGoal(p.goal);
                    setDescription(p.text);
                    setError('');
                  }}
                  className="cursor-pointer whitespace-nowrap rounded-full border border-[var(--edge-hairline)] bg-[var(--glass-2)] px-3 py-1 text-[0.72rem] font-semibold text-[var(--muted)] transition-colors hover:border-[var(--secondary)] hover:text-[var(--text)]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col">
            <span className="mb-1.5 text-xs font-bold text-[var(--text)]">
              Or add a meal photo (optional)
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
              id="mealPhotoInput"
            />
            {imagePreview ? (
              <div className="relative flex-1 overflow-hidden rounded-2xl border border-[var(--edge-2)] bg-[var(--glass-2)]">
                <img
                  src={imagePreview}
                  alt="Selected meal preview"
                  className="h-36 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={clearImage}
                  aria-label="Remove meal photo"
                  className="sc-icon-btn absolute top-2 right-2 h-8 w-8 bg-[var(--glass-2)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label
                htmlFor="mealPhotoInput"
                className="flex h-36 flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--edge-2)] bg-[var(--glass-2)] px-4 text-center transition-colors hover:border-[var(--primary)]"
              >
                <Camera className="h-6 w-6 text-[var(--primary)]" />
                <span className="text-xs font-bold text-[var(--text)]">
                  Take or upload a meal photo
                </span>
                <span className="text-[0.7rem] text-[var(--muted)]">
                  JPEG, PNG, or WebP · resized automatically
                </span>
              </label>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300"
          >
            <span className="font-semibold">{error}</span>
            <button
              type="button"
              onClick={() => void analyzeMeal()}
              className="inline-flex cursor-pointer items-center gap-1 font-bold underline"
            >
              <RotateCcw className="h-3 w-3" />
              Retry
            </button>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[0.72rem] text-[var(--muted)]">
            Powered by SheCares AI. Nutritional values are realistic estimates for everyday guidance.
          </p>
          <button
            type="button"
            onClick={() => void analyzeMeal()}
            disabled={loading || (!description.trim() && !imageBase64)}
            className="sc-btn sc-btn-primary disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing meal…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Analyze Meal
              </>
            )}
          </button>
        </div>
      </div>

      {/* Results + History */}
      {currentResult && (
        <div className="sc-msg-in rounded-3xl border border-[var(--edge-2)] bg-[var(--glass-2)] p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[var(--primary)]">
                Focus: {currentResult.goal} · Best for {currentResult.bestCyclePhase}
              </p>
              <h4 className="font-display mt-0.5 text-2xl font-extrabold text-[var(--text)]">
                {currentResult.mealName}
              </h4>
              <p className="text-xs text-[var(--muted)]">{currentResult.servingSummary}</p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-[0.7rem] font-bold text-[var(--muted)]">Wellness fit</p>
                <p className="font-display sc-grad-text text-3xl font-extrabold tabular-nums">
                  {currentResult.wellnessScore}
                  <span className="text-sm text-[var(--muted)]">/100</span>
                </p>
              </div>
              <div className="rounded-2xl bg-[var(--chip)] px-3.5 py-2 text-center">
                <p className="text-[0.68rem] font-bold text-[var(--muted)]">Glycemic</p>
                <p className="font-display text-sm font-extrabold text-[var(--text)]">
                  {currentResult.glycemicImpact}
                </p>
              </div>
            </div>
          </div>

          {/* Pregnancy safety callout */}
          {(() => {
            const tone = safetyTone(currentResult.pregnancySafety);
            return (
              <div className={`mb-5 flex items-start gap-3 rounded-2xl border px-4 py-3 text-xs ${tone.box}`}>
                {tone.icon}
                <div>
                  <p className={`font-display font-extrabold ${tone.label}`}>
                    Pregnancy safety: {currentResult.pregnancySafety}
                  </p>
                  {currentResult.pregnancySafetyNote && (
                    <p className="mt-0.5 leading-relaxed text-[var(--text)]">
                      {currentResult.pregnancySafetyNote}
                    </p>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Macros */}
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-2xl bg-[var(--chip)] p-3.5">
              <p className="text-[0.7rem] font-bold text-[var(--muted)]">Calories</p>
              <p className="font-display mt-0.5 text-xl font-extrabold text-[var(--text)] tabular-nums">
                {currentResult.calories}
              </p>
              <p className="text-[0.66rem] text-[var(--muted)]">kcal</p>
            </div>
            {[
              { label: 'Protein', val: currentResult.proteinG, ref: 45, color: 'var(--primary)' },
              { label: 'Carbs', val: currentResult.carbsG, ref: 90, color: 'var(--secondary)' },
              { label: 'Fat', val: currentResult.fatG, ref: 35, color: '#f59e0b' },
              { label: 'Fiber', val: currentResult.fiberG, ref: 15, color: '#10b981' },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl bg-[var(--chip)] p-3.5">
                <p className="text-[0.7rem] font-bold text-[var(--muted)]">{m.label}</p>
                <p className="font-display mt-0.5 text-xl font-extrabold text-[var(--text)] tabular-nums">
                  {m.val}g
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--glass-2)]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.round((m.val / m.ref) * 100))}%`,
                      background: m.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Micronutrients */}
          {currentResult.micronutrients.length > 0 && (
            <div className="mb-5">
              <p className="mb-2 text-xs font-bold text-[var(--muted)]">
                Key women&apos;s micronutrients
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {currentResult.micronutrients.map((micro) => (
                  <div key={micro.name} className="rounded-2xl bg-[var(--chip)] px-3.5 py-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-[var(--text)]">{micro.name}</span>
                      <span
                        className={`font-extrabold ${
                          micro.level === 'High'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : micro.level === 'Low'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-[var(--secondary)]'
                        }`}
                      >
                        {micro.level}
                      </span>
                    </div>
                    {micro.note && <p className="mt-0.5 text-[var(--muted)]">{micro.note}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Highlights & Suggestions */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-[var(--chip)] p-4">
              <p className="font-display mb-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                What&apos;s great about this meal
              </p>
              <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text)]">
                {currentResult.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl bg-[var(--chip)] p-4">
              <p className="font-display mb-2 text-xs font-bold text-[var(--primary)]">
                Gentle swaps &amp; boosts
              </p>
              <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text)]">
                {currentResult.suggestions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--edge-hairline)] pt-4">
            <p className="text-[0.7rem] text-[var(--muted)]">
              Approximate estimates — not a substitute for individualized dietary or obstetric advice.
            </p>
            <button
              type="button"
              onClick={() =>
                onAskAi(
                  `I just analyzed "${currentResult.mealName}" (${currentResult.calories} kcal, ${currentResult.proteinG}g protein, pregnancy safety: ${currentResult.pregnancySafety}) for my goal "${currentResult.goal}". Can you suggest 2 quick, tasty ways to adapt it?`,
                )
              }
              className="sc-btn sc-btn-ghost sc-btn-sm"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
              Ask AI to adapt this meal
            </button>
          </div>
        </div>
      )}

      {/* Recent meal log */}
      {history.length > 0 && (
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="font-display text-sm font-bold text-[var(--text)]">
              Recent Analyzed Meals ({history.length})
            </h4>
            <button
              type="button"
              onClick={() => {
                setHistory([]);
                setSelectedId(null);
              }}
              className="cursor-pointer text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
            >
              Clear history
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((item) => {
              const active = item.id === currentResult?.id;
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs transition-colors ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--glass-2)]'
                      : 'border-transparent bg-[var(--glass-2)] hover:border-[var(--edge-2)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <p className="font-display truncate font-bold text-[var(--text)]">
                      {item.mealName}
                    </p>
                    <p className="truncate text-[0.68rem] text-[var(--muted)] tabular-nums">
                      {item.calories} kcal · {item.proteinG}g P · Score {item.wellnessScore}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteHistoryItem(item.id)}
                    aria-label={`Delete ${item.mealName}`}
                    className="cursor-pointer p-1 text-[var(--muted)] hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
        </div>
      )}

      {subTab === 'goals' && (
        <DailyGoalsPanel history={history} onAddManualMeal={handleAddManualMeal} />
      )}

      {subTab === 'safety' && <FoodSafetyAndCaffeinePanel />}

      {subTab === 'plans' && <MealPlansAndSwapsPanel onAddToGrocery={grocery.addMany} />}

      {subTab === 'cravings' && (
        <CravingsAndGroceryPanel
          items={grocery.items}
          onAddMany={grocery.addMany}
          onToggle={grocery.toggle}
          onRemove={grocery.remove}
          onClearChecked={grocery.clearChecked}
        />
      )}
    </div>
  );
}
