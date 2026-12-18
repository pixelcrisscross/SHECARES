import { useLanguage } from '../i18n/LanguageContext';

export function AboutSection() {
  const { t } = useLanguage();
  return (
    <section id="about" className="relative z-[2] py-8 lg:py-12">
      <div className="sc-wrap flex justify-center">
        <div className="sc-rev sc-glass inline-flex items-center gap-3.5 rounded-[22px] px-5 py-4">
          <div
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full"
            style={{ background: 'conic-gradient(var(--secondary) 98%, var(--edge-2) 0)' }}
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--bg)] text-xs font-extrabold text-[var(--secondary)] tabular-nums">
              98%
            </span>
          </div>
          <div>
            <p className="font-display text-sm font-bold text-[var(--text)]">{t('about.satisfaction')}</p>
            <p className="text-xs text-[var(--muted)]">{t('about.audited')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
