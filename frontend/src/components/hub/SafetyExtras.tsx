import { useEffect, useRef, useState } from 'react';
import {
  Car,
  Check,
  Copy,
  HeartPulse,
  LogOut,
  MessageSquare,
  Plus,
  Scale,
  Siren,
  Sun,
  Trash2,
} from 'lucide-react';
import { LEGAL_RIGHTS_INFO, SELF_DEFENSE_PRIVACY } from '../../data/hubDetails';

const EXTRA_KEY = 'shecares-safety-extra-v1';

interface IceCardData {
  bloodGroup: string;
  allergies: string;
  medications: string;
  conditions: string;
  organDonor: boolean;
}

interface CabRide {
  id: string;
  time: string;
  service: string;
  plate: string;
  driver: string;
  route: string;
}

interface SafetyExtraStorage {
  ice: IceCardData;
  rides: CabRide[];
  privacyChecked: Record<string, boolean>;
}

const DEFAULT_EXTRA: SafetyExtraStorage = {
  ice: { bloodGroup: '', allergies: '', medications: '', conditions: '', organDonor: false },
  rides: [],
  privacyChecked: {},
};

function loadExtra(): SafetyExtraStorage {
  try {
    const raw = localStorage.getItem(EXTRA_KEY);
    if (!raw) return DEFAULT_EXTRA;
    const p = JSON.parse(raw) as Partial<SafetyExtraStorage>;
    return {
      ice: {
        bloodGroup: typeof p.ice?.bloodGroup === 'string' ? p.ice.bloodGroup : '',
        allergies: typeof p.ice?.allergies === 'string' ? p.ice.allergies : '',
        medications: typeof p.ice?.medications === 'string' ? p.ice.medications : '',
        conditions: typeof p.ice?.conditions === 'string' ? p.ice.conditions : '',
        organDonor: Boolean(p.ice?.organDonor),
      },
      rides: Array.isArray(p.rides) ? p.rides.slice(0, 10) : [],
      privacyChecked: p.privacyChecked && typeof p.privacyChecked === 'object' ? p.privacyChecked : {},
    };
  } catch {
    return DEFAULT_EXTRA;
  }
}

function useSafetyExtra() {
  const [extra, setExtra] = useState<SafetyExtraStorage>(loadExtra);
  useEffect(() => {
    try {
      localStorage.setItem(EXTRA_KEY, JSON.stringify(extra));
    } catch {
      // Ignore storage errors
    }
  }, [extra]);
  return [extra, setExtra] as const;
}

function sanitizePhone(raw: string): string {
  return raw.replace(/[^\d+]/g, '');
}

export function SirenAndBeaconControls({ onQuickExit }: { onQuickExit?: () => void }) {
  const [sirenOn, setSirenOn] = useState(false);
  const [beaconOn, setBeaconOn] = useState(false);
  const [beaconFlash, setBeaconFlash] = useState(true);
  const ctxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<number | null>(null);

  const stopSiren = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (ctxRef.current) {
      void ctxRef.current.close();
      ctxRef.current = null;
    }
    setSirenOn(false);
  };

  useEffect(() => stopSiren, []);

  useEffect(() => {
    if (!beaconOn) return;
    const id = window.setInterval(() => setBeaconFlash((f) => !f), 320);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBeaconOn(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('keydown', onKey);
    };
  }, [beaconOn]);

  const toggleSiren = () => {
    if (sirenOn) {
      stopSiren();
      return;
    }
    try {
      const WinAudio =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!WinAudio) return;
      const ctx = new WinAudio();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 880;
      gain.gain.value = 0.26;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      ctxRef.current = ctx;

      let high = false;
      intervalRef.current = window.setInterval(() => {
        high = !high;
        if (ctxRef.current) {
          osc.frequency.setTargetAtTime(high ? 1320 : 840, ctxRef.current.currentTime, 0.04);
        }
      }, 380);
      setSirenOn(true);
    } catch {
      stopSiren();
    }
  };

  return (
    <>
      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <h4 className="font-display mb-1 text-base font-bold text-[var(--text)]">
          Instant Attention Tools
        </h4>
        <p className="mb-3 text-xs text-[var(--muted)]">
          Sound a loud alternating siren, flash a high-visibility screen beacon, or leave this page quickly.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleSiren}
            aria-pressed={sirenOn}
            className={`sc-btn sc-btn-sm ${
              sirenOn ? 'bg-red-600 text-white' : 'sc-btn-primary'
            }`}
          >
            <Siren className="h-4 w-4" />
            {sirenOn ? 'Stop Loud Siren' : 'Sound Loud Siren'}
          </button>
          <button
            type="button"
            onClick={() => setBeaconOn(true)}
            className="sc-btn sc-btn-ghost sc-btn-sm"
          >
            <Sun className="h-4 w-4 text-amber-500" />
            Flash Screen Beacon
          </button>
          {onQuickExit && (
            <button
              type="button"
              onClick={onQuickExit}
              className="sc-btn sc-btn-ghost sc-btn-sm"
            >
              <LogOut className="h-4 w-4" />
              Quick Exit
            </button>
          )}
        </div>
      </div>

      {beaconOn && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Emergency flashing beacon"
          className={`fixed inset-0 z-[140] flex flex-col items-center justify-center p-6 transition-colors duration-100 ${
            beaconFlash ? 'bg-red-600 text-white' : 'bg-white text-red-700'
          }`}
        >
          <p className="font-display text-center text-5xl font-black tracking-wider sm:text-6xl">
            SOS · HELP
          </p>
          <button
            type="button"
            onClick={() => setBeaconOn(false)}
            className="mt-10 cursor-pointer rounded-full bg-slate-950 px-8 py-4 text-base font-extrabold text-white shadow-2xl"
          >
            Stop Beacon (Esc)
          </button>
        </div>
      )}
    </>
  );
}

export function MedicalIceCard() {
  const [extra, setExtra] = useSafetyExtra();
  const [copied, setCopied] = useState(false);

  const updateIce = (patch: Partial<IceCardData>) => {
    setExtra((p) => ({ ...p, ice: { ...p.ice, ...patch } }));
  };

  const copyIce = async () => {
    const text = [
      'IN CASE OF EMERGENCY (ICE) MEDICAL CARD',
      `Blood Group: ${extra.ice.bloodGroup || 'Not specified'}`,
      `Allergies: ${extra.ice.allergies.trim() || 'None listed'}`,
      `Current Medications: ${extra.ice.medications.trim() || 'None listed'}`,
      `Conditions / Notes: ${extra.ice.conditions.trim() || 'None listed'}`,
      `Organ Donor: ${extra.ice.organDonor ? 'Yes' : 'Not specified'}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)]">
          <HeartPulse className="h-4 w-4 text-rose-500" />
          Medical ICE Card (Local Only)
        </h4>
        <button type="button" onClick={() => void copyIce()} className="sc-btn sc-btn-ghost sc-btn-sm">
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy ICE'}
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <select
          value={extra.ice.bloodGroup}
          onChange={(e) => updateIce({ bloodGroup: e.target.value })}
          aria-label="Blood group"
          className="sc-input bg-[var(--glass-2)] py-2 text-xs"
        >
          <option value="">Blood group…</option>
          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
            <option key={bg} value={bg}>{bg}</option>
          ))}
        </select>
        <input
          type="text"
          value={extra.ice.allergies}
          onChange={(e) => updateIce({ allergies: e.target.value.slice(0, 140) })}
          placeholder="Allergies (e.g. Penicillin, peanuts)"
          className="sc-input bg-[var(--glass-2)] py-2 text-xs"
        />
        <input
          type="text"
          value={extra.ice.medications}
          onChange={(e) => updateIce({ medications: e.target.value.slice(0, 160) })}
          placeholder="Current medications"
          className="sc-input bg-[var(--glass-2)] py-2 text-xs"
        />
        <input
          type="text"
          value={extra.ice.conditions}
          onChange={(e) => updateIce({ conditions: e.target.value.slice(0, 160) })}
          placeholder="Conditions (e.g. Pregnant, asthma)"
          className="sc-input bg-[var(--glass-2)] py-2 text-xs"
        />
      </div>
      <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--muted)]">
        <input
          type="checkbox"
          checked={extra.ice.organDonor}
          onChange={(e) => updateIce({ organDonor: e.target.checked })}
          className="h-3.5 w-3.5 accent-[var(--primary)]"
        />
        Registered organ donor
      </label>
    </div>
  );
}

export function CabRideLogger({
  primaryPhone,
  primaryName,
}: {
  primaryPhone?: string;
  primaryName?: string;
}) {
  const [extra, setExtra] = useSafetyExtra();
  const [service, setService] = useState('Uber');
  const [plate, setPlate] = useState('');
  const [driver, setDriver] = useState('');
  const [route, setRoute] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const addRide = () => {
    const cleanPlate = plate.trim().toUpperCase();
    if (!cleanPlate) return;
    const entry: CabRide = {
      id: `rb-${Date.now()}`,
      time: new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
      service,
      plate: cleanPlate.slice(0, 20),
      driver: driver.trim().slice(0, 40) || 'Not noted',
      route: route.trim().slice(0, 90) || 'On my way',
    };
    setExtra((p) => ({ ...p, rides: [entry, ...p.rides].slice(0, 10) }));
    setPlate('');
    setDriver('');
    setRoute('');
  };

  const formatRide = (r: CabRide) =>
    `Ride check-in (${r.time}): ${r.service} · Plate ${r.plate} · Driver: ${r.driver} · Route: ${r.route}. I will text once I reach safely.`;

  const copyRide = async (r: CabRide) => {
    try {
      await navigator.clipboard.writeText(formatRide(r));
      setCopiedId(r.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const cleanPhone = primaryPhone ? sanitizePhone(primaryPhone) : '';

  return (
    <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
      <h4 className="font-display mb-1 flex items-center gap-2 text-base font-bold text-[var(--text)]">
        <Car className="h-4 w-4 text-[var(--primary)]" />
        Cab &amp; Auto Ride Logger
      </h4>
      <p className="mb-3 text-xs text-[var(--muted)]">
        Save the vehicle number before boarding and share it in one tap with {primaryName || 'a trusted contact'}.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addRide();
        }}
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        <select
          value={service}
          onChange={(e) => setService(e.target.value)}
          aria-label="Cab service"
          className="sc-input bg-[var(--glass-2)] py-2 text-xs"
        >
          {['Uber', 'Ola', 'Rapido', 'Auto', 'Local Taxi'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          type="text"
          value={plate}
          onChange={(e) => setPlate(e.target.value)}
          placeholder="Vehicle plate (e.g. KA01AB1234)"
          required
          className="sc-input bg-[var(--glass-2)] py-2 text-xs uppercase"
        />
        <input
          type="text"
          value={driver}
          onChange={(e) => setDriver(e.target.value)}
          placeholder="Driver name (optional)"
          className="sc-input bg-[var(--glass-2)] py-2 text-xs"
        />
        <div className="flex gap-1.5">
          <input
            type="text"
            value={route}
            onChange={(e) => setRoute(e.target.value)}
            placeholder="Pickup → Drop"
            className="sc-input min-w-0 flex-1 bg-[var(--glass-2)] py-2 text-xs"
          />
          <button type="submit" aria-label="Save ride" className="sc-icon-btn h-9 w-9 bg-[var(--primary)] text-white">
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </form>

      {extra.rides.length > 0 && (
        <ul className="mt-3 max-h-[190px] space-y-1.5 overflow-y-auto pr-1 text-xs">
          {extra.rides.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--glass-2)] px-3 py-2">
              <div className="min-w-0">
                <p className="font-display font-bold text-[var(--text)]">
                  {r.service} · {r.plate}{' '}
                  <span className="font-normal text-[var(--muted)] tabular-nums">({r.time})</span>
                </p>
                <p className="truncate text-[0.7rem] text-[var(--muted)]">
                  {r.driver} · {r.route}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void copyRide(r)}
                  aria-label="Copy ride details"
                  className="sc-icon-btn h-8 w-8"
                >
                  {copiedId === r.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
                <a
                  href={`sms:${cleanPhone}?body=${encodeURIComponent(formatRide(r))}`}
                  aria-label="SMS ride details"
                  className="sc-icon-btn h-8 w-8 text-[var(--primary)]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setExtra((p) => ({ ...p, rides: p.rides.filter((x) => x.id !== r.id) }))}
                  aria-label="Delete ride"
                  className="sc-icon-btn h-8 w-8 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SilentCodeTemplates({
  codeWord,
  primaryPhone,
}: {
  codeWord: string;
  primaryPhone?: string;
}) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const word = codeWord.trim() || '[your code word]';
  const templates = [
    `Hey, did you remember to bring the ${word}? Call me in 2 mins!`,
    `Quick question—can you pick up ${word} on your way? Need you to call right now.`,
    `Sorry I forgot my ${word} at your place—can you come grab me?`,
    `Just checking in about ${word}. Please stay on the phone with me until I get home.`,
  ];
  const cleanPhone = primaryPhone ? sanitizePhone(primaryPhone) : '';

  return (
    <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
      <h4 className="font-display mb-1 text-base font-bold text-[var(--text)]">
        Discreet Code-Word Texts
      </h4>
      <p className="mb-3 text-xs text-[var(--muted)]">
        Ordinary-looking messages that quietly embed your safe word ({word}). Set your word in the Safety Circle tab.
      </p>
      <ul className="space-y-2 text-xs">
        {templates.map((msg, idx) => (
          <li key={idx} className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--glass-2)] px-3.5 py-2.5">
            <span className="text-[var(--text)]">{msg}</span>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(msg).then(() => {
                    setCopiedIdx(idx);
                    window.setTimeout(() => setCopiedIdx(null), 1600);
                  });
                }}
                aria-label="Copy message"
                className="sc-icon-btn h-8 w-8"
              >
                {copiedIdx === idx ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              <a
                href={`sms:${cleanPhone}?body=${encodeURIComponent(msg)}`}
                aria-label="Send SMS"
                className="sc-icon-btn h-8 w-8 text-[var(--primary)]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RightsAndPrivacyPanel() {
  const [extra, setExtra] = useSafetyExtra();
  const [group, setGroup] = useState<'All' | 'Digital Privacy' | 'Travel & Physical' | 'Evidence'>('All');
  const visible = group === 'All' ? SELF_DEFENSE_PRIVACY : SELF_DEFENSE_PRIVACY.filter((i) => i.group === group);
  const done = SELF_DEFENSE_PRIVACY.filter((i) => extra.privacyChecked[i.id]).length;

  return (
    <div className="space-y-5">
      <div>
        <h4 className="font-display mb-3 flex items-center gap-2 text-base font-bold text-[var(--text)]">
          <Scale className="h-4 w-4 text-[var(--primary)]" />
          Know Your Legal Rights &amp; Protections
        </h4>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {LEGAL_RIGHTS_INFO.map((r) => (
            <article key={r.title} className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-4 text-xs">
              <span className="font-bold text-[var(--secondary)]">{r.badge}</span>
              <h5 className="font-display mt-0.5 text-sm font-bold text-[var(--text)]">{r.title}</h5>
              <p className="mt-1.5 leading-relaxed text-[var(--muted)]">{r.summary}</p>
              <p className="mt-2 rounded-xl bg-[var(--glass-2)] px-2.5 py-2 text-[0.7rem] text-[var(--text)]">
                {r.keyPoint}
              </p>
            </article>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-[var(--edge-hairline)] bg-[var(--chip)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-base font-bold text-[var(--text)]">
              Digital Privacy, Self-Defense &amp; Evidence Checklist
            </h4>
            <p className="text-xs text-[var(--muted)] tabular-nums">
              {done} of {SELF_DEFENSE_PRIVACY.length} completed
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Digital Privacy', 'Travel & Physical', 'Evidence'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${
                  group === g
                    ? 'border-transparent bg-[var(--secondary)] text-white'
                    : 'border-[var(--edge-hairline)] bg-[var(--glass-2)] text-[var(--muted)]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 text-xs">
          {visible.map((item) => (
            <li key={item.id}>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-[var(--glass-2)] px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={Boolean(extra.privacyChecked[item.id])}
                  onChange={() =>
                    setExtra((p) => ({
                      ...p,
                      privacyChecked: { ...p.privacyChecked, [item.id]: !p.privacyChecked[item.id] },
                    }))
                  }
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[var(--secondary)]"
                />
                <span className={extra.privacyChecked[item.id] ? 'text-[var(--muted)] line-through' : 'text-[var(--text)]'}>
                  {item.text}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
