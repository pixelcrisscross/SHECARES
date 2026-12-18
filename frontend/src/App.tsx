import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { AboutSection } from './components/AboutSection';
import { AuthPage } from './components/AuthPage';
import type { AuthMode } from './components/AuthPage';
import { BookingModal } from './components/BookingModal';
import { CareScene3D } from './components/CareScene3D';
import { ChatCompanion } from './components/ChatCompanion';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { KineticRibbon } from './components/KineticRibbon';
import { LiveWaveDivider } from './components/LiveWaveDivider';
import { Navbar } from './components/Navbar';
import { ServicesSection } from './components/ServicesSection';
import { SosDrawer } from './components/SosDrawer';
import { WellnessSection } from './components/WellnessSection';
import { WomensCareHub } from './components/WomensCareHub';
import { toIsoDate } from './data/shecares';
import type { CareHubTab, CaretakerProfile, Theme, WellnessState } from './data/shecares';
import {
  auth,
  fetchTodayWellness,
  fetchUserProfile,
  loginWithNamePassword,
  registerWithNamePassword,
  saveTodayWellness,
  updateUserCareFocus,
  updateUserLanguage,
} from './firebase';
import type { UserProfileDoc } from './firebase';
import { useLanguage } from './i18n/LanguageContext';
import type { LanguageCode } from './i18n/translations';

const THEME_KEY = 'shecares-theme-v2';
const WELLNESS_KEY = 'shecares-wellness-v1';
const ENTERED_SESSION_KEY = 'shecares-entered-site-v1';

function loadInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

function loadInitialWellness(): WellnessState {
  try {
    const raw = localStorage.getItem(WELLNESS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WellnessState>;
      return {
        glasses: Math.min(8, Math.max(0, Number(parsed.glasses ?? 0))),
        mood: Math.min(10, Math.max(1, Number(parsed.mood ?? 6))),
        energy: Math.min(10, Math.max(1, Number(parsed.energy ?? 7))),
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { glasses: 0, mood: 6, energy: 7 };
}

function loadInitialView(): { view: 'auth' | 'site'; mode: AuthMode } {
  const hash = window.location.hash.toLowerCase();
  if (hash === '#register') return { view: 'auth', mode: 'register' };
  if (hash === '#login') return { view: 'auth', mode: 'login' };
  try {
    if (sessionStorage.getItem(ENTERED_SESSION_KEY) === '1') {
      return { view: 'site', mode: 'login' };
    }
  } catch {
    // Ignore sessionStorage errors
  }
  return { view: 'auth', mode: 'login' };
}

function friendlyAuthError(err: unknown): string {
  const code = typeof (err as { code?: unknown })?.code === 'string' ? (err as { code: string }).code : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Incorrect name or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this name already exists. Please sign in or add a surname/initial.';
    case 'auth/weak-password':
      return 'Please choose a password of at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'Name & password sign-in is not enabled yet in Firebase Authentication. Enable the Email/Password provider in the Firebase Console, or click "Continue to Website as Guest" below.';
    case 'auth/network-request-failed':
      return 'Network error while contacting authentication. Please check your connection.';
    default:
      if (err instanceof Error && err.message) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          if (parsed?.error) return 'Signed in, but could not access your profile right now. Please try again.';
        } catch {
          return err.message;
        }
      }
      return 'Could not complete sign-in right now. Please try again.';
  }
}

export default function App() {
  const { language, setLanguage } = useLanguage();
  const initial = useRef(loadInitialView());
  const [theme, setTheme] = useState<Theme>(loadInitialTheme);
  const [pageView, setPageView] = useState<'auth' | 'site'>(initial.current.view);
  const [authMode, setAuthMode] = useState<AuthMode>(initial.current.mode);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [wellness, setWellness] = useState<WellnessState>(loadInitialWellness);
  const [waveBoost, setWaveBoost] = useState(false);

  const [activeHubTab, setActiveHubTab] = useState<CareHubTab>('pregnancy');
  const [sosOpen, setSosOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingFocus, setBookingFocus] = useState('Pregnancy Care Session');
  const [bookingNotes, setBookingNotes] = useState('');

  const authActionInFlightRef = useRef(false);
  const wellnessHydratedRef = useRef(false);
  const wellnessDocExistsRef = useRef(false);
  const lastSyncedWellnessRef = useRef('');

  if (fatalError) {
    throw fatalError;
  }

  // Sync theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Persist wellness check-in locally
  useEffect(() => {
    try {
      localStorage.setItem(WELLNESS_KEY, JSON.stringify(wellness));
    } catch {
      // Ignore storage errors
    }
  }, [wellness]);

  // Firebase Auth readiness gate & session restoration
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);

      if (!nextUser) {
        setUserProfile(null);
        wellnessHydratedRef.current = false;
        wellnessDocExistsRef.current = false;
        lastSyncedWellnessRef.current = '';
        setAuthReady(true);
        return;
      }

      if (authActionInFlightRef.current) {
        setAuthReady(true);
        return;
      }

      try {
        const profile = await fetchUserProfile(nextUser.uid);
        if (!active) return;
        if (profile) {
          setUserProfile(profile);
          setActiveHubTab(profile.careFocus);
          setLanguage(profile.preferredLanguage);
        } else {
          setUserProfile({
            uid: nextUser.uid,
            displayName: nextUser.displayName?.trim() || 'Member',
            email: nextUser.email ?? '',
            phone: '',
            photoURL: '',
            careFocus: 'pregnancy',
            preferredLanguage: 'en',
            role: 'member',
          });
        }
        try {
          sessionStorage.setItem(ENTERED_SESSION_KEY, '1');
        } catch {
          // Ignore sessionStorage errors
        }
        setPageView('site');
      } catch (err) {
        if (!active) return;
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        if (active) setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [setLanguage]);

  // Load today's wellness snapshot from local storage once signed in & profile ready
  const uid = user?.uid ?? null;
  const profileReady = Boolean(userProfile?.phone);
  useEffect(() => {
    if (!authReady || !uid || !profileReady) return;
    let active = true;
    const dateKey = toIsoDate(new Date());

    fetchTodayWellness(uid, dateKey)
      .then(({ wellness: remote, exists }) => {
        if (!active) return;
        wellnessDocExistsRef.current = exists;
        if (exists) {
          lastSyncedWellnessRef.current = JSON.stringify(remote);
          setWellness(remote);
        } else {
          lastSyncedWellnessRef.current = '';
        }
        wellnessHydratedRef.current = true;
      })
      .catch((err) => {
        if (!active) return;
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      });

    return () => {
      active = false;
    };
  }, [authReady, uid, profileReady]);

  // Debounced local sync for daily wellness check-in (skips no-op writes)
  useEffect(() => {
    if (!authReady || !uid || !profileReady || !wellnessHydratedRef.current) return;
    const serialized = JSON.stringify(wellness);
    if (serialized === lastSyncedWellnessRef.current) return;

    const timer = window.setTimeout(() => {
      const dateKey = toIsoDate(new Date());
      saveTodayWellness(uid, dateKey, wellness, wellnessDocExistsRef.current)
        .then((existsNow) => {
          wellnessDocExistsRef.current = existsNow;
          lastSyncedWellnessRef.current = serialized;
        })
        .catch((err) => {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        });
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [authReady, uid, profileReady, wellness]);

  // Scroll reveal observer (re-runs when entering the main website)
  useEffect(() => {
    if (pageView !== 'site') return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.sc-rev'));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      nodes.forEach((n) => n.classList.add('in'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -36px 0px' },
    );
    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [pageView]);

  // Global button ripple feedback
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const btn = (e.target as HTMLElement).closest<HTMLElement>('.sc-btn');
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height);
      const rip = document.createElement('span');
      rip.className = 'sc-ripple';
      rip.style.width = `${size}px`;
      rip.style.height = `${size}px`;
      rip.style.left = `${e.clientX - r.left - size / 2}px`;
      rip.style.top = `${e.clientY - r.top - size / 2}px`;
      btn.appendChild(rip);
      window.setTimeout(() => rip.remove(), 650);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Escape closes active overlays
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBookingOpen(false);
        setSosOpen(false);
        setChatOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const enterWebsite = useCallback((tab?: CareHubTab) => {
    try {
      sessionStorage.setItem(ENTERED_SESSION_KEY, '1');
    } catch {
      // Ignore sessionStorage errors
    }
    if (window.location.hash === '#login' || window.location.hash === '#register') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    if (tab) setActiveHubTab(tab);
    setPageView('site');
    if (tab) {
      window.setTimeout(() => {
        document.getElementById('care-hub')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 140);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const handleOpenAuth = useCallback((mode: AuthMode) => {
    setAuthError('');
    setAuthMode(mode);
    setPageView('auth');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleLogin = useCallback(
    async (opts: { name: string; password: string }) => {
      setAuthBusy(true);
      setAuthError('');
      authActionInFlightRef.current = true;
      try {
        const { user: nextUser, profile } = await loginWithNamePassword(opts);
        setUser(nextUser);
        setUserProfile(profile);
        setActiveHubTab(profile.careFocus);
        setLanguage(profile.preferredLanguage);
        enterWebsite();
      } catch (err) {
        setAuthError(friendlyAuthError(err));
      } finally {
        authActionInFlightRef.current = false;
        setAuthBusy(false);
      }
    },
    [enterWebsite, setLanguage],
  );

  const handleRegister = useCallback(
    async (opts: { name: string; phone: string; password: string; careFocus: CareHubTab }) => {
      setAuthBusy(true);
      setAuthError('');
      authActionInFlightRef.current = true;
      try {
        const { user: nextUser, profile } = await registerWithNamePassword({
          ...opts,
          preferredLanguage: language,
        });
        setUser(nextUser);
        setUserProfile(profile);
        enterWebsite(profile.careFocus);
      } catch (err) {
        setAuthError(friendlyAuthError(err));
      } finally {
        authActionInFlightRef.current = false;
        setAuthBusy(false);
      }
    },
    [enterWebsite, language],
  );

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      setUser(null);
      setUserProfile(null);
      setAuthError('');
      setAuthMode('login');
      try {
        sessionStorage.removeItem(ENTERED_SESSION_KEY);
      } catch {
        // Ignore sessionStorage errors
      }
      setPageView('auth');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  }, []);

  const handleUpdateCareFocus = useCallback(
    (tab: CareHubTab) => {
      setActiveHubTab(tab);
      setUserProfile((prev) => (prev ? { ...prev, careFocus: tab } : prev));
      if (user?.uid && userProfile?.phone) {
        updateUserCareFocus(user.uid, tab).catch((err) => {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        });
      }
    },
    [user?.uid, userProfile?.phone],
  );

  const handleLanguageChange = useCallback(
    (nextLang: LanguageCode) => {
      setLanguage(nextLang);
      setUserProfile((prev) => (prev ? { ...prev, preferredLanguage: nextLang } : prev));
      if (user?.uid && userProfile?.phone) {
        updateUserLanguage(user.uid, nextLang).catch(() => undefined);
      }
    },
    [setLanguage, user?.uid, userProfile?.phone],
  );

  const openBooking = useCallback((focus = 'Pregnancy Care Session', notes = '') => {
    setBookingFocus(focus);
    setBookingNotes(notes);
    setBookingOpen(true);
  }, []);

  const handleOpenHubTab = useCallback((tab: CareHubTab) => {
    setActiveHubTab(tab);
    document.getElementById('care-hub')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleAskAi = useCallback((prompt: string) => {
    setPendingPrompt(prompt);
    setChatOpen(true);
  }, []);

  const handleRequestCaretaker = useCallback(
    (caretaker: CaretakerProfile) => {
      openBooking(
        'Caretaker Placement',
        `Requested caretaker: ${caretaker.name} (${caretaker.role}, ${caretaker.rate}, shifts: ${caretaker.shifts.join(', ')}).`,
      );
    },
    [openBooking],
  );

  const handleDiscussWellness = useCallback(() => {
    const hydroPct = Math.round((wellness.glasses / 8) * 100);
    handleAskAi(
      `Here is my wellness check-in today: ${wellness.glasses}/8 glasses of water (${hydroPct}%), mood ${wellness.mood}/10, energy ${wellness.energy}/10. What are 2–3 gentle, practical suggestions for the rest of my day?`,
    );
  }, [wellness, handleAskAi]);

  const handleHandoffToBooking = useCallback(
    (summary: string) => {
      setChatOpen(false);
      openBooking('Pregnancy Care Session', summary);
    },
    [openBooking],
  );

  const consumePendingPrompt = useCallback(() => setPendingPrompt(null), []);
  const handleTriggerEmergency = useCallback(() => setSosOpen(true), []);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <div className="relative min-h-screen">
      {/* Ambient radial backdrop */}
      <div className="sc-ambient" aria-hidden="true" />

      {pageView === 'auth' ? (
        <AuthPage
          mode={authMode}
          theme={theme}
          busy={authBusy}
          error={authError}
          onChangeMode={(m) => {
            setAuthError('');
            setAuthMode(m);
          }}
          onToggleTheme={toggleTheme}
          onLanguageChange={handleLanguageChange}
          onLogin={(opts) => void handleLogin(opts)}
          onRegister={(opts) => void handleRegister(opts)}
          onEnterWebsite={enterWebsite}
        />
      ) : (
        <>
          {/* Live Three.js 3D care studio scene (mounted only when site is active so 1 WebGL context runs) */}
          <CareScene3D />

          {/* Navigation */}
          <Navbar
            theme={theme}
            userProfile={userProfile}
            onToggleTheme={toggleTheme}
            onLanguageChange={handleLanguageChange}
            onOpenAuth={handleOpenAuth}
            onSignOut={() => void handleSignOut()}
            onOpenBooking={() => openBooking(undefined, '')}
            onOpenChat={() => setChatOpen(true)}
            onOpenHubTab={handleOpenHubTab}
            onUpdateCareFocus={handleUpdateCareFocus}
          />

          {/* Main sections */}
          <main>
            <HeroSection
              memberName={userProfile?.displayName ?? null}
              onExploreHub={() => handleOpenHubTab(activeHubTab)}
              onOpenHubTab={handleOpenHubTab}
              onOpenChat={() => setChatOpen(true)}
            />
            <LiveWaveDivider boosted={waveBoost} />
            <AboutSection />
            <ServicesSection onOpenHubTab={handleOpenHubTab} />
            <WomensCareHub
              activeTab={activeHubTab}
              onSelectTab={setActiveHubTab}
              onAskAi={handleAskAi}
              onRequestCaretaker={handleRequestCaretaker}
            />
            <WellnessSection
              wellness={wellness}
              onChange={setWellness}
              onDiscussWithAi={handleDiscussWellness}
            />
            <KineticRibbon />
            <ContactSection />
          </main>

          <Footer
            isSignedIn={Boolean(userProfile)}
            onOpenAuth={handleOpenAuth}
            onSignOut={() => void handleSignOut()}
            onOpenHubTab={handleOpenHubTab}
            onOpenChat={() => setChatOpen(true)}
            onOpenSos={() => setSosOpen(true)}
          />

          {/* Emergency SOS bar & drawer */}
          <SosDrawer
            open={sosOpen}
            onOpen={() => setSosOpen(true)}
            onClose={() => setSosOpen(false)}
            onBookUrgent={() => openBooking('Urgent Care Callback', 'Urgent support callback request.')}
            onOpenSafetyHub={() => handleOpenHubTab('safety')}
            onHoverChange={setWaveBoost}
          />

          {/* SheCares AI chat companion */}
          <ChatCompanion
            open={chatOpen}
            wellness={wellness}
            pendingPrompt={pendingPrompt}
            onConsumePendingPrompt={consumePendingPrompt}
            onToggle={() => setChatOpen((v) => !v)}
            onClose={() => setChatOpen(false)}
            onTriggerEmergency={handleTriggerEmergency}
            onHandoffToDoctor={handleHandoffToBooking}
            onHoverOrbChange={setWaveBoost}
          />

          {/* 4-step care session booking modal */}
          <BookingModal
            open={bookingOpen}
            initialFocus={bookingFocus}
            initialNotes={bookingNotes}
            onClose={() => setBookingOpen(false)}
          />
        </>
      )}
    </div>
  );
}
