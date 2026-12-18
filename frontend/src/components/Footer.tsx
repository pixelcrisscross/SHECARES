import { HeartPulse } from 'lucide-react';
import { CARE_PILLARS } from '../data/shecares';
import type { CareHubTab } from '../data/shecares';
import { useLanguage } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';

interface FooterProps {
  isSignedIn: boolean;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onSignOut: () => void;
  onOpenHubTab: (tab: CareHubTab) => void;
  onOpenChat: () => void;
  onOpenSos: () => void;
}

export function Footer({
  isSignedIn,
  onOpenAuth,
  onSignOut,
  onOpenHubTab,
  onOpenChat,
  onOpenSos,
}: FooterProps) {
  const { t } = useLanguage();
  return (
    <footer className="relative z-[2] mt-8 border-t border-[var(--edge-hairline)] pt-16 pb-24 lg:pb-12">
      <div className="sc-wrap">
        <div className="mb-11 grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <a
              href="#home"
              className="font-display mb-3.5 inline-flex items-center gap-2.5 text-lg font-extrabold tracking-[-0.035em] text-[var(--text)]"
            >
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white"
                style={{ background: 'linear-gradient(135deg, var(--primary-2), var(--primary))' }}
              >
                <HeartPulse className="h-[18px] w-[18px]" />
              </span>
              <span>
                She<span className="sc-grad-text">Cares</span>
              </span>
            </a>
            <p className="max-w-[300px] text-sm leading-relaxed text-[var(--muted)]">
              {t('footer.desc')}
            </p>
          </div>

          <div>
            <h3 className="font-display mb-3.5 text-xs font-bold tracking-[0.08em] text-[var(--muted)]">
              {t('nav.careHub')}
            </h3>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              {CARE_PILLARS.map((pillar) => (
                <li key={pillar.id}>
                  <button
                    type="button"
                    onClick={() => onOpenHubTab(pillar.id)}
                    className="cursor-pointer transition-colors hover:text-[var(--primary)]"
                  >
                    {t(`pillar.${pillar.id}.title` as TranslationKey)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display mb-3.5 text-xs font-bold tracking-[0.08em] text-[var(--muted)]">
              {t('footer.explore')}
            </h3>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              <li><a href="#about" className="transition-colors hover:text-[var(--primary)]">{t('nav.about')}</a></li>
              <li><a href="#services" className="transition-colors hover:text-[var(--primary)]">{t('nav.programs')}</a></li>
              <li><a href="#care-hub" className="transition-colors hover:text-[var(--primary)]">{t('nav.careHub')}</a></li>
              <li><a href="#checkin" className="transition-colors hover:text-[var(--primary)]">{t('nav.wellness')}</a></li>
              <li><a href="#contact" className="transition-colors hover:text-[var(--primary)]">{t('nav.contact')}</a></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display mb-3.5 text-xs font-bold tracking-[0.08em] text-[var(--muted)]">
              {t('footer.support')}
            </h3>
            <ul className="space-y-2 text-sm text-[var(--muted)]">
              <li>
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="cursor-pointer transition-colors hover:text-[var(--primary)]"
                >
                  {t('nav.askAi')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenHubTab('safety')}
                  className="cursor-pointer transition-colors hover:text-[var(--primary)]"
                >
                  {t('footer.safetyToolkit')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSos}
                  className="cursor-pointer transition-colors hover:text-[var(--primary)]"
                >
                  {t('sos.title')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenHubTab('caretaker')}
                  className="cursor-pointer transition-colors hover:text-[var(--primary)]"
                >
                  {t('footer.findCaretaker')}
                </button>
              </li>
              {isSignedIn ? (
                <li>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="cursor-pointer transition-colors hover:text-[var(--primary)]"
                  >
                    {t('nav.signOut')}
                  </button>
                </li>
              ) : (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('login')}
                      className="cursor-pointer transition-colors hover:text-[var(--primary)]"
                    >
                      {t('nav.login')}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register')}
                      className="cursor-pointer transition-colors hover:text-[var(--primary)]"
                    >
                      {t('nav.register')}
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--edge-hairline)] pt-6 text-xs text-[var(--muted)]">
          <span>{t('footer.rights')}</span>
          <span>{t('footer.disclaimer')}</span>
        </div>
      </div>
    </footer>
  );
}
