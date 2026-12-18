import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { LANGUAGES } from '../i18n/translations';
import type { LanguageCode } from '../i18n/translations';

interface LanguageSwitcherProps {
  compact?: boolean;
  fullWidth?: boolean;
  onSelect?: (lang: LanguageCode) => void;
}

export function LanguageSwitcher({ compact = false, fullWidth = false, onSelect }: LanguageSwitcherProps) {
  const { language, languageMeta, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onOutside);
    };
  }, [open]);

  const choose = (code: LanguageCode) => {
    setLanguage(code);
    onSelect?.(code);
    setOpen(false);
  };

  return (
    <div ref={ref} className={`relative ${fullWidth ? 'w-full' : ''}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${t('common.language')}: ${languageMeta.name}`}
        className={`inline-flex cursor-pointer items-center justify-between gap-1.5 whitespace-nowrap rounded-full border border-[var(--edge-hairline)] bg-[var(--chip)] font-bold text-[var(--text)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)] ${
          fullWidth ? 'w-full px-4 py-2.5 text-sm' : compact ? 'h-10 px-3 text-xs' : 'h-10 px-3.5 text-xs'
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
          <span>{compact ? languageMeta.short : languageMeta.nativeName}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('common.language')}
          className={`sc-glass-strong sc-msg-in absolute z-[90] mt-2 rounded-2xl p-1.5 ${
            fullWidth ? 'right-0 left-0' : 'right-0 w-48'
          }`}
        >
          {LANGUAGES.map((item) => {
            const active = item.code === language;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => choose(item.code)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                  active
                    ? 'bg-[var(--primary)] font-bold text-white'
                    : 'font-semibold text-[var(--text)] hover:bg-[var(--chip)]'
                }`}
              >
                <span className="flex items-baseline gap-2 truncate">
                  <span className="text-[0.8rem]">{item.nativeName}</span>
                  {item.code !== 'en' && (
                    <span className={`text-[0.68rem] ${active ? 'text-white/85' : 'text-[var(--muted)]'}`}>
                      {item.name}
                    </span>
                  )}
                </span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
