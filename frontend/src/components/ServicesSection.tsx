import { useState } from 'react';
import type { MouseEvent } from 'react';
import {
  ArrowUpRight,
  Baby,
  Brain,
  CalendarHeart,
  ChevronDown,
  HandHeart,
  ShieldAlert,
  UtensilsCrossed,
} from 'lucide-react';
import { CARE_PILLARS } from '../data/shecares';
import type { CareHubTab } from '../data/shecares';
import { useLanguage } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';

interface ServicesSectionProps {
  onOpenHubTab: (tab: CareHubTab) => void;
}

function PillarIcon({ id }: { id: CareHubTab }) {
  switch (id) {
    case 'pregnancy':
      return <Baby className="h-6 w-6" />;
    case 'period':
      return <CalendarHeart className="h-6 w-6" />;
    case 'mental':
      return <Brain className="h-6 w-6" />;
    case 'safety':
      return <ShieldAlert className="h-6 w-6" />;
    case 'caretaker':
      return <HandHeart className="h-6 w-6" />;
    case 'food':
      return <UtensilsCrossed className="h-6 w-6" />;
  }
}

export function ServicesSection({ onOpenHubTab }: ServicesSectionProps) {
  const { t } = useLanguage();
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  const toggleCard = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (window.innerWidth <= 900) return;
    const card = e.currentTarget;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    card.style.setProperty('--mx', `${x * 100}%`);
    card.style.setProperty('--my', `${y * 100}%`);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 4.5}deg) rotateY(${(x - 0.5) * 6}deg) translateY(-5px)`;
    }
  };

  const handleMouseLeave = (e: MouseEvent<HTMLElement>) => {
    const card = e.currentTarget;
    card.style.transform = '';
    card.style.setProperty('--mx', '50%');
    card.style.setProperty('--my', '50%');
  };

  return (
    <section id="services" className="relative z-[2] py-20 lg:py-28">
      <div className="sc-wrap">
        <div className="sc-rev up mx-auto flex max-w-[640px] flex-col items-center text-center">
          <span className="sc-eyebrow">{t('services.eyebrow')}</span>
          <h2 className="font-display mb-4 text-[clamp(1.95rem,4vw,3.15rem)] font-extrabold text-[var(--text)]">
            {t('services.titleA')} <span className="sc-grad-text">{t('services.titleB')}</span>
          </h2>
          <p className="text-[1rem] text-[var(--muted)]">{t('services.desc')}</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-6">
          {CARE_PILLARS.map((pillar) => {
            const isOpen = Boolean(openIds[pillar.id]);
            const bentoSpan = 'md:col-span-3';

            return (
              <article
                key={pillar.id}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('button')) return;
                  toggleCard(pillar.id);
                }}
                className={`sc-bcard sc-rev up flex flex-col p-7 ${bentoSpan}`}
              >
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div
                    className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-[var(--edge-2)] text-[var(--primary)]"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(255,122,156,0.22), rgba(94,234,212,0.18))',
                    }}
                  >
                    <PillarIcon id={pillar.id} />
                  </div>
                  <span className="font-display text-xs font-bold text-[var(--muted)] tabular-nums">
                    {pillar.number} · {pillar.highlight}
                  </span>
                </div>

                <h3 className="font-display mb-2 text-[1.14rem] font-bold text-[var(--text)]">
                  {t(`pillar.${pillar.id}.title` as TranslationKey)}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--muted)]">
                  {t(`pillar.${pillar.id}.desc` as TranslationKey)}
                </p>

                <div
                  className={`overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isOpen ? 'mt-4 max-h-[360px] opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  <dl className="border-t border-dashed border-[var(--edge-2)] pt-3.5">
                    {pillar.details.map(([q, a]) => (
                      <div key={q} className="mt-2.5 first:mt-0">
                        <dt className="text-[0.82rem] font-bold text-[var(--text)]">{q}</dt>
                        <dd className="mt-0.5 text-[0.8rem] leading-relaxed text-[var(--muted)]">
                          {a}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
                  <button
                    type="button"
                    onClick={() => toggleCard(pillar.id)}
                    aria-expanded={isOpen}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[var(--secondary)] hover:underline"
                  >
                    {isOpen ? t('services.hideDetails') : t('services.viewDetails')}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenHubTab(pillar.id)}
                    className="sc-btn sc-btn-primary sc-btn-sm"
                  >
                    {t(`pillar.${pillar.id}.cta` as TranslationKey)}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
