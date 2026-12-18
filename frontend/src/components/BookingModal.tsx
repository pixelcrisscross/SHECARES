import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { CARE_BOOKING_OPTIONS, TIME_SLOTS, formatTodayLabel } from '../data/shecares';

interface BookingModalProps {
  open: boolean;
  initialFocus: string;
  initialNotes: string;
  onClose: () => void;
}

function generateRefCode(): string {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `SC-${num}`;
}

export function BookingModal({ open, initialFocus, initialNotes, onClose }: BookingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [focus, setFocus] = useState(CARE_BOOKING_OPTIONS[0].name);
  const [time, setTime] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [timeError, setTimeError] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [refCode, setRefCode] = useState('');

  useEffect(() => {
    if (open) {
      setFocus(initialFocus || CARE_BOOKING_OPTIONS[0].name);
      setNotes(initialNotes || '');
      setTime(null);
      setTimeError(false);
      setStep(1);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open, initialFocus, initialNotes]);

  if (!open) return null;

  const selectedFocusObj = CARE_BOOKING_OPTIONS.find((o) => o.name === focus);
  const today = formatTodayLabel();

  const handleContinueStep1 = () => {
    if (!time) {
      setTimeError(true);
      setShakeKey((k) => k + 1);
      return;
    }
    setTimeError(false);
    setStep(2);
  };

  const handleConfirm = () => {
    const code = generateRefCode();
    setRefCode(code);
    try {
      const existing = JSON.parse(localStorage.getItem('shecares-bookings-v1') || '[]');
      const next = [
        { code, focus, date: today, time, notes: notes.trim(), createdAt: new Date().toISOString() },
        ...(Array.isArray(existing) ? existing : []),
      ].slice(0, 10);
      localStorage.setItem('shecares-bookings-v1', JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    setStep(4);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookingModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] grid place-items-center bg-slate-950/60 p-4 sm:p-6"
    >
      <div className="sc-glass-strong relative max-h-[88vh] w-full max-w-[600px] overflow-y-auto rounded-[28px] p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booking dialog"
          className="sc-icon-btn absolute top-4 right-4 h-9 w-9"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Progress bars */}
        <div className="mb-6 flex items-center gap-2 pr-10" aria-hidden="true">
          {[1, 2, 3].map((idx) => (
            <span
              key={idx}
              className="h-1.5 flex-1 rounded-full transition-all duration-300"
              style={{
                background:
                  step >= idx
                    ? 'linear-gradient(90deg, var(--primary), var(--primary-2))'
                    : 'var(--chip)',
              }}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="sc-msg-in">
            <h2 id="bookingModalTitle" className="font-display mb-1 text-xl font-bold text-[var(--text)]">
              Choose care focus &amp; time
            </h2>
            <p className="mb-5 text-sm text-[var(--muted)]">
              Select the type of support you need, then choose a slot for {today}.
            </p>

            <p className="mb-2 text-xs font-bold text-[var(--muted)]">Care focus</p>
            <div className="mb-5 grid max-h-[190px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {CARE_BOOKING_OPTIONS.map((opt) => {
                const selected = focus === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setFocus(opt.name)}
                    className={`cursor-pointer rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                      selected
                        ? 'border-transparent bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-white shadow-[0_10px_24px_-12px_var(--glow)]'
                        : 'border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--text)] hover:border-[var(--primary)]'
                    }`}
                  >
                    <span className="block truncate text-xs font-bold">{opt.name}</span>
                    <span className={`block truncate text-[0.7rem] ${selected ? 'text-white/85' : 'text-[var(--muted)]'}`}>
                      {opt.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mb-2 text-xs font-bold text-[var(--muted)]">Time slot</p>
            <div
              key={shakeKey}
              className={`mb-2 grid grid-cols-4 gap-2 ${timeError ? 'sc-shake' : ''}`}
            >
              {TIME_SLOTS.map((slot) => {
                const selected = time === slot.value;
                return (
                  <button
                    key={slot.value}
                    type="button"
                    onClick={() => {
                      setTime(slot.value);
                      setTimeError(false);
                    }}
                    className={`cursor-pointer rounded-2xl border px-2 py-2.5 text-center transition-all ${
                      selected
                        ? 'border-transparent bg-gradient-to-br from-[var(--primary)] to-[var(--primary-deep)] text-white shadow-[0_10px_24px_-12px_var(--glow)]'
                        : 'border-[var(--edge-hairline)] bg-[var(--chip)] text-[var(--text)] hover:border-[var(--primary)]'
                    }`}
                  >
                    <span className="block text-xs font-bold tabular-nums">{slot.value}</span>
                    <span className={`block text-[0.68rem] ${selected ? 'text-white/85' : 'text-[var(--muted)]'}`}>
                      {slot.period}
                    </span>
                    {slot.live && (
                      <span
                        className={`mt-0.5 block text-[0.62rem] font-extrabold ${
                          selected ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        Instant
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {timeError && (
              <p role="alert" className="mb-3 text-xs font-semibold text-rose-600 dark:text-rose-400">
                Please select a time slot to continue.
              </p>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={handleContinueStep1}
                className="sc-btn sc-btn-primary flex-1"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="sc-msg-in">
            <h2 id="bookingModalTitle" className="font-display mb-1 text-xl font-bold text-[var(--text)]">
              Attach a quick note
            </h2>
            <p className="mb-5 text-sm text-[var(--muted)]">
              Share anything helpful for your coordinator, or edit your attached AI chat summary.
            </p>

            <label htmlFor="bookNotes" className="mb-1.5 block text-xs font-bold text-[var(--muted)]">
              Session notes
            </label>
            <textarea
              id="bookNotes"
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Persistent lower back pain for 3 days, mild fatigue…"
              className="sc-input resize-y"
            />

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="sc-btn sc-btn-ghost flex-1"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="sc-btn sc-btn-primary flex-1"
              >
                Review
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="sc-msg-in">
            <h2 id="bookingModalTitle" className="font-display mb-1 text-xl font-bold text-[var(--text)]">
              Confirm your booking
            </h2>
            <p className="mb-5 text-sm text-[var(--muted)]">
              Please review your consultation details below.
            </p>

            <dl className="space-y-2 rounded-2xl border border-[var(--edge-2)] bg-[var(--chip)] p-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--muted)]">Care focus</dt>
                <dd className="font-display text-right font-bold text-[var(--text)]">{focus}</dd>
              </div>
              {selectedFocusObj && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--muted)]">Type</dt>
                  <dd className="text-right font-medium text-[var(--text)]">
                    {selectedFocusObj.subtitle}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--muted)]">Date</dt>
                <dd className="text-right font-medium text-[var(--text)]">{today}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--muted)]">Time</dt>
                <dd className="text-right font-medium text-[var(--text)] tabular-nums">
                  {time} {time && Number(time.slice(0, 2)) < 12 ? 'AM' : 'PM'}
                </dd>
              </div>
              <div className="border-t border-[var(--edge-hairline)] pt-2">
                <dt className="mb-1 text-[var(--muted)]">Notes</dt>
                <dd className="whitespace-pre-line text-xs leading-relaxed text-[var(--text)]">
                  {notes.trim() || 'None provided'}
                </dd>
              </div>
              <p className="pt-1 text-xs font-semibold text-[var(--secondary)]">
                Private &amp; confidential · Saved locally on this device
              </p>
            </dl>

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="sc-btn sc-btn-ghost flex-1"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="sc-btn sc-btn-primary flex-1"
              >
                <Check className="h-4 w-4" />
                Confirm Booking
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="sc-msg-in flex flex-col items-center py-4 text-center">
            <div className="sc-check-circle mb-4">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h2 id="bookingModalTitle" className="font-display mb-1.5 text-xl font-bold text-[var(--text)]">
              You&apos;re booked
            </h2>
            <p className="mb-1 text-xs font-bold text-[var(--primary)] tabular-nums">
              Reference {refCode}
            </p>
            <p className="max-w-[340px] text-sm text-[var(--muted)]">
              {focus} is requested for {today} at {time}. Your confirmation has been saved locally
              on this device.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="sc-btn sc-btn-primary mt-6"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
