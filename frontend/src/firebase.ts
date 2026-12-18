import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';
import type { CareHubTab, WellnessState } from './data/shecares';
import { isLanguageCode } from './i18n/translations';
import type { LanguageCode } from './i18n/translations';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

export const VALID_CARE_FOCUSES: readonly CareHubTab[] = [
  'pregnancy',
  'period',
  'mental',
  'safety',
  'caretaker',
  'food',
];
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const DATE_KEY_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const PHONE_PATTERN = /^\+?[0-9\s\-()]{7,20}$/;
export const MIN_PHONE_LEN = 7;
export const MAX_PHONE_LEN = 20;
export const MIN_PASSWORD_LEN = 6;
export const MAX_PASSWORD_LEN = 128;
export const MAX_DISPLAY_NAME_LEN = 80;
export const MAX_PHOTO_URL_LEN = 1000;

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  photoURL: string;
  careFocus: CareHubTab;
  preferredLanguage: LanguageCode;
  role: 'member';
}

function profileKey(uid: string): string {
  return `shecares-profile-${uid}`;
}

function wellnessKey(uid: string, dateKey: string): string {
  return `shecares-wellness-${uid}-${dateKey}`;
}

function sanitizeCareFocus(val: unknown): CareHubTab {
  return VALID_CARE_FOCUSES.includes(val as CareHubTab) ? (val as CareHubTab) : 'pregnancy';
}

function sanitizeLanguage(val: unknown): LanguageCode {
  return isLanguageCode(val) ? val : 'en';
}

function sanitizeDisplayName(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_DISPLAY_NAME_LEN);
  return cleaned.length >= 1 ? cleaned : 'Member';
}

function sanitizePhone(raw: string | null | undefined): string {
  return (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_PHONE_LEN);
}

export async function deriveAccountEmail(name: string): Promise<string> {
  const normalized = name.trim().toLowerCase().replace(/\s+/g, ' ');
  const bytes = new TextEncoder().encode(`shecares-member:${normalized}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  return `u.${hex.slice(0, 24)}@members.shecares.app`;
}

export async function fetchUserProfile(uid: string): Promise<UserProfileDoc | null> {
  if (!ID_PATTERN.test(uid)) return null;
  try {
    const raw = localStorage.getItem(profileKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfileDoc>;
    return {
      uid,
      displayName: sanitizeDisplayName(parsed.displayName),
      email: typeof parsed.email === 'string' ? parsed.email : '',
      phone: sanitizePhone(parsed.phone),
      photoURL: '',
      careFocus: sanitizeCareFocus(parsed.careFocus),
      preferredLanguage: sanitizeLanguage(parsed.preferredLanguage),
      role: 'member',
    };
  } catch {
    return null;
  }
}

export async function registerWithNamePassword(opts: {
  name: string;
  phone: string;
  password: string;
  careFocus: CareHubTab;
  preferredLanguage: LanguageCode;
}): Promise<{ user: User; profile: UserProfileDoc }> {
  const displayName = sanitizeDisplayName(opts.name);
  const phone = sanitizePhone(opts.phone);
  if (displayName.length < 1) throw new Error('Please enter your name.');
  if (phone.length < MIN_PHONE_LEN || phone.length > MAX_PHONE_LEN || !PHONE_PATTERN.test(phone)) {
    throw new Error('Please enter a valid mobile number.');
  }
  if (opts.password.length < MIN_PASSWORD_LEN || opts.password.length > MAX_PASSWORD_LEN) {
    throw new Error('Password must be between 6 and 128 characters.');
  }

  const email = await deriveAccountEmail(displayName);
  const cred = await createUserWithEmailAndPassword(auth, email, opts.password);
  await updateProfile(cred.user, { displayName }).catch(() => undefined);

  const profile: UserProfileDoc = {
    uid: cred.user.uid,
    displayName,
    email,
    phone,
    photoURL: '',
    careFocus: sanitizeCareFocus(opts.careFocus),
    preferredLanguage: sanitizeLanguage(opts.preferredLanguage),
    role: 'member',
  };
  localStorage.setItem(profileKey(cred.user.uid), JSON.stringify(profile));
  return { user: cred.user, profile };
}

export async function loginWithNamePassword(opts: {
  name: string;
  password: string;
}): Promise<{ user: User; profile: UserProfileDoc }> {
  const displayName = sanitizeDisplayName(opts.name);
  if (!displayName || !opts.password) {
    throw new Error('Please enter your name and password.');
  }
  const email = await deriveAccountEmail(displayName);
  const cred = await signInWithEmailAndPassword(auth, email, opts.password);
  const existing = await fetchUserProfile(cred.user.uid);
  const profile: UserProfileDoc = existing ?? {
    uid: cred.user.uid,
    displayName: sanitizeDisplayName(cred.user.displayName || displayName),
    email,
    phone: '',
    photoURL: '',
    careFocus: 'pregnancy',
    preferredLanguage: 'en',
    role: 'member',
  };
  return { user: cred.user, profile };
}

export async function updateUserCareFocus(uid: string, careFocus: CareHubTab): Promise<void> {
  const existing = await fetchUserProfile(uid);
  if (!existing) return;
  localStorage.setItem(
    profileKey(uid),
    JSON.stringify({ ...existing, careFocus: sanitizeCareFocus(careFocus) }),
  );
}

export async function updateUserLanguage(uid: string, preferredLanguage: LanguageCode): Promise<void> {
  const existing = await fetchUserProfile(uid);
  if (!existing) return;
  localStorage.setItem(
    profileKey(uid),
    JSON.stringify({ ...existing, preferredLanguage: sanitizeLanguage(preferredLanguage) }),
  );
}

export async function fetchTodayWellness(
  uid: string,
  dateKey: string,
): Promise<{ wellness: WellnessState; exists: boolean }> {
  if (!ID_PATTERN.test(uid) || !DATE_KEY_PATTERN.test(dateKey)) {
    return { wellness: { glasses: 0, mood: 6, energy: 7 }, exists: false };
  }
  try {
    const raw = localStorage.getItem(wellnessKey(uid, dateKey));
    if (!raw) return { wellness: { glasses: 0, mood: 6, energy: 7 }, exists: false };
    const parsed = JSON.parse(raw) as Partial<WellnessState>;
    return {
      wellness: {
        glasses: Math.min(8, Math.max(0, Math.round(Number(parsed.glasses ?? 0)))),
        mood: Math.min(10, Math.max(1, Math.round(Number(parsed.mood ?? 6)))),
        energy: Math.min(10, Math.max(1, Math.round(Number(parsed.energy ?? 7)))),
      },
      exists: true,
    };
  } catch {
    return { wellness: { glasses: 0, mood: 6, energy: 7 }, exists: false };
  }
}

export async function saveTodayWellness(
  uid: string,
  dateKey: string,
  wellness: WellnessState,
  _existsAlready: boolean,
): Promise<boolean> {
  if (!ID_PATTERN.test(uid) || !DATE_KEY_PATTERN.test(dateKey)) return false;
  localStorage.setItem(
    wellnessKey(uid, dateKey),
    JSON.stringify({
      glasses: Math.min(8, Math.max(0, Math.round(wellness.glasses))),
      mood: Math.min(10, Math.max(1, Math.round(wellness.mood))),
      energy: Math.min(10, Math.max(1, Math.round(wellness.energy))),
    }),
  );
  return true;
}
