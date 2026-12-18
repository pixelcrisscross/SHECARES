import { Activity, Droplets, Sparkles } from 'lucide-react';
import type { WellnessState } from '../data/shecares';
import { useLanguage } from '../i18n/LanguageContext';

interface WellnessSectionProps {
  wellness: WellnessState;
  onChange: (next: WellnessState) => void;
  onDiscussWithAi: () => void;
}

const CIRCUMFERENCE = 2 * Math.PI * 42;
const GLASS_INDICES = [0, 1, 2, 3, 4, 5, 6, 7];

interface RingProps {
  label: string;
  pct: number;
  gradId: string;
  from: string;
  to: string;
}

function ScoreRing({ label, pct, gradId, from, to }: RingProps) {
  const offset = CIRCUMFERENCE * (1 - pct / 100);
  return (
    <div className="rounded-[20px] bg-[var(--chip)] px-2 py-4 text-center">
      <div className="relative mx-auto h-[84px] w-[84px]">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={from} />
              <stop offset="100%" stopColor={to} />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="42" fill="none" stroke="var(--edge-hairline)" strokeWidth="8" />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
        </svg>
        <span className="font-display absolute inset-0 grid place-items-center text-sm font-extrabold text-[var(--text)] tabular-nums">
          {pct}%
        </span>
      </div>
      <p className="mt-2.5 text-xs font-semibold text-[var(--muted)]">{label}</p>
    </div>
  );
}

export function WellnessSection({ wellness, onChange, onDiscussWithAi }: WellnessSectionProps) {
  const { t } = useLanguage();
  const hydroPct = Math.round((wellness.glasses / 8) * 100);
  const moodPct = wellness.mood * 10;
  const energyPct = wellness.energy * 10;
  const overall = Math.round((hydroPct + moodPct + energyPct) / 3);

  const toggleGlass = (idx: number) => {
    const isFilled = idx < wellness.glasses;
    onChange({ ...wellness, glasses: isFilled ? idx : idx + 1 });
  };

  const moodSliderPct = ((wellness.mood - 1) / 9) * 100;
  const energySliderPct = ((wellness.energy - 1) / 9) * 100;

  return (
    <section id="checkin" className="relative z-[2] py-20 lg:py-28">
      <div className="sc-wrap">
        <div className="sc-rev up mx-auto flex max-w-[600px] flex-col items-center text-center">
          <span className="sc-eyebrow">{t('wellness.eyebrow')}</span>
          <h2 className="font-display mb-4 text-[clamp(1.95rem,4vw,3.15rem)] font-extrabold text-[var(--text)]">
            {t('wellness.titleA')} <span className="sc-grad-text">{t('wellness.titleB')}</span>
          </h2>
          <p className="text-[1rem] text-[var(--muted)]">{t('wellness.desc')}</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-[1.1fr_1fr]">
          <div className="sc-glass sc-rev left p-7">
            <h3 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
              <Droplets className="h-[18px] w-[18px] text-[var(--primary)]" />
              {t('wellness.hydration')}
            </h3>
            <p className="mt-1 mb-5 text-xs text-[var(--muted)]">{t('wellness.tapGlass')}</p>

            <div className="mb-3 flex flex-wrap gap-2.5" role="group" aria-label="Water glasses logged">
              {GLASS_INDICES.map((idx) => {
                const on = idx < wellness.glasses;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleGlass(idx)}
                    aria-pressed={on}
                    aria-label={`${idx + 1} ${idx === 0 ? 'glass' : 'glasses'} of water`}
                    className={`sc-gdrop ${on ? 'on' : ''}`}
                  />
                );
              })}
            </div>
            <p className="mb-6 text-sm font-medium text-[var(--muted)] tabular-nums">
              <strong className="font-display font-bold text-[var(--secondary)]">
                {wellness.glasses}
              </strong>{' '}
              {t('wellness.ofGlasses')}
            </p>

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="moodSlider"
                  className="mb-2 flex items-center justify-between text-sm font-semibold text-[var(--text)]"
                >
                  <span>{t('wellness.mood')}</span>
                  <span className="font-display font-bold text-[var(--primary)] tabular-nums">
                    {wellness.mood}/10
                  </span>
                </label>
                <input
                  id="moodSlider"
                  type="range"
                  min={1}
                  max={10}
                  value={wellness.mood}
                  onChange={(e) => onChange({ ...wellness, mood: Number(e.target.value) })}
                  className="sc-range"
                  style={{ ['--pct' as string]: `${moodSliderPct}%` }}
                />
              </div>

              <div>
                <label
                  htmlFor="energySlider"
                  className="mb-2 flex items-center justify-between text-sm font-semibold text-[var(--text)]"
                >
                  <span>{t('wellness.energy')}</span>
                  <span className="font-display font-bold text-[var(--primary)] tabular-nums">
                    {wellness.energy}/10
                  </span>
                </label>
                <input
                  id="energySlider"
                  type="range"
                  min={1}
                  max={10}
                  value={wellness.energy}
                  onChange={(e) => onChange({ ...wellness, energy: Number(e.target.value) })}
                  className="sc-range"
                  style={{ ['--pct' as string]: `${energySliderPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="sc-glass sc-rev right flex flex-col justify-between p-7">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
                    <Activity className="h-[18px] w-[18px] text-[var(--primary)]" />
                    {t('wellness.score')}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--muted)]">{t('wellness.scoreDesc')}</p>
                </div>
                <span className="font-display sc-grad-text text-2xl font-extrabold tabular-nums">
                  {overall}%
                </span>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3">
                <ScoreRing
                  label={t('wellness.hydroLabel')}
                  pct={hydroPct}
                  gradId="scRingHydro"
                  from="#5EEAD4"
                  to="#14B8A6"
                />
                <ScoreRing
                  label={t('wellness.mood')}
                  pct={moodPct}
                  gradId="scRingMood"
                  from="#FF7A9C"
                  to="#FF4D79"
                />
                <ScoreRing
                  label={t('wellness.energy')}
                  pct={energyPct}
                  gradId="scRingEnergy"
                  from="#FF7A9C"
                  to="#14B8A6"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--edge-hairline)] pt-5">
              <p className="text-xs text-[var(--muted)]">{t('wellness.wantTips')}</p>
              <button
                type="button"
                onClick={onDiscussWithAi}
                className="sc-btn sc-btn-ghost sc-btn-sm"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                {t('wellness.askAiToday')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
