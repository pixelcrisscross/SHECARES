import { useState } from 'react';
import type { FormEvent } from 'react';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const CONTACT_ITEMS = [
  { icon: Phone, label: '24/7 Helpline', value: '+1 (800) 555-CARE' },
  { icon: Mail, label: 'Email Us', value: 'hello@shecares.health' },
  { icon: MapPin, label: 'Care Studio', value: '221 Wellness Avenue, Suite 40' },
  { icon: Clock, label: 'Consultation Hours', value: 'Video 24/7 · In-clinic 9:00 – 20:00' },
];

const SERVICE_OPTIONS = [
  'General consultation',
  'Gynecology & reproductive care',
  'Dermatology & skin wellness',
  'Mental wellness & therapy',
  'Nutrition & hormonal balance',
  'Postnatal & pediatric support',
];

export function ContactSection() {
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState(SERVICE_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError(t('contact.errName'));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError(t('contact.errEmail'));
      return;
    }

    setError('');
    setSubmitted(true);
    window.setTimeout(() => {
      setSubmitted(false);
      setName('');
      setPhone('');
      setEmail('');
      setService(SERVICE_OPTIONS[0]);
      setMessage('');
    }, 4200);
  };

  return (
    <section id="contact" className="relative z-[2] py-20 lg:py-28">
      <div className="sc-wrap grid grid-cols-1 items-start gap-11 lg:grid-cols-[1fr_1.08fr]">
        <div className="sc-rev left">
          <span className="sc-eyebrow">{t('contact.eyebrow')}</span>
          <h2 className="font-display mb-4 text-[clamp(1.95rem,4vw,3.15rem)] font-extrabold text-[var(--text)]">
            {t('contact.titleA')} <span className="sc-grad-text">{t('contact.titleB')}</span>
          </h2>
          <p className="mb-7 max-w-[500px] text-[1rem] text-[var(--muted)]">{t('contact.desc')}</p>

          <div>
            {CONTACT_ITEMS.map(({ icon: Icon, label, value }, idx) => (
              <div
                key={label}
                className={`flex items-center gap-4 py-4 ${
                  idx < CONTACT_ITEMS.length - 1 ? 'border-b border-dashed border-[var(--edge-2)]' : ''
                }`}
              >
                <div
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border border-[var(--edge-2)] text-[var(--primary)]"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(255,122,156,0.2), rgba(94,234,212,0.16))',
                  }}
                >
                  <Icon className="h-[19px] w-[19px]" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-[var(--text)]">{label}</p>
                  <p className="text-sm text-[var(--muted)]">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sc-glass sc-rev right relative overflow-hidden rounded-[28px] p-7 sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cName"
                  className="mb-1.5 block text-xs font-bold text-[var(--muted)]"
                >
                  {t('contact.fullName')}
                </label>
                <input
                  id="cName"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aisha Sharma"
                  required
                  className="sc-input"
                />
              </div>
              <div>
                <label
                  htmlFor="cPhone"
                  className="mb-1.5 block text-xs font-bold text-[var(--muted)]"
                >
                  {t('contact.phone')}
                </label>
                <input
                  id="cPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="sc-input"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="cEmail"
                className="mb-1.5 block text-xs font-bold text-[var(--muted)]"
              >
                {t('contact.email')}
              </label>
              <input
                id="cEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="sc-input"
              />
            </div>

            <div>
              <label
                htmlFor="cService"
                className="mb-1.5 block text-xs font-bold text-[var(--muted)]"
              >
                {t('contact.helpWith')}
              </label>
              <select
                id="cService"
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="sc-input"
              >
                {SERVICE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cMsg"
                className="mb-1.5 block text-xs font-bold text-[var(--muted)]"
              >
                {t('contact.message')}
              </label>
              <textarea
                id="cMsg"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t('contact.msgPlaceholder')}
                className="sc-input resize-y"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <button type="submit" className="sc-btn sc-btn-primary w-full">
              <Send className="h-[17px] w-[17px]" />
              {t('contact.send')}
            </button>
          </form>

          {submitted && (
            <div
              role="status"
              className="absolute inset-0 grid place-items-center rounded-[28px] bg-[var(--glass-2)] p-8 text-center"
            >
              <div className="flex flex-col items-center">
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
                <h3 className="font-display mb-1.5 text-lg font-bold text-[var(--text)]">
                  {t('contact.received')}
                </h3>
                <p className="max-w-[300px] text-sm text-[var(--muted)]">
                  {t('contact.receivedDesc')}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
