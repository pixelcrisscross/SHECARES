import { useState } from 'react';
import type { ComponentType, FormEvent } from 'react';
import {
  ArrowRight,
  Baby,
  Brain,
  CalendarHeart,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  HandHeart,
  HeartPulse,
  Loader2,
  Lock,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';
import type { CareHubTab, Theme } from '../data/shecares';
import {
  MAX_DISPLAY_NAME_LEN,
  MAX_PASSWORD_LEN,
  MAX_PHONE_LEN,
  MIN_PASSWORD_LEN,
  MIN_PHONE_LEN,
  PHONE_PATTERN,
} from '../firebase';
import { useLanguage } from '../i18n/LanguageContext';
import type { LanguageCode, TranslationKey } from '../i18n/translations';
import { AuthScene3D } from './AuthScene3D';
import { LanguageSwitcher } from './LanguageSwitcher';

export type AuthMode = 'login' | 'register';

interface AuthPageProps {
  mode: AuthMode;
  theme: Theme;
  busy: boolean;
  error: string;
  onChangeMode: (mode: AuthMode) => void;
  onToggleTheme: () => void;
  onLanguageChange?: (lang: LanguageCode) => void;
  onLogin: (opts: { name: string; password: string }) => void;
  onRegister: (opts: {
    name: string;
    phone: string;
    password: string;
    careFocus: CareHubTab;
  }) => void;
  onEnterWebsite: (tab?: CareHubTab) => void;
}

const FOCUS_ITEMS: Array<{
  id: CareHubTab;
  labelKey: TranslationKey;
  Icon: ComponentType<{ className?: string }>;
}> = [
  { id: 'pregnancy', labelKey: 'pillar.pregnancy.short', Icon: Baby },
  { id: 'period', labelKey: 'pillar.period.short', Icon: CalendarHeart },
  { id: 'mental', labelKey: 'pillar.mental.short', Icon: Brain },
  { id: 'safety', labelKey: 'pillar.safety.short', Icon: ShieldAlert },
  { id: 'caretaker', labelKey: 'pillar.caretaker.short', Icon: HandHeart },
  { id: 'food', labelKey: 'pillar.food.short', Icon: UtensilsCrossed },
];

function passwordStrength(pwd: string): 'none' | 'weak' | 'fair' | 'strong' {
  if (!pwd) return 'none';
  if (pwd.length < MIN_PASSWORD_LEN) return 'weak';
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
  if (score >= 3) return 'strong';
  if (score >= 1) return 'fair';
  return 'weak';
}

export function AuthPage({
  mode,
  theme,
  busy,
  error,
  onChangeMode,
  onToggleTheme,
  onLanguageChange,
  onLogin,
  onRegister,
  onEnterWebsite,
}: AuthPageProps) {
  const { t } = useLanguage();

  // Login fields
  const [loginName, setLoginName] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  // Register fields
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [careFocus, setCareFocus] = useState<CareHubTab>('pregnancy');
  const [accepted, setAccepted] = useState(true);

  const [localError, setLocalError] = useState('');
  const [energized, setEnergized] = useState(false);

  const isRegister = mode === 'register';
  const shownError = localError || error;
  const strength = passwordStrength(regPassword);

  const switchMode = (next: AuthMode) => {
    setLocalError('');
    onChangeMode(next);
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalError('');
    const cleanName = loginName.trim().replace(/\s+/g, ' ');
    if (!cleanName) {
      setLocalError(t('auth.errNameRequired'));
      return;
    }
    if (!loginPassword) {
      setLocalError(t('auth.errPasswordRequired'));
      return;
    }
    onLogin({ name: cleanName, password: loginPassword });
  };

  const handleRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalError('');
    const cleanName = regName.trim().replace(/\s+/g, ' ');
    const cleanPhone = regPhone.trim().replace(/\s+/g, ' ');
    const digitCount = cleanPhone.replace(/\D/g, '').length;

    if (!cleanName) {
      setLocalError(t('auth.errNameRequired'));
      return;
    }
    if (
      cleanPhone.length < MIN_PHONE_LEN ||
      cleanPhone.length > MAX_PHONE_LEN ||
      !PHONE_PATTERN.test(cleanPhone) ||
      digitCount < 7
    ) {
      setLocalError(t('auth.errPhoneInvalid'));
      return;
    }
    if (regPassword.length < MIN_PASSWORD_LEN) {
      setLocalError(t('auth.errPasswordShort'));
      return;
    }
    if (regPassword !== regConfirm) {
      setLocalError(t('auth.errPasswordMismatch'));
      return;
    }
    if (!accepted) {
      setLocalError(t('auth.errAcceptRequired'));
      return;
    }
    onRegister({
      name: cleanName,
      phone: cleanPhone,
      password: regPassword,
      careFocus,
    });
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-clip">
      {/* Live iridescent 3D sculpture */}
      <AuthScene3D
        mode={mode}
        theme={theme}
        focusAccent={careFocus}
        energized={energized || busy}
      />

      {/* Soft readability vignette (no backdrop-filter over WebGL) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            theme === 'dark'
              ? 'radial-gradient(ellipse 75% 75% at 50% 50%, transparent 18%, rgba(7,11,20,0.68) 100%)'
              : 'radial-gradient(ellipse 75% 75% at 50% 50%, transparent 22%, rgba(246,249,252,0.58) 100%)',
        }}
      />

      {/* Minimal top utility bar */}
      <header className="relative z-10 mx-auto flex w-[min(1240px,92vw)] items-center justify-between gap-3 pt-5 pb-3">
        <button
          type="button"
          onClick={() => onEnterWebsite()}
          className="font-display flex shrink-0 cursor-pointer items-center gap-2.5 text-lg font-extrabold tracking-[-0.035em] text-[var(--text)]"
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
        </button>

        <div className="flex items-center gap-2">
          <LanguageSwitcher compact onSelect={onLanguageChange} />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="sc-icon-btn"
          >
            {theme === 'dark' ? <Sun className="h-[17px] w-[17px]" /> : <Moon className="h-[17px] w-[17px]" />}
          </button>
          <button
            type="button"
            onClick={() => onEnterWebsite()}
            className="sc-btn sc-btn-ghost sc-btn-sm hidden sm:inline-flex"
          >
            {t('auth.enterWebsite')}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Main split 3D auth stage */}
      <main className="relative z-10 mx-auto grid w-[min(1180px,92vw)] flex-1 grid-cols-1 items-center gap-8 py-5 lg:grid-cols-2 lg:gap-12 lg:py-8">
        {/* Open editorial 3D showcase panel (swaps sides smoothly with the sculpture) */}
        <section
          aria-live="polite"
          className={`flex flex-col justify-end pt-20 text-center lg:pt-0 lg:text-left ${
            isRegister ? 'lg:order-2 lg:pl-8' : 'lg:order-1 lg:pr-8'
          }`}
        >
          <div
            key={mode}
            className="sc-msg-in mx-auto max-w-[460px] rounded-[28px] border border-[var(--edge-hairline)] bg-[var(--glass)] p-6 lg:mx-0 lg:mt-48 lg:p-7"
          >
            <span className="sc-eyebrow">
              {isRegister ? t('auth.eyebrowRegister') : t('auth.eyebrowLogin')}
            </span>
            <h1 className="font-display text-[clamp(2rem,3.8vw,3rem)] font-extrabold tracking-[-0.04em] text-[var(--text)]">
              {isRegister ? (
                <>
                  {t('auth.heroRegisterA')}{' '}
                  <span className="sc-grad-text">{t('auth.heroRegisterB')}</span>
                </>
              ) : (
                <>
                  {t('auth.heroLoginA')}{' '}
                  <span className="sc-grad-text">{t('auth.heroLoginB')}</span>
                </>
              )}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
              {isRegister ? t('auth.heroRegisterDesc') : t('auth.heroLoginDesc')}
            </p>

            <ul className="mt-5 space-y-2 text-left text-xs font-medium text-[var(--text)]">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--secondary)]" />
                {t('auth.bullet1')}
              </li>
              <li className="flex items-center gap-2">
                <Globe className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                {t('auth.bullet2')}
              </li>
              <li className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0 text-[var(--secondary)]" />
                {t('auth.bullet3')}
              </li>
            </ul>
          </div>
        </section>

        {/* 3D Interactive Form Card */}
        <section
          onMouseEnter={() => setEnergized(true)}
          onMouseLeave={() => setEnergized(false)}
          className={`mx-auto w-full max-w-[470px] [perspective:1400px] ${
            isRegister ? 'lg:order-1' : 'lg:order-2'
          }`}
        >
          <div className="sc-glass-strong rounded-[30px] p-6 sm:p-8">
            {/* Segmented Login / Register switcher */}
            <div
              role="tablist"
              aria-label="Account mode"
              className="relative mb-6 grid grid-cols-2 rounded-full border border-[var(--edge-hairline)] bg-[var(--chip)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isRegister}
                onClick={() => switchMode('login')}
                className={`relative z-[1] cursor-pointer whitespace-nowrap rounded-full py-2.5 text-sm font-bold transition-colors ${
                  !isRegister
                    ? 'bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-white shadow-[0_10px_24px_-12px_var(--glow)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {t('auth.login')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isRegister}
                onClick={() => switchMode('register')}
                className={`relative z-[1] cursor-pointer whitespace-nowrap rounded-full py-2.5 text-sm font-bold transition-colors ${
                  isRegister
                    ? 'bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-white shadow-[0_10px_24px_-12px_var(--glow)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {t('auth.register')}
              </button>
            </div>

            {!isRegister ? (
              <form key="login-pane" onSubmit={handleLoginSubmit} noValidate className="sc-auth-flip space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-[var(--text)]">
                    {t('auth.loginTitle')}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">{t('auth.loginSubtitle')}</p>
                </div>

                {shownError && (
                  <p
                    role="alert"
                    className="rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold leading-relaxed text-rose-700 dark:text-rose-300"
                  >
                    {shownError}
                  </p>
                )}

                <div>
                  <label htmlFor="loginName" className="mb-1.5 block text-xs font-bold text-[var(--text)]">
                    {t('auth.nameLabel')}
                  </label>
                  <input
                    id="loginName"
                    type="text"
                    autoComplete="username"
                    required
                    maxLength={MAX_DISPLAY_NAME_LEN}
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    onFocus={() => setEnergized(true)}
                    onBlur={() => setEnergized(false)}
                    placeholder={t('auth.namePlaceholder')}
                    className="sc-input"
                  />
                </div>

                <div>
                  <label htmlFor="loginPassword" className="mb-1.5 block text-xs font-bold text-[var(--text)]">
                    {t('auth.passwordLabel')}
                  </label>
                  <div className="relative">
                    <input
                      id="loginPassword"
                      type={showLoginPwd ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      maxLength={MAX_PASSWORD_LEN}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      onFocus={() => setEnergized(true)}
                      onBlur={() => setEnergized(false)}
                      placeholder={t('auth.passwordPlaceholder')}
                      className="sc-input pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPwd((v) => !v)}
                      aria-label={showLoginPwd ? t('auth.hidePassword') : t('auth.showPassword')}
                      className="absolute top-1/2 right-2.5 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-[var(--muted)] hover:text-[var(--text)]"
                    >
                      {showLoginPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="sc-btn sc-btn-primary w-full py-3.5 text-sm disabled:opacity-60"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t('auth.signingIn')}
                      </>
                    ) : (
                      <>
                        {t('auth.signInBtn')}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-3 py-0.5 text-xs text-[var(--muted)]">
                    <span className="h-px flex-1 bg-[var(--edge-hairline)]" />
                    <span>{t('auth.orExplore')}</span>
                    <span className="h-px flex-1 bg-[var(--edge-hairline)]" />
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onEnterWebsite()}
                    className="sc-btn sc-btn-ghost w-full py-3 text-sm disabled:opacity-60"
                  >
                    {t('auth.continueGuest')}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {/* One-click direct jump to any of the 6 tools */}
                <div className="border-t border-[var(--edge-hairline)] pt-4">
                  <p className="mb-2.5 text-xs font-bold text-[var(--muted)]">
                    {t('auth.quickLaunch')}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {FOCUS_ITEMS.map(({ id, labelKey, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onEnterWebsite(id)}
                        className="flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border border-[var(--edge-hairline)] bg-[var(--chip)] px-2 py-2.5 text-center transition-all hover:-translate-y-0.5 hover:border-[var(--primary)] hover:text-[var(--primary)]"
                      >
                        <Icon className="h-4 w-4 text-[var(--primary)]" />
                        <span className="text-[0.72rem] font-bold text-[var(--text)]">{t(labelKey)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-center text-xs text-[var(--muted)]">
                  {t('auth.newHere')}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="cursor-pointer font-bold text-[var(--primary)] hover:underline"
                  >
                    {t('auth.createOne')}
                  </button>
                </p>
              </form>
            ) : (
              <form key="register-pane" onSubmit={handleRegisterSubmit} noValidate className="sc-auth-flip space-y-3.5">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-[var(--text)]">
                    {t('auth.registerTitle')}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">{t('auth.registerSubtitle')}</p>
                </div>

                {shownError && (
                  <p
                    role="alert"
                    className="rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold leading-relaxed text-rose-700 dark:text-rose-300"
                  >
                    {shownError}
                  </p>
                )}

                <div>
                  <label htmlFor="regName" className="mb-1 block text-xs font-bold text-[var(--text)]">
                    {t('auth.nameLabel')}
                  </label>
                  <input
                    id="regName"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={MAX_DISPLAY_NAME_LEN}
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    onFocus={() => setEnergized(true)}
                    onBlur={() => setEnergized(false)}
                    placeholder={t('auth.namePlaceholder')}
                    className="sc-input py-2.5"
                  />
                </div>

                <div>
                  <label htmlFor="regPhone" className="mb-1 block text-xs font-bold text-[var(--text)]">
                    {t('auth.mobileLabel')}
                  </label>
                  <input
                    id="regPhone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    maxLength={MAX_PHONE_LEN}
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    onFocus={() => setEnergized(true)}
                    onBlur={() => setEnergized(false)}
                    placeholder={t('auth.mobilePlaceholder')}
                    className="sc-input py-2.5"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="regPassword" className="mb-1 block text-xs font-bold text-[var(--text)]">
                      {t('auth.passwordLabel')}
                    </label>
                    <div className="relative">
                      <input
                        id="regPassword"
                        type={showRegPwd ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={MIN_PASSWORD_LEN}
                        maxLength={MAX_PASSWORD_LEN}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        onFocus={() => setEnergized(true)}
                        onBlur={() => setEnergized(false)}
                        placeholder={t('auth.passwordPlaceholder')}
                        className="sc-input py-2.5 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPwd((v) => !v)}
                        aria-label={showRegPwd ? t('auth.hidePassword') : t('auth.showPassword')}
                        className="absolute top-1/2 right-2 grid h-7 w-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        {showRegPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="regConfirm" className="mb-1 block text-xs font-bold text-[var(--text)]">
                      {t('auth.confirmPasswordLabel')}
                    </label>
                    <div className="relative">
                      <input
                        id="regConfirm"
                        type={showRegConfirm ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={MIN_PASSWORD_LEN}
                        maxLength={MAX_PASSWORD_LEN}
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        onFocus={() => setEnergized(true)}
                        onBlur={() => setEnergized(false)}
                        placeholder={t('auth.confirmPasswordPlaceholder')}
                        className="sc-input py-2.5 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegConfirm((v) => !v)}
                        aria-label={showRegConfirm ? t('auth.hidePassword') : t('auth.showPassword')}
                        className="absolute top-1/2 right-2 grid h-7 w-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        {showRegConfirm ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {strength !== 'none' && (
                  <p
                    className={`text-[0.7rem] font-semibold ${
                      strength === 'strong'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : strength === 'fair'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {strength === 'strong'
                      ? t('auth.pwdStrong')
                      : strength === 'fair'
                        ? t('auth.pwdFair')
                        : t('auth.pwdWeak')}
                  </p>
                )}

                <div>
                  <p className="mb-1.5 text-xs font-bold text-[var(--text)]">{t('auth.careFocus')}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {FOCUS_ITEMS.map(({ id, labelKey, Icon }) => {
                      const active = careFocus === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setCareFocus(id)}
                          aria-pressed={active}
                          className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl border px-2 py-2 text-center transition-all ${
                            active
                              ? 'border-transparent bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-white shadow-[0_10px_22px_-12px_var(--glow)]'
                              : 'border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--text)] hover:border-[var(--primary)]'
                          }`}
                        >
                          <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-[var(--primary)]'}`} />
                          <span className="text-[0.7rem] font-bold">{t(labelKey)}</span>
                          {active && (
                            <CheckCircle2 className="absolute top-1.5 right-1.5 h-3 w-3 text-white/90" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-[var(--chip)] px-3.5 py-2.5 text-[0.72rem] leading-relaxed text-[var(--muted)]">
                  <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(e) => {
                      setAccepted(e.target.checked);
                      if (e.target.checked) setLocalError('');
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]"
                  />
                  <span>{t('auth.privacyNotice')}</span>
                </label>

                <div className="space-y-2 pt-0.5">
                  <button
                    type="submit"
                    disabled={busy}
                    className="sc-btn sc-btn-primary w-full py-3.5 text-sm disabled:opacity-60"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t('auth.creatingAccount')}
                      </>
                    ) : (
                      <>
                        {t('auth.createAccountBtn')}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onEnterWebsite(careFocus)}
                    className="sc-btn sc-btn-ghost w-full py-2.5 text-xs disabled:opacity-60"
                  >
                    {t('auth.skipAsGuest')}
                  </button>
                </div>

                <p className="text-center text-xs text-[var(--muted)]">
                  {t('auth.haveAccount')}{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="cursor-pointer font-bold text-[var(--primary)] hover:underline"
                  >
                    {t('auth.signInLink')}
                  </button>
                </p>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
