import { CalendarHeart, ShieldAlert, Siren, X } from 'lucide-react';
import { HELPLINES } from '../data/shecares';
import { useLanguage } from '../i18n/LanguageContext';

interface SosDrawerProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onBookUrgent: () => void;
  onOpenSafetyHub: () => void;
  onHoverChange: (hovered: boolean) => void;
}

export function SosDrawer({
  open,
  onOpen,
  onClose,
  onBookUrgent,
  onOpenSafetyHub,
  onHoverChange,
}: SosDrawerProps) {
  const { t } = useLanguage();
  return (
    <>
      <div className="fixed bottom-4 left-4 z-[60] flex items-center gap-2.5 rounded-full border border-[var(--edge-hairline)] bg-[var(--glass-2)] p-1.5 shadow-[var(--shadow-lg)] sm:bottom-5 sm:left-5 sm:pl-4">
        <span className="hidden whitespace-nowrap text-xs font-semibold text-[var(--muted)] sm:inline">
          {t('sos.needHelp')}
        </span>
        <button
          type="button"
          onClick={onOpen}
          onMouseEnter={() => onHoverChange(true)}
          onMouseLeave={() => onHoverChange(false)}
          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-br from-red-500 to-red-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-[0_10px_24px_-12px_rgba(239,68,68,0.85)] transition-transform hover:scale-[1.03] active:scale-[0.98]"
        >
          <Siren className="h-3.5 w-3.5" />
          {t('sos.title')}
        </button>
      </div>

      <aside
        aria-label="Emergency SOS helplines"
        aria-hidden={!open}
        className={`fixed bottom-0 left-0 z-[92] max-h-[84vh] w-full max-w-[420px] overflow-y-auto rounded-t-[26px] border-t border-r border-[var(--edge-hairline)] bg-[var(--glass-2)] p-6 shadow-[0_-30px_80px_-30px_rgba(0,0,0,0.4)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-tl-none sm:rounded-tr-[28px] ${
          open ? 'translate-y-0' : 'translate-y-[108%] pointer-events-none'
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[var(--primary)]">
            <Siren className="h-[19px] w-[19px]" />
            {t('sos.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emergency drawer"
            className="sc-icon-btn h-9 w-9"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-[var(--muted)]">{t('sos.desc')}</p>

        <div className="space-y-2.5">
          {HELPLINES.map((line) => (
            <a
              key={line.title}
              href={line.href}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--edge-2)] bg-[var(--chip)] px-4 py-3.5 transition-all hover:translate-x-1 hover:border-[var(--primary)]"
            >
              <div>
                <p className="font-display text-sm font-bold text-[var(--text)]">{line.title}</p>
                <p className="text-xs text-[var(--muted)]">{line.desc}</p>
              </div>
              <span className="font-display shrink-0 whitespace-nowrap text-sm font-extrabold text-[var(--primary)] tabular-nums">
                {line.number}
              </span>
            </a>
          ))}

          <a
            href="#contact"
            onClick={onClose}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--edge-2)] bg-[var(--chip)] px-4 py-3.5 transition-all hover:translate-x-1 hover:border-[var(--primary)]"
          >
            <div>
              <p className="font-display text-sm font-bold text-[var(--text)]">
                {t('sos.nearestClinic')}
              </p>
              <p className="text-xs text-[var(--muted)]">221 Wellness Avenue, Suite 40</p>
            </div>
            <span className="font-display shrink-0 whitespace-nowrap text-sm font-extrabold text-[var(--primary)]">
              {t('sos.details')}
            </span>
          </a>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSafetyHub();
            }}
            className="sc-btn sc-btn-ghost w-full"
          >
            <ShieldAlert className="h-[17px] w-[17px] text-[var(--primary)]" />
            {t('sos.openToolkit')}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onBookUrgent();
            }}
            className="sc-btn sc-btn-primary w-full"
          >
            <CalendarHeart className="h-[17px] w-[17px]" />
            {t('sos.requestCallback')}
          </button>
        </div>
      </aside>
    </>
  );
}
