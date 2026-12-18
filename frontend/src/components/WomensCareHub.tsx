import type { ComponentType } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  Brain,
  CalendarHeart,
  HandHeart,
  ShieldAlert,
  UtensilsCrossed,
} from 'lucide-react';
import type { CareHubTab, CaretakerProfile } from '../data/shecares';
import { useLanguage } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import { CaretakerModule } from './hub/CaretakerModule';
import { EmergencySafetyModule } from './hub/EmergencySafetyModule';
import { FoodAnalyzerModule } from './hub/FoodAnalyzerModule';
import { MentalWellnessModule } from './hub/MentalWellnessModule';
import { PeriodTrackerModule } from './hub/PeriodTrackerModule';
import { PregnancyCareModule } from './hub/PregnancyCareModule';

interface WomensCareHubProps {
  activeTab: CareHubTab;
  onSelectTab: (tab: CareHubTab) => void;
  onAskAi: (prompt: string) => void;
  onRequestCaretaker: (caretaker: CaretakerProfile) => void;
}

const TABS: Array<{
  id: CareHubTab;
  num: string;
  labelKey: TranslationKey;
  Icon: ComponentType<{ className?: string }>;
}> = [
  { id: 'pregnancy', num: '01', labelKey: 'pillar.pregnancy.title', Icon: Baby },
  { id: 'period', num: '02', labelKey: 'pillar.period.title', Icon: CalendarHeart },
  { id: 'mental', num: '03', labelKey: 'pillar.mental.title', Icon: Brain },
  { id: 'safety', num: '04', labelKey: 'pillar.safety.title', Icon: ShieldAlert },
  { id: 'caretaker', num: '05', labelKey: 'pillar.caretaker.title', Icon: HandHeart },
  { id: 'food', num: '06', labelKey: 'pillar.food.title', Icon: UtensilsCrossed },
];

export function WomensCareHub({
  activeTab,
  onSelectTab,
  onAskAi,
  onRequestCaretaker,
}: WomensCareHubProps) {
  const { t } = useLanguage();
  const currentIdx = Math.max(0, TABS.findIndex((item) => item.id === activeTab));
  const prevTab = TABS[(currentIdx - 1 + TABS.length) % TABS.length];
  const nextTab = TABS[(currentIdx + 1) % TABS.length];

  const handleQuickExit = () => {
    onSelectTab('mental');
    document.getElementById('checkin')?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
  };

  return (
    <section id="care-hub" className="relative z-[2] scroll-mt-24 py-20 lg:py-28">
      <div className="sc-wrap">
        <div className="sc-rev up mx-auto flex max-w-[660px] flex-col items-center text-center">
          <span className="sc-eyebrow">{t('hub.eyebrow')}</span>
          <h2 className="font-display mb-4 text-[clamp(1.95rem,4vw,3.15rem)] font-extrabold text-[var(--text)]">
            {t('hub.titleA')} <span className="sc-grad-text">{t('hub.titleB')}</span>
          </h2>
          <p className="text-[1rem] text-[var(--muted)]">{t('hub.desc')}</p>
        </div>

        {/* 6-tab switcher */}
        <div
          role="tablist"
          aria-label="Women's Care Hub tools"
          className="mt-10 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
        >
          {TABS.map(({ id, num, labelKey, Icon }) => {
            const active = id === activeTab;
            return (
              <button
                key={id}
                id={`tab-${id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`panel-${id}`}
                onClick={() => onSelectTab(id)}
                className={`flex cursor-pointer flex-col items-start gap-2 rounded-2xl border px-4 py-3.5 text-left transition-all ${
                  active
                    ? 'border-transparent bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-white shadow-[0_14px_30px_-14px_var(--glow)]'
                    : 'border-[var(--edge-hairline)] bg-[var(--glass)] text-[var(--text)] hover:-translate-y-0.5 hover:border-[var(--edge-2)]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <Icon className={`h-5 w-5 ${active ? 'text-white' : 'text-[var(--primary)]'}`} />
                  <span
                    className={`font-display text-[0.7rem] font-extrabold tabular-nums ${
                      active ? 'text-white/85' : 'text-[var(--muted)]'
                    }`}
                  >
                    {num}
                  </span>
                </div>
                <span className="font-display text-xs leading-tight font-bold sm:text-[0.82rem]">
                  {t(labelKey)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active module panel (sc-msg-in only, never .sc-rev so dynamic mounts stay visible) */}
        <div
          key={activeTab}
          id={`panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className="sc-glass sc-msg-in mt-6 p-5 sm:p-7 lg:p-8"
        >
          {activeTab === 'pregnancy' && <PregnancyCareModule onAskAi={onAskAi} />}
          {activeTab === 'period' && <PeriodTrackerModule onAskAi={onAskAi} />}
          {activeTab === 'mental' && <MentalWellnessModule onAskAi={onAskAi} />}
          {activeTab === 'safety' && <EmergencySafetyModule onQuickExit={handleQuickExit} />}
          {activeTab === 'caretaker' && (
            <CaretakerModule onRequestCaretaker={onRequestCaretaker} />
          )}
          {activeTab === 'food' && <FoodAnalyzerModule onAskAi={onAskAi} />}

          {/* Previous / Next navigation */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--edge-hairline)] pt-5">
            <button
              type="button"
              onClick={() => onSelectTab(prevTab.id)}
              className="sc-btn sc-btn-ghost sc-btn-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {prevTab.num}. {t(prevTab.labelKey)}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab(nextTab.id)}
              className="sc-btn sc-btn-ghost sc-btn-sm"
            >
              {nextTab.num}. {t(nextTab.labelKey)}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
