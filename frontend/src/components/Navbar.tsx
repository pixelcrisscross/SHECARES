import { useEffect, useRef, useState } from 'react';
import {
  CalendarHeart,
  ChevronDown,
  HeartPulse,
  LogOut,
  Menu,
  Moon,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { CARE_PILLARS } from '../data/shecares';
import type { CareHubTab, Theme } from '../data/shecares';
import type { UserProfileDoc } from '../firebase';
import { useLanguage } from '../i18n/LanguageContext';
import type { LanguageCode, TranslationKey } from '../i18n/translations';
import type { AuthMode } from './AuthPage';
import { LanguageSwitcher } from './LanguageSwitcher';

interface NavbarProps {
  theme: Theme;
  userProfile: UserProfileDoc | null;
  onToggleTheme: () => void;
  onLanguageChange: (lang: LanguageCode) => void;
  onOpenAuth: (mode: AuthMode) => void;
  onSignOut: () => void;
  onOpenBooking: () => void;
  onOpenChat: () => void;
  onOpenHubTab: (tab: CareHubTab) => void;
  onUpdateCareFocus: (tab: CareHubTab) => void;
}

const LINKS: Array<{ href: string; key: TranslationKey }> = [
  { href: '#about', key: 'nav.about' },
  { href: '#services', key: 'nav.programs' },
  { href: '#care-hub', key: 'nav.careHub' },
  { href: '#checkin', key: 'nav.wellness' },
  { href: '#contact', key: 'nav.contact' },
];

export function Navbar({
  theme,
  userProfile,
  onToggleTheme,
  onLanguageChange,
  onOpenAuth,
  onSignOut,
  onOpenBooking,
  onOpenChat,
  onOpenHubTab,
  onUpdateCareFocus,
}: NavbarProps) {
  const { t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 30);
      const y = window.scrollY + 180;
      const ids = ['home', 'about', 'services', 'care-hub', 'checkin', 'contact'];
      let current = 'home';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) current = id;
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setAccountOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const firstName = userProfile?.displayName?.split(' ')[0] || t('common.member');
  const initials = (userProfile?.displayName || 'M')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header
        className={`fixed top-3.5 left-1/2 z-[70] flex w-[min(1280px,94vw)] -translate-x-1/2 items-center justify-between gap-3 rounded-full border border-[var(--edge-hairline)] bg-[var(--glass)] pl-5 pr-2.5 transition-all duration-300 ${
          scrolled ? 'py-1.5 shadow-[var(--shadow-lg)]' : 'py-2.5 shadow-[var(--shadow)]'
        }`}
      >
        {/* Zone 1: Brand */}
        <a
          href="#home"
          className="font-display flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[1.12rem] font-extrabold tracking-[-0.035em] text-[var(--text)]"
        >
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white"
            style={{
              background: 'linear-gradient(135deg, var(--primary-2), var(--primary))',
              boxShadow: '0 10px 22px -10px var(--glow)',
            }}
          >
            <HeartPulse className="h-[19px] w-[19px]" />
          </span>
          <span>
            She<span className="sc-grad-text">Cares</span>
          </span>
        </a>

        {/* Zone 2: Primary nav links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => {
            const isActive = `#${activeId}` === link.href;
            return (
              <a
                key={link.href}
                href={link.href}
                className={`relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[0.86rem] font-semibold transition-colors ${
                  isActive
                    ? 'bg-[var(--chip)] text-[var(--text)]'
                    : 'text-[var(--muted)] hover:bg-[var(--chip)] hover:text-[var(--text)]'
                }`}
              >
                {t(link.key)}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-1/2 h-[3px] w-4 -translate-x-1/2 rounded-full bg-[var(--primary)]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Language + Theme + Auth / Account + Mobile menu */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden sm:block">
            <LanguageSwitcher compact onSelect={onLanguageChange} />
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="sc-icon-btn"
          >
            {theme === 'dark' ? <Sun className="h-[17px] w-[17px]" /> : <Moon className="h-[17px] w-[17px]" />}
          </button>

          {userProfile ? (
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-[var(--edge-hairline)] bg-[var(--chip)] py-1 pr-3 pl-1 text-xs font-bold text-[var(--text)] transition-colors hover:border-[var(--primary)]"
              >
                <span
                  className="font-display grid h-8 w-8 place-items-center rounded-full text-[0.7rem] font-extrabold text-white"
                  style={{ background: 'linear-gradient(135deg, var(--primary-2), var(--primary))' }}
                >
                  {initials}
                </span>
                <span className="hidden max-w-[100px] truncate sm:inline">{firstName}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[var(--muted)] transition-transform ${
                    accountOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {accountOpen && (
                <div
                  role="menu"
                  className="sc-glass-strong sc-msg-in absolute right-0 mt-2.5 w-64 rounded-3xl p-4"
                >
                  <div className="mb-3 border-b border-[var(--edge-hairline)] pb-3">
                    <p className="font-display truncate text-sm font-extrabold text-[var(--text)]">
                      {userProfile.displayName}
                    </p>
                    <p className="truncate text-xs text-[var(--muted)] tabular-nums">
                      {userProfile.phone || t('common.member')}
                    </p>
                  </div>

                  <p className="mb-1.5 text-[0.7rem] font-bold text-[var(--muted)]">
                    {t('nav.primaryFocus')}
                  </p>
                  <div className="mb-3 grid grid-cols-2 gap-1">
                    {CARE_PILLARS.map((p) => {
                      const active = userProfile.careFocus === p.id;
                      const shortKey = `pillar.${p.id}.short` as TranslationKey;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onUpdateCareFocus(p.id);
                            onOpenHubTab(p.id);
                            setAccountOpen(false);
                          }}
                          className={`cursor-pointer truncate rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-[var(--primary)] text-white'
                              : 'bg-[var(--chip)] text-[var(--text)] hover:text-[var(--primary)]'
                          }`}
                        >
                          {t(shortKey)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1 border-t border-[var(--edge-hairline)] pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        onOpenBooking();
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[var(--text)] transition-colors hover:bg-[var(--chip)]"
                    >
                      <CalendarHeart className="h-3.5 w-3.5 text-[var(--primary)]" />
                      {t('nav.bookSession')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        onSignOut();
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      {t('nav.signOut')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="hidden cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-[0.84rem] font-bold text-[var(--text)] transition-colors hover:bg-[var(--chip)] hover:text-[var(--primary)] sm:inline-flex"
              >
                {t('nav.login')}
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="sc-btn sc-btn-primary sc-btn-sm hidden sm:inline-flex"
              >
                {t('nav.register')}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="sc-icon-btn lg:hidden"
          >
            {menuOpen ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </header>

      {/* Mobile drawer scrim */}
      <div
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-[72] bg-slate-950/50 transition-opacity duration-300 lg:hidden ${
          menuOpen ? 'visible opacity-100' : 'invisible opacity-0 pointer-events-none'
        }`}
      />

      {/* Mobile slide-in menu */}
      <aside
        aria-label="Mobile navigation"
        className={`fixed top-0 right-0 z-[75] flex h-screen w-[min(320px,84vw)] flex-col gap-1.5 overflow-y-auto border-l border-[var(--edge-hairline)] bg-[var(--glass-2)] px-6 pt-24 pb-8 shadow-[-28px_0_64px_-28px_rgba(0,0,0,0.3)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="mb-3">
          <p className="mb-1.5 px-1 text-xs font-bold text-[var(--muted)]">{t('common.language')}</p>
          <LanguageSwitcher fullWidth onSelect={onLanguageChange} />
        </div>

        <a
          href="#home"
          onClick={() => setMenuOpen(false)}
          className="rounded-2xl px-4 py-3 text-base font-semibold text-[var(--text)] transition-colors hover:bg-[var(--chip)]"
        >
          {t('nav.home')}
        </a>
        {LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            onClick={() => setMenuOpen(false)}
            className="rounded-2xl px-4 py-3 text-base font-semibold text-[var(--text)] transition-colors hover:bg-[var(--chip)]"
          >
            {t(link.key)}
          </a>
        ))}
        <button
          type="button"
          onClick={() => {
            setMenuOpen(false);
            onOpenChat();
          }}
          className="mt-1 rounded-2xl px-4 py-3 text-left text-base font-bold text-[var(--primary)] transition-colors hover:bg-[var(--chip)]"
        >
          {t('nav.askAi')}
        </button>

        <div className="mt-4 flex flex-col gap-2 border-t border-[var(--edge-hairline)] pt-4">
          {userProfile ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenBooking();
                }}
                className="sc-btn sc-btn-primary w-full"
              >
                {t('nav.bookSession')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSignOut();
                }}
                className="sc-btn sc-btn-ghost w-full"
              >
                <LogOut className="h-4 w-4" />
                {t('nav.signOut')}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAuth('register');
                }}
                className="sc-btn sc-btn-primary w-full"
              >
                <UserIcon className="h-4 w-4" />
                {t('nav.register')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAuth('login');
                }}
                className="sc-btn sc-btn-ghost w-full"
              >
                {t('nav.login')}
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
