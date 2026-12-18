import { useEffect, useState } from 'react';
import {
  Baby,
  Brain,
  CalendarHeart,
  HandHeart,
  LayoutGrid,
  ShieldAlert,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import type { CareHubTab } from '../data/shecares';
import { useLanguage } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import { Odometer } from './Odometer';

interface HeroSectionProps {
  memberName?: string | null;
  onExploreHub: () => void;
  onOpenHubTab: (tab: CareHubTab) => void;
  onOpenChat: () => void;
}

const QUICK_LAUNCH: Array<{ id: CareHubTab; labelKey: TranslationKey; Icon: typeof Baby }> = [
  { id: 'pregnancy', labelKey: 'pillar.pregnancy.short', Icon: Baby },
  { id: 'period', labelKey: 'pillar.period.short', Icon: CalendarHeart },
  { id: 'mental', labelKey: 'pillar.mental.short', Icon: Brain },
  { id: 'safety', labelKey: 'pillar.safety.short', Icon: ShieldAlert },
  { id: 'caretaker', labelKey: 'pillar.caretaker.short', Icon: HandHeart },
  { id: 'food', labelKey: 'pillar.food.short', Icon: UtensilsCrossed },
];

export function HeroSection({
  memberName,
  onExploreHub,
  onOpenHubTab,
  onOpenChat,
}: HeroSectionProps) {
  const { language, t } = useLanguage();
  const [checkinsToday, setCheckinsToday] = useState(1204);
  const [avgAiSec, setAvgAiSec] = useState(2);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const id = window.setInterval(() => {
      setCheckinsToday((v) => v + Math.floor(Math.random() * 2) + 1);
      setAvgAiSec((v) => (v === 2 ? 3 : 2));
    }, 3600);

    return () => window.clearInterval(id);
  }, []);

  const headlineWords = t('hero.headline').split(/\s+/).filter(Boolean);

  return (
    <section
      id="home"
      className="relative z-[2] flex min-h-[min(100vh,920px)] items-center pt-32 pb-16 lg:pt-36 lg:pb-20"
    >
      <div className="sc-hero-scrim" aria-hidden="true" />
      <div className="sc-wrap grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.98fr)_minmax(0,1.02fr)]">
        <div className="max-w-[600px]">
          <p className="mb-6 flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--muted)]">
            {memberName ? (
              <>
                <span className="font-display font-extrabold text-[var(--primary)]">
                  {t('hero.welcomeBack')} {memberName.split(' ')[0]}
                </span>
                <span>{t('hero.toolsReady')}</span>
              </>
            ) : (
              <>
                <span className="font-display font-extrabold text-[var(--primary)] tabular-nums">
                  6
                </span>
                <span>{t('hero.tagline')}</span>
              </>
            )}
          </p>

          <h1
            key={language}
            className="font-display mb-5 text-[clamp(2.25rem,4.8vw,3.9rem)] font-extrabold tracking-[-0.04em] text-[var(--text)]"
          >
            {headlineWords.map((word, idx) => {
              const accent = idx === 2 || idx === 3;
              return (
                <span key={`${word}-${idx}`}>
                  <span className="sc-kw" style={{ ['--i' as string]: idx }}>
                    <span className={`sc-kw-i ${accent ? 'sc-grad-text' : ''}`}>{word}</span>
                  </span>
                  {idx < headlineWords.length - 1 ? ' ' : ''}
                </span>
              );
            })}
          </h1>

          <p className="mb-8 max-w-[500px] text-[1.04rem] leading-relaxed text-[var(--muted)]">
            {t('hero.desc')}
          </p>

          <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <button type="button" onClick={onExploreHub} className="sc-btn sc-btn-primary">
              <LayoutGrid className="h-[18px] w-[18px]" />
              {t('hero.exploreHub')}
            </button>
            <button type="button" onClick={onOpenChat} className="sc-btn sc-btn-ghost">
              <Sparkles className="h-[18px] w-[18px] text-[var(--primary)]" />
              {t('hero.talkAi')}
            </button>
          </div>

          <div className="flex flex-wrap gap-8 border-t border-[var(--edge-hairline)] pt-6">
            <div className="flex flex-col gap-0.5">
              <span className="font-display sc-grad-text text-[1.6rem] leading-tight font-extrabold tracking-[-0.04em] tabular-nums">
                6
              </span>
              <span className="text-xs font-medium text-[var(--muted)]">{t('hero.statTools')}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-display sc-grad-text text-[1.6rem] leading-tight font-extrabold tracking-[-0.04em] tabular-nums">
                <Odometer value={checkinsToday} />
              </span>
              <span className="text-xs font-medium text-[var(--muted)]">{t('hero.statCheckins')}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-display sc-grad-text text-[1.6rem] leading-tight font-extrabold tracking-[-0.04em] tabular-nums">
                ~<Odometer value={avgAiSec} />s
              </span>
              <span className="text-xs font-medium text-[var(--muted)]">{t('hero.statReply')}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2" aria-label="One-click tool shortcuts">
            {QUICK_LAUNCH.map(({ id, labelKey, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onOpenHubTab(id)}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--edge-hairline)] bg-[var(--glass)] px-3.5 py-2 text-xs font-bold text-[var(--text)] transition-all hover:-translate-y-0.5 hover:border-[var(--primary)] hover:text-[var(--primary)]"
              >
                <Icon className="h-3.5 w-3.5 text-[var(--primary)]" />
                {t(labelKey)}
              </button>
            ))}
          </div>
        </div>

        {/* Dedicated open stage for the Three.js care studio scene */}
        <div className="h-[260px] lg:h-[520px]" aria-hidden="true" />
      </div>
    </section>
  );
}
