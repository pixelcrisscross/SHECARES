import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  Copy,
  Plus,
  ShieldAlert,
  Thermometer,
  Trash2,
} from 'lucide-react';
import {
  CRAMP_RELIEF_TIPS,
  MENSTRUAL_PRODUCTS,
  PCOS_PMS_CHECKS,
  PERIOD_STAGE_GUIDES,
  SEED_CYCLING_GUIDE,
} from '../../data/hubDetails';

export interface PeriodDayLogLike {
  flow: string;
  symptoms: string[];
  note: string;
  pain?: number;
  mucus?: string;
  sleep?: string;
}

const EXTRA_KEY = 'shecares-period-extra-v1';
const DAY_MS = 24 * 60 * 60 * 1000;

interface BbtEntry {
  date: string;
  tempC: number;
}

interface PeriodExtraStorage {
  pcosChecked: Record<string, boolean>;
  bbt: BbtEntry[];
  reminderEndsAt: number | null;
  reminderProduct: string;
}

function loadExtra(): PeriodExtraStorage {
  try {
    const raw = localStorage.getItem(EXTRA_KEY);
    if (!raw) return { pcosChecked: {}, bbt: [], reminderEndsAt: null, reminderProduct: 'Pad' };
    const p = JSON.parse(raw) as Partial<PeriodExtraStorage>;
    return {
      pcosChecked: p.pcosChecked && typeof p.pcosChecked === 'object' ? p.pcosChecked : {},
      bbt: Array.isArray(p.bbt) ? p.bbt.slice(0, 60) : [],
      reminderEndsAt: typeof p.reminderEndsAt === 'number' ? p.reminderEndsAt : null,
      reminderProduct: typeof p.reminderProduct === 'string' ? p.reminderProduct : 'Pad',
    };
  } catch {
    return { pcosChecked: {}, bbt: [], reminderEndsAt: null, reminderProduct: 'Pad' };
  }
}

function usePeriodExtra() {
  const [extra, setExtra] = useState<PeriodExtraStorage>(loadExtra);
  useEffect(() => {
    try {
      localStorage.setItem(EXTRA_KEY, JSON.stringify(extra));
    } catch {
      // Ignore storage errors
    }
  }, [extra]);
  return [extra, setExtra] as const;
}

function parseUtc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y || 2026, (m || 1) - 1, d || 1);
}

export function HormonePhaseBar({
  cycleDay,
  cycleLength,
  periodLength,
  ovulationOffset,
}: {
  cycleDay: number;
  cycleLength: number;
  periodLength: number;
  ovulationOffset: number;
}) {
  const clampedDay = Math.max(1, Math.min(cycleLength, cycleDay));
  const menPct = (periodLength / cycleLength) * 100;
  const folDays = Math.max(1, ovulationOffset - 1 - periodLength);
  const folPct = (folDays / cycleLength) * 100;
  const ovuPct = (3 / cycleLength) * 100;
  const lutPct = Math.max(5, 100 - menPct - folPct - ovuPct);
  const markerPct = ((clampedDay - 0.5) / cycleLength) * 100;

  return (
    <div className="mb-4 rounded-2xl bg-[var(--chip)] p-3.5">
      <div className="mb-1.5 flex items-center justify-between text-[0.7rem] font-bold text-[var(--muted)]">
        <span>Cycle Hormone Rhythm</span>
        <span className="tabular-nums">
          Day {cycleDay} / {cycleLength}
        </span>
      </div>
      <div className="relative h-3 w-full overflow-hidden rounded-full flex">
        <div style={{ width: `${menPct}%` }} className="bg-rose-500/80" title="Menstrual" />
        <div style={{ width: `${folPct}%` }} className="bg-amber-400/70" title="Follicular" />
        <div style={{ width: `${ovuPct}%` }} className="bg-teal-500" title="Ovulation" />
        <div style={{ width: `${lutPct}%` }} className="bg-indigo-400/75" title="Luteal" />
        <span
          aria-hidden="true"
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[var(--text)] shadow"
          style={{ left: `${markerPct}%` }}
        />
      </div>
      <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-[0.66rem] font-semibold text-[var(--muted)]">
        <span>Menstrual (low E/P)</span>
        <span>Follicular (↑ Estrogen)</span>
        <span>Ovulation (peak E)</span>
        <span>Luteal (↑ Progesterone)</span>
      </div>
    </div>
  );
}

export function PeriodInsightsPanel({
  starts,
  logs,
  cycleLength,
  periodLength,
  averageCycle,
}: {
  starts: string[];
  logs: Record<string, PeriodDayLogLike>;
  cycleLength: number;
  periodLength: number;
  averageCycle: number | null;
}) {
  const [copied, setCopied] = useState(false);

  const variance = useMemo(() => {
    const asc = [...starts].sort();
    const diffs: number[] = [];
    for (let i = 1; i < asc.length; i++) {
      const d = Math.round((parseUtc(asc[i]) - parseUtc(asc[i - 1])) / DAY_MS);
      if (d >= 15 && d <= 90) diffs.push(d);
    }
    if (diffs.length < 2) return null;
    const min = Math.min(...diffs);
    const max = Math.max(...diffs);
    return { min, max, spread: max - min, count: diffs.length };
  }, [starts]);

  const symptomCounts = useMemo(() => {
    const map = new Map<string, number>();
    let painSum = 0;
    let painCount = 0;
    Object.values(logs).forEach((l) => {
      l.symptoms.forEach((s) => map.set(s, (map.get(s) ?? 0) + 1));
      if (typeof l.pain === 'number' && l.pain > 0) {
        painSum += l.pain;
        painCount += 1;
      }
    });
    const sorted = Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return {
      sorted,
      max: sorted[0]?.[1] ?? 1,
      avgPain: painCount > 0 ? (painSum / painCount).toFixed(1) : null,
      totalDays: Object.keys(logs).length,
    };
  }, [logs]);

  const copyDoctorSummary = async () => {
    const lines = [
      'SHECARES CYCLE SUMMARY (for clinician visit)',
      `Last period start: ${starts[0] ?? 'Not logged'}`,
      `Configured cycle / period length: ${cycleLength} days / ${periodLength} days`,
      averageCycle !== null ? `Calculated average cycle: ${averageCycle} days` : 'Calculated average cycle: Need 2+ logged starts',
      variance ? `Cycle range: ${variance.min}–${variance.max} days (variation: ${variance.spread}d)` : '',
      `Recent period starts: ${starts.slice(0, 6).join(', ')}`,
      `Logged symptom days: ${symptomCounts.totalDays}`,
      symptomCounts.avgPain ? `Average logged cramp/pain rating: ${symptomCounts.avgPain} / 10` : '',
      symptomCounts.sorted.length > 0
        ? `Most frequent symptoms: ${symptomCounts.sorted.slice(0, 6).map(([s, c]) => `${s} (${c}d)`).join(', ')}`
        : 'Most frequent symptoms: None logged yet',
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const irregular = variance !== null && (variance.spread >= 7 || variance.min < 21 || variance.max > 35);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div>
          <h4 className="font-display text-base font-bold text-[var(--text)]">
            Cycle Regularity &amp; Doctor-Ready Summary
          </h4>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            {variance
              ? `Across ${variance.count} completed cycles: ${variance.min}–${variance.max} days (${variance.spread}d variation).`
              : 'Log at least 3 period start dates to calculate cycle-to-cycle variation.'}
          </p>
        </div>
        <button type="button" onClick={() => void copyDoctorSummary()} className="sc-btn sc-btn-primary sc-btn-sm">
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Summary Copied' : 'Copy Doctor Summary'}
        </button>
      </div>

      {irregular && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-[var(--text)]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>
            <strong>Noticeable cycle variation ({variance.spread} days):</strong> Occasional shifts happen from stress, travel, or illness. If cycles stay outside 21–35 days or vary by 7+ days for 3+ months, consider sharing this summary with a gynecologist.
          </p>
        </div>
      )}

      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h4 className="font-display text-sm font-bold text-[var(--text)]">Symptom Frequency</h4>
          {symptomCounts.avgPain && (
            <span className="text-xs font-bold text-[var(--primary)] tabular-nums">
              Avg pain: {symptomCounts.avgPain}/10
            </span>
          )}
        </div>
        {symptomCounts.sorted.length === 0 ? (
          <p className="text-xs text-[var(--muted)]">
            Log symptoms in the Calendar &amp; Log tab to see your personal patterns here.
          </p>
        ) : (
          <div className="space-y-2.5">
            {symptomCounts.sorted.map(([sym, count]) => (
              <div key={sym} className="text-xs">
                <div className="mb-1 flex justify-between">
                  <span className="font-semibold text-[var(--text)]">{sym}</span>
                  <span className="font-bold text-[var(--muted)] tabular-nums">{count}d</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--glass-2)]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.round((count / symptomCounts.max) * 100)}%`,
                      background: 'linear-gradient(90deg, var(--primary), var(--secondary))',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function PeriodPcosFertilityPanel({ todayIso }: { todayIso: string }) {
  const [extra, setExtra] = usePeriodExtra();
  const [tempInput, setTempInput] = useState('');

  const counts = useMemo(() => {
    const out = { PCOS: 0, PMS: 0, Endo: 0 };
    PCOS_PMS_CHECKS.forEach((q) => {
      if (extra.pcosChecked[q.id]) out[q.cluster] += 1;
    });
    return out;
  }, [extra.pcosChecked]);

  const addBbt = () => {
    const val = Number(tempInput);
    if (!Number.isFinite(val) || val < 34.5 || val > 40) return;
    const rounded = Number(val.toFixed(2));
    setExtra((p) => ({
      ...p,
      bbt: [{ date: todayIso, tempC: rounded }, ...p.bbt.filter((b) => b.date !== todayIso)].slice(0, 60),
    }));
    setTempInput('');
  };

  const recentBbt = useMemo(() => [...extra.bbt].slice(0, 14).reverse(), [extra.bbt]);
  const sparkPath = useMemo(() => {
    if (recentBbt.length < 2) return '';
    const temps = recentBbt.map((b) => b.tempC);
    const min = Math.min(...temps, 36.1);
    const max = Math.max(...temps, 37.0);
    const span = Math.max(0.2, max - min);
    return recentBbt
      .map((b, i) => {
        const x = (i / (recentBbt.length - 1)) * 280;
        const y = 56 - ((b.tempC - min) / span) * 48;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [recentBbt]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* PMS / PCOS self-reflection */}
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <h4 className="font-display mb-1 text-base font-bold text-[var(--text)]">
            PMS, PCOS &amp; Heavy-Pain Self-Check
          </h4>
          <p className="mb-3 text-xs text-[var(--muted)]">
            Informational reflection only—not a medical diagnosis. Check anything you notice over the last 3+ months.
          </p>
          <ul className="space-y-2 text-xs">
            {PCOS_PMS_CHECKS.map((q) => (
              <li key={q.id}>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-[var(--glass-2)] px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={Boolean(extra.pcosChecked[q.id])}
                    onChange={() =>
                      setExtra((p) => ({
                        ...p,
                        pcosChecked: { ...p.pcosChecked, [q.id]: !p.pcosChecked[q.id] },
                      }))
                    }
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[var(--primary)]"
                  />
                  <span className="text-[var(--text)]">{q.text}</span>
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded-2xl border border-[var(--edge-2)] bg-[var(--glass-2)] p-3 text-xs">
            {counts.PCOS >= 2 && (
              <p className="text-[var(--text)]">
                <strong className="text-[var(--primary)]">PCOS pattern ({counts.PCOS}/4):</strong> Consider discussing hormone labs (androgens, thyroid, insulin, prolactin) and an ultrasound with a gynecologist.
              </p>
            )}
            {counts.Endo >= 1 && (
              <p className="mt-1 text-[var(--text)]">
                <strong className="text-rose-600 dark:text-rose-400">Severe pain / heavy flow ({counts.Endo}/2):</strong> Disabling pain or soaking through pads hourly isn&apos;t something you have to “just push through”—ask a clinician about fibroids, anemia, or endometriosis.
              </p>
            )}
            {counts.PMS >= 1 && (
              <p className="mt-1 text-[var(--text)]">
                <strong className="text-[var(--secondary)]">Luteal / PMS cues ({counts.PMS}/2):</strong> Steady sleep, magnesium, complex carbs, and gentle walks often help; if mood shifts feel extreme, ask about PMDD.
              </p>
            )}
            {counts.PCOS < 2 && counts.Endo === 0 && counts.PMS === 0 && (
              <p className="text-[var(--muted)]">
                No elevated clusters selected yet. Keep tracking 2–3 cycles for clearer personal baselines.
              </p>
            )}
          </div>
        </div>

        {/* BBT Daily Log */}
        <div className="flex flex-col rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <h4 className="font-display mb-1 flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <Thermometer className="h-4 w-4 text-[var(--secondary)]" />
            Basal Body Temperature (BBT)
          </h4>
          <p className="mb-3 text-xs text-[var(--muted)]">
            Measure immediately upon waking before getting out of bed. A sustained ~0.3–0.5°C rise often follows ovulation.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addBbt();
            }}
            className="mb-3 flex gap-2"
          >
            <input
              type="number"
              step="0.01"
              min={34.5}
              max={40}
              value={tempInput}
              onChange={(e) => setTempInput(e.target.value)}
              placeholder="e.g. 36.45 °C"
              className="sc-input flex-1 bg-[var(--glass-2)] py-2 text-xs tabular-nums"
            />
            <button type="submit" className="sc-btn sc-btn-primary sc-btn-sm">
              <Plus className="h-3.5 w-3.5" />
              Log Today
            </button>
          </form>

          {recentBbt.length >= 2 && (
            <div className="mb-3 rounded-2xl bg-[var(--glass-2)] p-3">
              <svg viewBox="0 0 280 64" className="h-16 w-full" aria-label="BBT temperature trend">
                <path d={sparkPath} fill="none" stroke="var(--secondary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="mt-1 text-center text-[0.68rem] text-[var(--muted)]">
                Last {recentBbt.length} readings ({recentBbt[0].date} → {recentBbt[recentBbt.length - 1].date})
              </p>
            </div>
          )}

          {extra.bbt.length > 0 ? (
            <ul className="max-h-[200px] space-y-1.5 overflow-y-auto pr-1 text-xs">
              {extra.bbt.map((b) => (
                <li key={b.date} className="flex items-center justify-between rounded-xl bg-[var(--glass-2)] px-3 py-2">
                  <span className="text-[var(--muted)] tabular-nums">{b.date}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[var(--text)] tabular-nums">{b.tempC.toFixed(2)} °C</span>
                    <button
                      type="button"
                      onClick={() => setExtra((p) => ({ ...p, bbt: p.bbt.filter((x) => x.date !== b.date) }))}
                      aria-label="Delete BBT entry"
                      className="cursor-pointer text-[var(--muted)] hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-[var(--muted)]">
              No temperature readings logged yet.
            </p>
          )}
        </div>
      </div>

      {/* Seed cycling & syncing */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {SEED_CYCLING_GUIDE.map((item) => (
          <div key={item.phase} className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5 text-xs">
            <p className="font-bold text-[var(--primary)]">{item.days}</p>
            <h5 className="font-display mt-0.5 text-sm font-bold text-[var(--text)]">
              Seed Cycling · {item.phase}
            </h5>
            <p className="mt-2 font-semibold text-[var(--text)]">{item.seeds}</p>
            <p className="mt-1.5 text-[var(--muted)]">
              <strong className="text-[var(--text)]">Meals:</strong> {item.meals}
            </p>
            <p className="mt-1 text-[var(--muted)]">
              <strong className="text-[var(--text)]">Movement:</strong> {item.movement}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PeriodHygienePanel() {
  const [extra, setExtra] = usePeriodExtra();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!extra.reminderEndsAt) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [extra.reminderEndsAt]);

  const remainingSec = extra.reminderEndsAt ? Math.max(0, Math.floor((extra.reminderEndsAt - nowMs) / 1000)) : null;
  const expired = extra.reminderEndsAt !== null && remainingSec === 0;
  const formatHms = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return `${h}h ${String(m).padStart(2, '0')}m ${String(r).padStart(2, '0')}s`;
  };

  return (
    <div className="space-y-5">
      {/* Live change reminder */}
      <div className="rounded-3xl border border-[var(--edge-2)] bg-[var(--glass-2)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <Bell className="h-4 w-4 text-[var(--primary)]" />
              Pad / Tampon / Cup Change Reminder
            </h4>
            <p className="text-xs text-[var(--muted)]">
              Start a gentle timer to stay comfortable and lower irritation or TSS risk.
            </p>
          </div>
          {extra.reminderEndsAt && (
            <button
              type="button"
              onClick={() => setExtra((p) => ({ ...p, reminderEndsAt: null }))}
              className="sc-btn sc-btn-ghost sc-btn-sm"
            >
              Clear Timer
            </button>
          )}
        </div>

        {expired ? (
          <div role="alert" className="rounded-2xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-xs font-bold text-rose-700 dark:text-rose-300">
            Time to check or change your {extra.reminderProduct}!
          </div>
        ) : remainingSec !== null ? (
          <p className="font-display text-2xl font-extrabold text-[var(--primary)] tabular-nums">
            {formatHms(remainingSec)} <span className="text-xs font-semibold text-[var(--muted)]">until next {extra.reminderProduct} change</span>
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {(['Pad', 'Tampon', 'Menstrual Cup', 'Underwear'] as const).map((prod) => (
              <button
                key={prod}
                type="button"
                onClick={() => setExtra((p) => ({ ...p, reminderProduct: prod }))}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${
                  extra.reminderProduct === prod
                    ? 'border-transparent bg-[var(--secondary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--muted)]'
                }`}
              >
                {prod}
              </button>
            ))}
            <span className="mx-1 text-xs text-[var(--muted)]">·</span>
            {[3, 4, 6, 8].map((hrs) => (
              <button
                key={hrs}
                type="button"
                onClick={() => {
                  const ends = Date.now() + hrs * 3600 * 1000;
                  setNowMs(Date.now());
                  setExtra((p) => ({ ...p, reminderEndsAt: ends }));
                }}
                className="sc-btn sc-btn-primary sc-btn-sm tabular-nums"
              >
                In {hrs}h
              </button>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[0.72rem] text-[var(--text)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>
            <strong>TSS safety:</strong> Never leave a tampon in longer than 8 hours. Seek urgent care for sudden high fever, dizziness, vomiting, or a sunburn-like rash while using a tampon or cup.
          </p>
        </div>
      </div>

      {/* Product comparison */}
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <h4 className="font-display mb-3 text-base font-bold text-[var(--text)]">
          Menstrual Product Comparison
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--edge-hairline)] text-[var(--muted)]">
                <th className="py-2 pr-3 font-bold">Product</th>
                <th className="py-2 px-3 font-bold">Wear time</th>
                <th className="py-2 px-3 font-bold">Waste</th>
                <th className="py-2 px-3 font-bold">Best for</th>
                <th className="py-2 pl-3 font-bold">Tip</th>
              </tr>
            </thead>
            <tbody>
              {MENSTRUAL_PRODUCTS.map((p) => (
                <tr key={p.name} className="border-b border-[var(--edge-hairline)]/60 last:border-0">
                  <td className="py-2.5 pr-3 font-bold text-[var(--text)]">{p.name}</td>
                  <td className="py-2.5 px-3 text-[var(--primary)] tabular-nums">{p.wearTime}</td>
                  <td className="py-2.5 px-3 text-[var(--muted)]">{p.waste}</td>
                  <td className="py-2.5 px-3 text-[var(--text)]">{p.bestFor}</td>
                  <td className="py-2.5 pl-3 text-[var(--muted)]">{p.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cramp relief */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CRAMP_RELIEF_TIPS.map((tip) => (
          <div key={tip.title} className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h5 className="font-display font-bold text-[var(--text)]">{tip.title}</h5>
              <span className="shrink-0 font-bold text-[var(--secondary)]">{tip.timing}</span>
            </div>
            <p className="mt-1.5 leading-relaxed text-[var(--muted)]">{tip.detail}</p>
          </div>
        ))}
      </div>

      {/* Teen & Perimenopause */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {PERIOD_STAGE_GUIDES.map((g) => (
          <article key={g.stage} className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5 text-xs">
            <p className="font-bold text-[var(--primary)]">{g.age}</p>
            <h5 className="font-display mt-0.5 text-sm font-bold text-[var(--text)]">{g.stage}</h5>
            <p className="mt-1.5 leading-relaxed text-[var(--muted)]">{g.summary}</p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--text)]">
              {g.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
