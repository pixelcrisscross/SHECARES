import type { ReactNode } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { TranslationKey } from '../../i18n/translations';

export interface SubTabItem<T extends string> {
  id: T;
  labelKey: TranslationKey;
  icon?: ReactNode;
}

interface SubTabBarProps<T extends string> {
  items: ReadonlyArray<SubTabItem<T>>;
  active: T;
  onChange: (id: T) => void;
  ariaLabel: string;
}

export function SubTabBar<T extends string>({
  items,
  active,
  onChange,
  ariaLabel,
}: SubTabBarProps<T>) {
  const { t } = useLanguage();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex gap-1 overflow-x-auto rounded-2xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-1"
    >
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              isActive
                ? 'bg-[var(--primary)] text-white shadow-sm'
                : 'text-[var(--muted)] hover:bg-[var(--glass-2)] hover:text-[var(--text)]'
            }`}
          >
            {item.icon}
            <span>{t(item.labelKey)}</span>
          </button>
        );
      })}
    </div>
  );
}
