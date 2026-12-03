import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type {
  AuthSessionResponse,
  AvailabilitySlot,
  Doctor,
  DoctorWithAvailability,
  User,
  UserRole,
} from '../types';

export interface BookingDraft {
  doctor: DoctorWithAvailability;
  slot: AvailabilitySlot;
}

interface AppContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  route: string;
  navigate: (to: string) => void;
  token: string | null;
  user: User | null;
  doctorProfile: Doctor | null;
  authReady: boolean;
  sessionExpiredMsg: string | null;
  clearSessionExpiredMsg: () => void;
  setSession: (auth: AuthSessionResponse) => void;
  updateUser: (u: User) => void;
  updateDoctorProfile: (d: Doctor) => void;
  demoSignIn: (role: UserRole) => Promise<AuthSessionResponse>;
  signOut: () => Promise<void>;
  bookingDraft: BookingDraft | null;
  setBookingDraft: (draft: BookingDraft | null) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const TOKEN_KEY = 'medislot_session_token';
const THEME_KEY = 'medislot_theme';
const DRAFT_KEY = 'medislot_booking_draft';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [doctorProfile, setDoctorProfile] = useState<Doctor | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [sessionExpiredMsg, setSessionExpiredMsg] = useState<string | null>(null);

  const [bookingDraft, setBookingDraftState] = useState<BookingDraft | null>(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      return raw ? (JSON.parse(raw) as BookingDraft) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const navigate = useCallback((to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const setBookingDraft = useCallback((draft: BookingDraft | null) => {
    setBookingDraftState(draft);
    if (draft) {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } else {
      sessionStorage.removeItem(DRAFT_KEY);
    }
  }, []);

  const setSession = useCallback((auth: AuthSessionResponse) => {
    localStorage.setItem(TOKEN_KEY, auth.token);
    setToken(auth.token);
    setUser(auth.user);
    setDoctorProfile(auth.doctor || null);
    setSessionExpiredMsg(null);
  }, []);

  const updateUser = useCallback((u: User) => {
    setUser(u);
  }, []);

  const updateDoctorProfile = useCallback((d: Doctor) => {
    setDoctorProfile(d);
  }, []);

  const demoSignIn = useCallback(
    async (role: UserRole) => {
      const res = await apiRequest<AuthSessionResponse>('/api/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      setSession(res);
      return res;
    },
    [setSession]
  );

  const signOut = useCallback(async () => {
    if (token) {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST', token });
      } catch {
        // Ignore network errors on sign out
      }
    }
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setDoctorProfile(null);
  }, [token]);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      if (!token) {
        if (active) setAuthReady(true);
        return;
      }
      try {
        const res = await apiRequest<{ user: User; doctor: Doctor | null }>('/api/auth/me', {
          token,
        });
        if (active) {
          setUser(res.user);
          setDoctorProfile(res.doctor);
        }
      } catch {
        if (active) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
          setDoctorProfile(null);
          setSessionExpiredMsg('Your previous session expired. Please sign in again.');
        }
      } finally {
        if (active) setAuthReady(true);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        route,
        navigate,
        token,
        user,
        doctorProfile,
        authReady,
        sessionExpiredMsg,
        clearSessionExpiredMsg: () => setSessionExpiredMsg(null),
        setSession,
        updateUser,
        updateDoctorProfile,
        demoSignIn,
        signOut,
        bookingDraft,
        setBookingDraft,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
