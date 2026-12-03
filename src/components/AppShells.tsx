import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { DoctorAvatar } from './DoctorAvatar';

export function ThemeToggleButton() {
  const { theme, toggleTheme } = useApp();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle light and dark theme"
      className="inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change shrink-0"
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
        {theme === 'dark' ? 'light_mode' : 'dark_mode'}
      </span>
    </button>
  );
}

export function PatientHeader({ activeTab }: { activeTab: 'search' | 'appointments' }) {
  const { navigate, user, signOut } = useApp();

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 md:gap-8 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded-sm whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                medical_services
              </span>
            </span>
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              MediSlot
            </span>
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-current={activeTab === 'search' ? 'page' : undefined}
              className={`font-label text-label-lg py-5 whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change ${
                activeTab === 'search'
                  ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              Find doctors
            </button>
            <button
              type="button"
              onClick={() => navigate('/appointments')}
              aria-current={activeTab === 'appointments' ? 'page' : undefined}
              className={`font-label text-label-lg py-5 whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change ${
                activeTab === 'appointments'
                  ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              My appointments
            </button>
            <button
              type="button"
              onClick={() => navigate('/doctor')}
              className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface py-5 whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change"
            >
              For doctors
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <ThemeToggleButton />
          {user ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  navigate(
                    user.role === 'doctor'
                      ? '/doctor'
                      : user.role === 'admin'
                      ? '/admin'
                      : '/appointments'
                  )
                }
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  person
                </span>
                <span className="max-w-[140px] truncate">{user.name}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  navigate('/');
                }}
                className="hidden sm:inline-flex items-center px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary font-label text-label-md whitespace-nowrap shrink-0 transition-colors"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/auth')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
            >
              <span className="font-label text-label-lg">Sign in</span>
            </button>
          )}
        </div>
      </div>

      {/* Responsive Mobile Navigation Strip (visible on < md) */}
      <div className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant px-4 flex items-center gap-4 overflow-x-auto">
        <button
          type="button"
          onClick={() => navigate('/')}
          className={`py-2.5 font-label text-label-md whitespace-nowrap shrink-0 ${
            activeTab === 'search'
              ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          Find doctors
        </button>
        <button
          type="button"
          onClick={() => navigate('/appointments')}
          className={`py-2.5 font-label text-label-md whitespace-nowrap shrink-0 ${
            activeTab === 'appointments'
              ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          My appointments
        </button>
        <button
          type="button"
          onClick={() => navigate('/doctor')}
          className="py-2.5 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap shrink-0"
        >
          For doctors
        </button>
      </div>
    </header>
  );
}

export function DoctorHeader({ activeTab }: { activeTab: 'queue' | 'schedule' }) {
  const { navigate, doctorProfile, user, signOut } = useApp();

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 md:gap-8 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/doctor')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                medical_services
              </span>
            </span>
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              MediSlot
            </span>
            <span className="px-2 py-0.5 rounded-sm bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm">
              Doctor
            </span>
          </button>

          <nav aria-label="Doctor navigation" className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('/doctor')}
              aria-current={activeTab === 'queue' ? 'page' : undefined}
              className={`font-label text-label-lg py-5 whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change ${
                activeTab === 'queue'
                  ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              Appointment queue
            </button>
            <button
              type="button"
              onClick={() => navigate('/doctor/schedule')}
              aria-current={activeTab === 'schedule' ? 'page' : undefined}
              className={`font-label text-label-lg py-5 whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change ${
                activeTab === 'schedule'
                  ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              Schedule &amp; slots
            </button>
            {doctorProfile && (
              <button
                type="button"
                onClick={() => navigate(`/doctor/${doctorProfile.id}`)}
                className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface py-5 whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change"
              >
                Public profile
              </button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <ThemeToggleButton />
          {doctorProfile ? (
            <div className="hidden sm:flex items-center gap-2.5 pl-2">
              <DoctorAvatar src={doctorProfile.avatarUrl} name={doctorProfile.name} sizeClass="w-8 h-8" />
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface max-w-[160px] truncate">
                {doctorProfile.name}
              </span>
            </div>
          ) : user ? (
            <span className="hidden sm:inline font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              {user.name}
            </span>
          ) : null}
          <button
            type="button"
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
            className="px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary whitespace-nowrap shrink-0"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant px-4 flex items-center gap-4 overflow-x-auto">
        <button
          type="button"
          onClick={() => navigate('/doctor')}
          className={`py-2.5 font-label text-label-md whitespace-nowrap shrink-0 ${
            activeTab === 'queue'
              ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          Appointment queue
        </button>
        <button
          type="button"
          onClick={() => navigate('/doctor/schedule')}
          className={`py-2.5 font-label text-label-md whitespace-nowrap shrink-0 ${
            activeTab === 'schedule'
              ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          Schedule &amp; slots
        </button>
        {doctorProfile && (
          <button
            type="button"
            onClick={() => navigate(`/doctor/${doctorProfile.id}`)}
            className="py-2.5 font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap shrink-0"
          >
            Public profile
          </button>
        )}
      </div>
    </header>
  );
}

export type AdminTabKey = 'verification' | 'specializations' | 'appointments' | 'audit';

export function AdminHeader({
  activeTab,
  onSelectTab,
}: {
  activeTab: AdminTabKey;
  onSelectTab: (t: AdminTabKey) => void;
}) {
  const { navigate, user, signOut } = useApp();

  const navItems: Array<{ key: AdminTabKey; label: string }> = [
    { key: 'verification', label: 'Verification queue' },
    { key: 'specializations', label: 'Specializations' },
    { key: 'appointments', label: 'Appointments' },
    { key: 'audit', label: 'Audit log' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 md:gap-8 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('verification')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                admin_panel_settings
              </span>
            </span>
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              MediSlot
            </span>
            <span className="px-2 py-0.5 rounded-sm bg-light-tertiary-container text-light-on-tertiary-container font-label text-label-sm">
              Admin
            </span>
          </button>

          <nav aria-label="Admin navigation" className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                aria-current={activeTab === item.key ? 'page' : undefined}
                className={`font-label text-label-lg py-5 whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === item.key
                    ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <ThemeToggleButton />
          <span className="hidden sm:inline-block px-3 py-1.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0">
            {user?.name || 'Ops Reviewer'}
          </span>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
            className="px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary whitespace-nowrap shrink-0"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="md:hidden border-t border-light-outline-variant dark:border-dark-outline-variant px-4 flex items-center gap-4 overflow-x-auto">
        {navItems.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelectTab(item.key)}
            className={`py-2.5 font-label text-label-md whitespace-nowrap shrink-0 ${
              activeTab === item.key
                ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
}

export function AppFooter({
  message,
  rightLink,
  narrow = false,
}: {
  message?: string;
  rightLink?: { label: string; to: string };
  narrow?: boolean;
}) {
  const { navigate } = useApp();
  const [modal, setModal] = useState<'privacy' | 'support' | null>(null);

  return (
    <>
      <footer className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-t border-light-outline-variant dark:border-dark-outline-variant mt-auto">
        <div
          className={`${
            narrow ? 'max-w-3xl' : 'max-w-7xl'
          } mx-auto px-4 md:px-6 py-6 flex flex-wrap items-center justify-between gap-4`}
        >
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {message ||
              'MediSlot · All appointment times are shown in clinic-local IST. Fees are settled at the clinic.'}
          </p>
          <div className="flex items-center gap-6">
            {rightLink ? (
              <button
                type="button"
                onClick={() => navigate(rightLink.to)}
                className="font-body text-body-sm text-light-primary dark:text-dark-primary hover:underline"
              >
                {rightLink.label}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setModal('privacy')}
                  className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                >
                  Privacy notice
                </button>
                <button
                  type="button"
                  onClick={() => setModal('support')}
                  className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                >
                  Booking support
                </button>
              </>
            )}
          </div>
        </div>
      </footer>

      {modal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modal === 'privacy' ? 'Privacy notice' : 'Booking support'}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {modal === 'privacy' ? 'Privacy notice' : 'Booking support'}
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close dialog"
                className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            {modal === 'privacy' ? (
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                MediSlot collects only the minimum patient contact information required to confirm and manage clinic appointments. No clinical records, prescriptions, or payment details are stored in the MVP.
              </p>
            ) : (
              <div className="flex flex-col gap-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <p>
                  Need help with a booking conflict, cancellation cutoff, or clinic timing?
                </p>
                <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
                  Support Desk: +91 80 4123 9000 (Mon–Sat, 09:00 AM – 08:00 PM IST)
                </p>
                <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface">
                  Email: support@medislot.in
                </p>
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function AccessDeniedCard({
  requiredRole,
  title,
  description,
}: {
  requiredRole: 'patient' | 'doctor' | 'admin';
  title: string;
  description: string;
}) {
  const { navigate, user, demoSignIn } = useApp();
  const [busy, setBusy] = useState(false);

  const handleDemo = async () => {
    setBusy(true);
    try {
      await demoSignIn(requiredRole);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-8 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-light-error-container text-light-on-error-container shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              lock
            </span>
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {title}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {description}
            </p>
            {user && (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                Currently signed in as <strong>{user.name}</strong> ({user.role}).
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleDemo}
            className="px-4 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60"
          >
            {busy
              ? 'Signing in...'
              : requiredRole === 'doctor'
              ? 'Continue as Dr. Ananya Deshmukh'
              : requiredRole === 'admin'
              ? 'Continue as Ops Reviewer (Admin)'
              : 'Continue as Siddharth Rao (Patient)'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="px-4 py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
          >
            Go to sign in
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-3 py-2.5 font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
          >
            Back to search
          </button>
        </div>
      </div>
    </div>
  );
}
