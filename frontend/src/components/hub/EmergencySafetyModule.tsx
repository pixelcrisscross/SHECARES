import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FAKE_CALL_SCRIPTS } from '../../data/hubDetails';
import { HELPLINES } from '../../data/shecares';
import { useLanguage } from '../../i18n/LanguageContext';
import { SubTabBar } from './SubTabBar';
import {
  CabRideLogger,
  MedicalIceCard,
  RightsAndPrivacyPanel,
  SilentCodeTemplates,
  SirenAndBeaconControls,
} from './SafetyExtras';

type SafetySubTab = 'sos' | 'circle' | 'walk' | 'fake' | 'rights';

const SAFETY_TABS = [
  { id: 'sos', labelKey: 'sub.safety.sos' },
  { id: 'circle', labelKey: 'sub.safety.circle' },
  { id: 'walk', labelKey: 'sub.safety.walk' },
  { id: 'fake', labelKey: 'sub.safety.fake' },
  { id: 'rights', labelKey: 'sub.safety.rights' },
] as const;

interface TrustedContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

interface SafetyStorage {
  contacts: TrustedContact[];
  primaryId: string | null;
  codeWord: string;
  planChecked: Record<string, boolean>;
}

const STORAGE_KEY = 'shecares-safety-v1';

const SAFETY_PLAN_ITEMS = [
  { id: 'sp-ice', label: 'Add at least 1–2 trusted contacts to your phone lock screen (ICE)' },
  { id: 'sp-share', label: 'Share live trip ETA before late-night rides or solo walks' },
  { id: 'sp-code', label: 'Agree on a quiet code word with a friend to signal “call me now”' },
  { id: 'sp-charge', label: 'Keep phone above 25% or carry a compact power bank' },
  { id: 'sp-plate', label: 'Check vehicle plate and child-lock before getting into a cab' },
  { id: 'sp-spots', label: 'Know well-lit 24-hour pharmacies, hospitals, or stations on your route' },
];

const TIMER_PRESETS = [5, 10, 15, 30, 45];
const CALLER_PRESETS = ['Mom', 'Sister', 'Priya'];

function sanitizePhone(raw: string): string {
  return raw.replace(/[^\d+]/g, '');
}

function formatCountdown(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function loadInitial(): SafetyStorage {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SafetyStorage>;
      const contacts = Array.isArray(parsed.contacts) ? parsed.contacts.slice(0, 5) : [];
      const primaryId =
        typeof parsed.primaryId === 'string' && contacts.some((c) => c.id === parsed.primaryId)
          ? parsed.primaryId
          : contacts[0]?.id ?? null;
      return {
        contacts,
        primaryId,
        codeWord: typeof parsed.codeWord === 'string' ? parsed.codeWord : '',
        planChecked: parsed.planChecked && typeof parsed.planChecked === 'object' ? parsed.planChecked : {},
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    contacts: [],
    primaryId: null,
    codeWord: '',
    planChecked: {},
  };
}

function playTone(ctx: AudioContext, freq: number, duration: number, startOffset = 0, gainVal = 0.08) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(gainVal, ctx.currentTime + startOffset + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function EmergencySafetyModule({ onQuickExit }: { onQuickExit?: () => void }) {
  const { language, languageMeta, t } = useLanguage();
  const [subTab, setSubTab] = useState<SafetySubTab>('sos');
  const [data, setData] = useState<SafetyStorage>(loadInitial);

  // Location & SOS state
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [copied, setCopied] = useState(false);

  // Add contact form
  const [cName, setCName] = useState('');
  const [cRelation, setCRelation] = useState('');
  const [cPhone, setCPhone] = useState('');

  // Safe-walk timer
  const [timerMinutes, setTimerMinutes] = useState(15);
  const [destination, setDestination] = useState('');
  const [walkRemainingSec, setWalkRemainingSec] = useState<number | null>(null);
  const [walkExpired, setWalkExpired] = useState(false);
  const [muted, setMuted] = useState(false);

  // Fake incoming call
  const [callerName, setCallerName] = useState('Mom');
  const [callState, setCallState] = useState<'idle' | 'scheduled' | 'ringing' | 'active'>('idle');
  const [callScheduleSec, setCallScheduleSec] = useState(0);
  const [callElapsedSec, setCallElapsedSec] = useState(0);

  // Code word visibility
  const [showCode, setShowCode] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const ringIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }, [data]);

  const ensureAudio = useCallback((): AudioContext | null => {
    if (muted) return null;
    try {
      const WinAudio =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!WinAudio) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new WinAudio();
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, [muted]);

  const stopRinging = useCallback(() => {
    if (ringIntervalRef.current !== null) {
      window.clearInterval(ringIntervalRef.current);
      ringIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopRinging();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, [stopRinging]);

  // Safe-walk countdown interval
  useEffect(() => {
    if (walkRemainingSec === null) return;
    if (walkRemainingSec <= 0) {
      setWalkRemainingSec(null);
      setWalkExpired(true);
      const ctx = ensureAudio();
      if (ctx) {
        playTone(ctx, 880, 0.28, 0, 0.12);
        playTone(ctx, 660, 0.28, 0.34, 0.12);
        playTone(ctx, 880, 0.35, 0.68, 0.12);
      }
      return;
    }
    const id = window.setInterval(() => {
      setWalkRemainingSec((prev) => (prev === null ? null : Math.max(0, prev - 1)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [walkRemainingSec, ensureAudio]);

  // Scheduled fake call countdown
  useEffect(() => {
    if (callState !== 'scheduled') return;
    if (callScheduleSec <= 0) {
      setCallState('ringing');
      return;
    }
    const id = window.setInterval(() => {
      setCallScheduleSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [callState, callScheduleSec]);

  // Ringing tone loop
  useEffect(() => {
    if (callState !== 'ringing') {
      stopRinging();
      return;
    }
    const ringOnce = () => {
      const ctx = ensureAudio();
      if (!ctx) return;
      playTone(ctx, 440, 0.45, 0, 0.08);
      playTone(ctx, 480, 0.45, 0, 0.08);
      playTone(ctx, 440, 0.45, 0.6, 0.08);
      playTone(ctx, 480, 0.45, 0.6, 0.08);
    };
    ringOnce();
    ringIntervalRef.current = window.setInterval(ringOnce, 2600);
    return stopRinging;
  }, [callState, ensureAudio, stopRinging]);

  // Active call duration timer
  useEffect(() => {
    if (callState !== 'active') return;
    const id = window.setInterval(() => {
      setCallElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [callState]);

  const fetchLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocError('Geolocation is not supported in this browser.');
      return;
    }
    setLocLoading(true);
    setLocError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setLocLoading(false);
      },
      (err) => {
        setLocLoading(false);
        setLocError(
          err.code === 1
            ? 'Location permission was declined. You can still copy and send the SOS alert.'
            : 'Could not detect GPS location right now. You can still copy and send the SOS alert.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const mapsLink = coords ? `https://maps.google.com/?q=${coords.lat},${coords.lng}` : '';
  const localSosLine = language !== 'en' ? `[${languageMeta.name}] ${t('sos.alertTemplate')}` : '';
  const sosMessage = [
    localSosLine,
    'URGENT SOS: Please check on me or call right away.',
    destination.trim() ? `Destination/route: ${destination.trim()}.` : '',
    mapsLink ? `My current location: ${mapsLink}` : 'Location unavailable — please try calling me.',
    data.codeWord.trim() ? `Safe word: ${data.codeWord.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const primaryContact =
    data.contacts.find((c) => c.id === data.primaryId) ?? data.contacts[0] ?? null;

  const copySosMessage = async () => {
    try {
      await navigator.clipboard.writeText(sosMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setLocError('Copy failed — please select and copy the alert text manually.');
    }
  };

  const addContact = () => {
    const name = cName.trim();
    const phone = cPhone.trim();
    if (!name || !phone || data.contacts.length >= 5) return;
    const entry: TrustedContact = {
      id: `tc-${Date.now()}`,
      name: name.slice(0, 50),
      relation: cRelation.trim().slice(0, 30) || 'Trusted contact',
      phone: phone.slice(0, 24),
    };
    setData((prev) => ({
      ...prev,
      contacts: [...prev.contacts, entry],
      primaryId: prev.primaryId ?? entry.id,
    }));
    setCName('');
    setCRelation('');
    setCPhone('');
  };

  const removeContact = (id: string) => {
    setData((prev) => {
      const next = prev.contacts.filter((c) => c.id !== id);
      return {
        ...prev,
        contacts: next,
        primaryId: prev.primaryId === id ? next[0]?.id ?? null : prev.primaryId,
      };
    });
  };

  const triggerFakeCall = (delaySec: number) => {
    ensureAudio(); // Unlock audio on user gesture
    setCallElapsedSec(0);
    if (delaySec <= 0) {
      setCallState('ringing');
    } else {
      setCallScheduleSec(delaySec);
      setCallState('scheduled');
    }
  };

  const planCompleted = SAFETY_PLAN_ITEMS.filter((i) => Boolean(data.planChecked[i.id])).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display flex items-center gap-2 text-xl font-extrabold text-[var(--text)] sm:text-2xl">
            <ShieldAlert className="h-6 w-6 text-rose-600 dark:text-rose-400" />
            {t('pillar.safety.title')}
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t('pillar.safety.desc')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-pressed={muted}
            className="sc-btn sc-btn-ghost sc-btn-sm"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            {muted ? 'Alerts muted' : 'Alert audio on'}
          </button>
          {onQuickExit && (
            <button type="button" onClick={onQuickExit} className="sc-btn sc-btn-ghost sc-btn-sm">
              <LogOut className="h-4 w-4" />
              Quick Exit
            </button>
          )}
        </div>
      </div>

      <SubTabBar
        items={SAFETY_TABS}
        active={subTab}
        onChange={setSubTab}
        ariaLabel="Emergency safety sections"
      />

      {/* Expired safe-walk alert */}
      {walkExpired && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-red-500/50 bg-red-500/15 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-red-600 dark:text-red-400" />
            <div>
              <p className="font-display text-base font-extrabold text-red-700 dark:text-red-300">
                Safe-walk timer finished — are you safe?
              </p>
              <p className="mt-0.5 text-xs text-[var(--text)]">
                Tap &ldquo;I&apos;m Safe&rdquo; to dismiss, or send your SOS alert below immediately.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {primaryContact && (
              <a
                href={`sms:${sanitizePhone(primaryContact.phone)}?body=${encodeURIComponent(sosMessage)}`}
                className="sc-btn sc-btn-primary sc-btn-sm"
              >
                <MessageSquare className="h-4 w-4" />
                Text {primaryContact.name}
              </a>
            )}
            <button
              type="button"
              onClick={() => setWalkExpired(false)}
              className="sc-btn sc-btn-ghost sc-btn-sm"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              I&apos;m Safe
            </button>
          </div>
        </div>
      )}

      {subTab === 'sos' && (
        <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.9fr]">
        {/* SOS Alert & Live GPS */}
        <div className="rounded-3xl border border-rose-500/30 bg-rose-500/[0.06] p-5">
          <h4 className="font-display mb-1.5 flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <MapPin className="h-[18px] w-[18px] text-rose-600 dark:text-rose-400" />
            One-Tap SOS Alert &amp; Location
          </h4>
          <p className="mb-4 text-xs text-[var(--muted)]">
            Fetch your GPS coordinates to generate a shareable Google Maps link. Nothing is sent automatically until you tap SMS or copy.
          </p>

          <div className="mb-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={fetchLocation}
              disabled={locLoading}
              className="sc-btn sc-btn-primary sc-btn-sm disabled:opacity-60"
            >
              <MapPin className="h-4 w-4" />
              {locLoading ? 'Fetching GPS…' : coords ? 'Refresh GPS' : 'Fetch GPS Location'}
            </button>
            <button
              type="button"
              onClick={() => void copySosMessage()}
              className="sc-btn sc-btn-ghost sc-btn-sm"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy Alert Message'}
            </button>
            <a
              href={
                primaryContact
                  ? `sms:${sanitizePhone(primaryContact.phone)}?body=${encodeURIComponent(sosMessage)}`
                  : `sms:?body=${encodeURIComponent(sosMessage)}`
              }
              className="sc-btn sc-btn-ghost sc-btn-sm"
            >
              <MessageSquare className="h-4 w-4 text-[var(--primary)]" />
              {primaryContact ? `SMS ${primaryContact.name}` : 'Open SMS'}
            </a>
          </div>

          {locError && (
            <p className="mb-2 text-xs font-semibold text-rose-600 dark:text-rose-400">{locError}</p>
          )}
          {coords && (
            <p className="mb-2 text-xs font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
              GPS locked: {coords.lat}, {coords.lng}
            </p>
          )}

          <div className="whitespace-pre-wrap rounded-2xl border border-[var(--edge-hairline)] bg-[var(--glass-2)] p-3.5 text-xs leading-relaxed text-[var(--text)] select-all">
            {sosMessage}
          </div>
          {language !== 'en' && (
            <p className="mt-2 text-[0.7rem] font-semibold text-[var(--secondary)]">
              Bilingual alert active: {languageMeta.nativeName} + English.
            </p>
          )}
        </div>

        <SirenAndBeaconControls onQuickExit={onQuickExit} />
      </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {HELPLINES.slice(0, 3).map((line) => (
              <a
                key={line.title}
                href={line.href}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--edge-2)] bg-[var(--chip)] px-4 py-3 text-xs hover:border-[var(--primary)]"
              >
                <span className="font-display font-bold text-[var(--text)]">{line.title}</span>
                <span className="font-display font-extrabold text-rose-600 tabular-nums dark:text-rose-400">
                  {line.number}
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      {subTab === 'circle' && (
        <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Trusted Safety Circle */}
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="font-display text-base font-bold text-[var(--text)]">
              Trusted Safety Circle
            </h4>
            <span className="text-xs font-bold text-[var(--muted)] tabular-nums">
              {data.contacts.length} / 5
            </span>
          </div>

          {data.contacts.length === 0 ? (
            <p className="mb-4 rounded-2xl bg-[var(--glass-2)] p-3.5 text-xs text-[var(--muted)]">
              Add up to 5 trusted friends or family members for one-tap call and SOS text access. Saved locally in your browser.
            </p>
          ) : (
            <ul className="mb-4 space-y-2">
              {data.contacts.map((c) => {
                const isPrimary = c.id === primaryContact?.id;
                const clean = sanitizePhone(c.phone);
                return (
                  <li
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--glass-2)] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-display flex items-center gap-1.5 font-bold text-[var(--text)]">
                        <span className="truncate">{c.name}</span>
                        {isPrimary && (
                          <span className="text-[0.65rem] font-extrabold text-[var(--primary)]">
                            · Primary
                          </span>
                        )}
                      </p>
                      <p className="text-[var(--muted)] tabular-nums">
                        {c.relation} · {c.phone}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {!isPrimary && (
                        <button
                          type="button"
                          onClick={() => setData((p) => ({ ...p, primaryId: c.id }))}
                          title="Set as primary contact"
                          aria-label={`Set ${c.name} as primary`}
                          className="sc-icon-btn h-8 w-8"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <a
                        href={`tel:${clean}`}
                        aria-label={`Call ${c.name}`}
                        className="sc-icon-btn h-8 w-8 text-emerald-600 dark:text-emerald-400"
                      >
                        <Phone className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={`sms:${clean}?body=${encodeURIComponent(sosMessage)}`}
                        aria-label={`Text ${c.name}`}
                        className="sc-icon-btn h-8 w-8 text-[var(--primary)]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => removeContact(c.id)}
                        aria-label={`Remove ${c.name}`}
                        className="sc-icon-btn h-8 w-8 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {data.contacts.length < 5 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addContact();
              }}
              className="grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              <input
                type="text"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Name"
                required
                className="sc-input bg-[var(--glass-2)] py-2 text-xs"
              />
              <input
                type="text"
                value={cRelation}
                onChange={(e) => setCRelation(e.target.value)}
                placeholder="Relation (e.g. Sister)"
                className="sc-input bg-[var(--glass-2)] py-2 text-xs"
              />
              <div className="flex gap-1.5">
                <input
                  type="tel"
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  placeholder="Phone number"
                  required
                  className="sc-input min-w-0 flex-1 bg-[var(--glass-2)] py-2 text-xs"
                />
                <button
                  type="submit"
                  aria-label="Add trusted contact"
                  className="sc-icon-btn h-9 w-9 shrink-0 bg-[var(--primary)] text-white"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}
        </div>
        <MedicalIceCard />
        </div>
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="font-display text-base font-bold text-[var(--text)]">
              Personal Safety Plan &amp; Code Word
            </h4>
            <span className="text-xs font-bold text-[var(--secondary)] tabular-nums">
              {planCompleted}/{SAFETY_PLAN_ITEMS.length}
            </span>
          </div>
          <div className="mb-3">
            <label htmlFor="safeCodeWordCircle" className="mb-1 flex items-center gap-1.5 text-xs font-bold text-[var(--muted)]">
              <Lock className="h-3.5 w-3.5" />
              Private safe code word (local only)
            </label>
            <div className="flex gap-1.5">
              <input
                id="safeCodeWordCircle"
                type={showCode ? 'text' : 'password'}
                value={data.codeWord}
                onChange={(e) => setData((p) => ({ ...p, codeWord: e.target.value.slice(0, 40) }))}
                placeholder="e.g. Blue umbrella"
                className="sc-input flex-1 bg-[var(--glass-2)] py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowCode((s) => !s)}
                aria-label={showCode ? 'Hide safe code word' : 'Show safe code word'}
                className="sc-icon-btn h-9 w-9 bg-[var(--glass-2)]"
              >
                {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <ul className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
            {SAFETY_PLAN_ITEMS.map((item) => {
              const done = Boolean(data.planChecked[item.id]);
              return (
                <li key={item.id}>
                  <label className="flex cursor-pointer items-start gap-2 rounded-xl bg-[var(--glass-2)] px-3 py-2 text-xs">
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() =>
                        setData((p) => ({
                          ...p,
                          planChecked: { ...p.planChecked, [item.id]: !p.planChecked[item.id] },
                        }))
                      }
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[var(--secondary)]"
                    />
                    <span className={done ? 'text-[var(--muted)] line-through' : 'text-[var(--text)]'}>
                      {item.label}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
        </div>
      )}

      {subTab === 'walk' && (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Safe-Walk Timer */}
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <h4 className="font-display mb-1.5 flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <Clock className="h-[18px] w-[18px] text-[var(--secondary)]" />
            Safe-Walk Check-In Timer
          </h4>
          <p className="mb-4 text-xs text-[var(--muted)]">
            Start a countdown before heading out alone. Tap &ldquo;I&apos;m Safe&rdquo; once you arrive.
          </p>

          {walkRemainingSec !== null ? (
            <div className="rounded-2xl border border-[var(--edge-2)] bg-[var(--glass-2)] p-5 text-center">
              <p className="text-xs font-bold text-[var(--secondary)]">
                Check-in active{destination.trim() ? ` · ${destination.trim()}` : ''}
              </p>
              <p className="font-display my-2 text-4xl font-extrabold text-[var(--text)] tabular-nums">
                {formatCountdown(walkRemainingSec)}
              </p>
              <button
                type="button"
                onClick={() => {
                  setWalkRemainingSec(null);
                  setWalkExpired(false);
                }}
                className="sc-btn sc-btn-primary sc-btn-sm mt-2"
              >
                <ShieldCheck className="h-4 w-4" />
                I&apos;m Safe — Cancel Timer
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {TIMER_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setTimerMinutes(mins)}
                    className={`cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                      timerMinutes === mins
                        ? 'border-transparent bg-[var(--secondary)] text-white'
                        : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--text)] hover:border-[var(--secondary)]'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Optional destination or cab note (e.g. Metro to home)"
                className="sc-input bg-[var(--glass-2)] py-2.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  ensureAudio();
                  setWalkExpired(false);
                  setWalkRemainingSec(timerMinutes * 60);
                }}
                className="sc-btn sc-btn-primary sc-btn-sm w-full"
              >
                Start {timerMinutes}-Minute Safe-Walk
              </button>
            </div>
          )}
        </div>
        <CabRideLogger primaryPhone={primaryContact?.phone} primaryName={primaryContact?.name} />
      </div>
      )}

      {subTab === 'fake' && (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Discreet Fake Incoming Call */}
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <h4 className="font-display mb-1.5 flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <PhoneIncoming className="h-[18px] w-[18px] text-[var(--primary)]" />
            Discreet Fake Incoming Call
          </h4>
          <p className="mb-4 text-xs text-[var(--muted)]">
            Trigger a realistic incoming call screen with a subtle ringtone to step away from uncomfortable situations.
          </p>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {CALLER_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setCallerName(preset)}
                className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                  callerName === preset
                    ? 'border-transparent bg-[var(--primary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--text)] hover:border-[var(--primary)]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={callerName}
            onChange={(e) => setCallerName(e.target.value)}
            placeholder="Caller name"
            aria-label="Fake caller name"
            className="sc-input mb-3 bg-[var(--glass-2)] py-2.5 text-xs"
          />

          {callState === 'scheduled' ? (
            <div className="flex items-center justify-between rounded-2xl bg-[var(--glass-2)] px-4 py-3 text-xs">
              <span className="font-bold text-[var(--primary)] tabular-nums">
                Call from {callerName || 'Mom'} in {callScheduleSec}s…
              </span>
              <button
                type="button"
                onClick={() => setCallState('idle')}
                className="cursor-pointer font-bold text-[var(--muted)] hover:text-rose-500"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => triggerFakeCall(0)}
                className="sc-btn sc-btn-primary sc-btn-sm flex-1"
              >
                Ring Now
              </button>
              <button
                type="button"
                onClick={() => triggerFakeCall(5)}
                className="sc-btn sc-btn-ghost sc-btn-sm flex-1"
              >
                In 5s
              </button>
              <button
                type="button"
                onClick={() => triggerFakeCall(15)}
                className="sc-btn sc-btn-ghost sc-btn-sm flex-1"
              >
                In 15s
              </button>
            </div>
          )}
        </div>
        <SilentCodeTemplates codeWord={data.codeWord} primaryPhone={primaryContact?.phone} />
      </div>
      )}

      {subTab === 'rights' && (
        <div className="space-y-5">
        <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
          <h4 className="font-display mb-3 text-base font-bold text-[var(--text)]">
            24/7 Women&apos;s Safety Helplines
          </h4>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {HELPLINES.map((line) => (
              <a
                key={line.title}
                href={line.href}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--edge-2)] bg-[var(--glass-2)] px-3.5 py-3 transition-transform hover:-translate-y-0.5 hover:border-[var(--primary)]"
              >
                <div className="min-w-0">
                  <p className="font-display truncate text-xs font-bold text-[var(--text)]">
                    {line.title}
                  </p>
                  <p className="truncate text-[0.7rem] text-[var(--muted)]">{line.desc}</p>
                </div>
                <span className="font-display shrink-0 whitespace-nowrap text-xs font-extrabold text-[var(--primary)] tabular-nums">
                  {line.number}
                </span>
              </a>
            ))}
          </div>
        </div>
        <RightsAndPrivacyPanel />
        </div>
      )}

      {/* Full-screen realistic fake incoming call overlay */}
      {(callState === 'ringing' || callState === 'active') && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={callState === 'ringing' ? 'Incoming call' : 'Active call'}
          className="fixed inset-0 z-[130] flex flex-col items-center justify-between px-6 py-16 text-white"
          style={{
            background: 'linear-gradient(165deg, #0f172a 0%, #1e293b 52%, #0b1120 100%)',
          }}
        >
          <div className="mt-8 text-center">
            <p className="text-sm font-medium tracking-wide text-slate-300">
              {callState === 'ringing' ? 'Incoming mobile call…' : 'Mobile'}
            </p>
            <h2 className="font-display mt-3 text-4xl font-extrabold tracking-tight text-white">
              {callerName.trim() || 'Mom'}
            </h2>
            {callState === 'active' && (
              <p className="font-display mt-2 text-lg font-semibold text-emerald-400 tabular-nums">
                {formatCountdown(callElapsedSec)}
              </p>
            )}
          </div>

          {callState === 'active' ? (
            <div className="w-full max-w-md space-y-2 rounded-3xl border border-white/15 bg-white/5 p-4 text-left text-xs">
              <p className="text-[0.68rem] font-bold uppercase tracking-wider text-slate-400">
                Quiet script cues (read aloud if helpful)
              </p>
              {FAKE_CALL_SCRIPTS.map((s) => (
                <div key={s.cue} className="rounded-xl bg-white/5 px-3 py-2">
                  <span className="font-bold text-emerald-300">{s.cue}: </span>
                  <span className="text-slate-100">{s.line}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid h-28 w-28 place-items-center rounded-full bg-slate-700/70 text-3xl font-extrabold text-white ring-4 ring-white/15">
              {(callerName.trim() || 'M').slice(0, 1).toUpperCase()}
            </div>
          )}

          <div className="mb-6 flex w-full max-w-[320px] items-center justify-around gap-8">
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  stopRinging();
                  setCallState('idle');
                  setCallElapsedSec(0);
                }}
                aria-label={callState === 'ringing' ? 'Decline call' : 'End call'}
                className="grid h-16 w-16 cursor-pointer place-items-center rounded-full bg-red-600 text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
              >
                <PhoneOff className="h-7 w-7" />
              </button>
              <span className="text-xs font-semibold text-slate-300">
                {callState === 'ringing' ? 'Decline' : 'End'}
              </span>
            </div>

            {callState === 'ringing' && (
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stopRinging();
                    setCallElapsedSec(0);
                    setCallState('active');
                  }}
                  aria-label="Accept call"
                  className="grid h-16 w-16 cursor-pointer place-items-center rounded-full bg-emerald-500 text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
                >
                  <PhoneCall className="h-7 w-7" />
                </button>
                <span className="text-xs font-semibold text-slate-300">Accept</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
