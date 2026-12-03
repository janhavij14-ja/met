import React, { useEffect, useState } from 'react';
import { ThemeToggleButton } from '../components/AppShells';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { AuthSessionResponse, Specialization } from '../types';

type AuthMode = 'signin' | 'register-patient' | 'register-doctor' | 'recover';

export function AuthPage() {
  const { navigate, setSession, demoSignIn, sessionExpiredMsg, clearSessionExpiredMsg } = useApp();

  const [roleTab, setRoleTab] = useState<'patient' | 'doctor'>('patient');
  const [mode, setMode] = useState<AuthMode>('signin');
  const [showPwd, setShowPwd] = useState(false);

  // Sign in state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Patient register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Doctor onboarding state
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [docSpec, setDocSpec] = useState('Cardiology');
  const [docQual, setDocQual] = useState('');
  const [docExp, setDocExp] = useState('8');
  const [docRegNo, setDocRegNo] = useState('');
  const [docClinic, setDocClinic] = useState('');
  const [docLocality, setDocLocality] = useState('Indiranagar, Bengaluru');
  const [docFee, setDocFee] = useState('800');
  const [docConfModel, setDocConfModel] = useState<'instant' | 'approval'>('instant');
  const [docEvidence, setDocEvidence] = useState('KMC_Registration_Certificate.pdf');

  // Recovery
  const [recoverEmail, setRecoverEmail] = useState('');
  const [recoverSent, setRecoverSent] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ specializations: Specialization[] }>('/api/specializations')
      .then((res) => {
        const active = res.specializations.filter((s) => s.active);
        setSpecializations(active);
        if (active[0]) setDocSpec(active[0].name);
      })
      .catch(() => {});
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    clearSessionExpiredMsg();
    try {
      const auth = await apiRequest<AuthSessionResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier,
          password,
          roleHint: roleTab,
        }),
      });
      setSession(auth);
      navigate(auth.user.role === 'doctor' ? '/doctor' : auth.user.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const auth = await apiRequest<AuthSessionResponse>('/api/auth/register-patient', {
        method: 'POST',
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          phone: regPhone,
          password: regPassword,
        }),
      });
      setSession(auth);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const auth = await apiRequest<AuthSessionResponse>('/api/auth/register-doctor', {
        method: 'POST',
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          phone: regPhone,
          password: regPassword,
          specialization: docSpec,
          qualifications: docQual,
          experienceYears: Number(docExp),
          registrationNo: docRegNo,
          clinicName: docClinic,
          locality: docLocality,
          consultationFee: Number(docFee),
          confirmationModel: docConfModel,
          verificationEvidence: docEvidence,
        }),
      });
      setSession(auth);
      navigate('/doctor');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Application submission failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickDemo = async (role: 'patient' | 'doctor' | 'admin') => {
    setBusy(true);
    setError(null);
    clearSessionExpiredMsg();
    try {
      await demoSignIn(role);
      navigate(role === 'doctor' ? '/doctor' : role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div
        className={`w-full ${
          mode === 'register-doctor' ? 'max-w-xl' : 'max-w-md'
        } flex flex-col gap-6`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                medical_services
              </span>
            </span>
            <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              MediSlot
            </span>
          </button>
          <ThemeToggleButton />
        </div>

        {/* Auth Card */}
        <main className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {mode === 'signin'
                ? 'Sign in to MediSlot'
                : mode === 'register-patient'
                ? 'Create a patient account'
                : mode === 'register-doctor'
                ? 'Doctor & clinic onboarding'
                : 'Reset password'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {mode === 'signin'
                ? 'Access your appointments, clinic schedule, or verification queue.'
                : mode === 'register-patient'
                ? 'Book verified doctor slots and track appointment confirmations.'
                : mode === 'register-doctor'
                ? 'Submit your medical registration and clinic details for admin verification.'
                : 'Enter your account email to receive a single-use recovery link.'}
            </p>
          </div>

          {sessionExpiredMsg && (
            <div className="bg-warning-container text-on-warning-container rounded p-3 font-body text-body-sm">
              {sessionExpiredMsg}
            </div>
          )}

          {error && (
            <div className="bg-light-error-container text-light-on-error-container rounded p-3 font-body text-body-sm">
              {error}
            </div>
          )}

          {mode === 'signin' && (
            <>
              {/* Role Switcher */}
              <div
                role="tablist"
                aria-label="Account role"
                className="grid grid-cols-2 gap-2 p-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={roleTab === 'patient'}
                  onClick={() => setRoleTab('patient')}
                  className={`py-2 rounded font-label text-label-md transition-colors ${
                    roleTab === 'patient'
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Patient
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={roleTab === 'doctor'}
                  onClick={() => setRoleTab('doctor')}
                  className={`py-2 rounded font-label text-label-md transition-colors ${
                    roleTab === 'doctor'
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Doctor / Clinic
                </button>
              </div>

              <form onSubmit={handleSignIn} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="auth-email"
                    className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
                  >
                    Email address or phone
                  </label>
                  <input
                    id="auth-email"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      roleTab === 'doctor'
                        ? 'ananya.deshmukh@sahyadriclinic.in'
                        : 'siddharth.rao@domain.in'
                    }
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:outline-none focus:ring-0"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setRecoverSent(false);
                        setMode('recover');
                      }}
                      className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      id="auth-password"
                      type={showPwd ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 pr-11 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:outline-none focus:ring-0"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-3 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {showPwd ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change disabled:opacity-60"
                >
                  <span className="font-label text-label-lg">
                    {busy ? 'Signing in...' : 'Sign in'}
                  </span>
                </button>
              </form>

              {/* Quick Demo Role Access */}
              <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 flex flex-col gap-2.5">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Quick demo access
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleQuickDemo('patient')}
                    className="px-2.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                  >
                    Patient
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleQuickDemo('doctor')}
                    className="px-2.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                  >
                    Doctor
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleQuickDemo('admin')}
                    className="px-2.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                  >
                    Admin
                  </button>
                </div>
              </div>

              <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 flex flex-col gap-1.5 text-center">
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  New to MediSlot?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('register-patient');
                    }}
                    className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                  >
                    Create a patient account
                  </button>
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Practicing clinician?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode('register-doctor');
                    }}
                    className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                  >
                    Apply for doctor verification
                  </button>
                </p>
              </div>
            </>
          )}

          {mode === 'register-patient' && (
            <form onSubmit={handleRegisterPatient} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-name" className="font-label text-label-md">
                  Full name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Priya Nair"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 font-body text-body-md"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-email" className="font-label text-label-md">
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="priya.nair@domain.in"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 font-body text-body-md"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-phone" className="font-label text-label-md">
                  Mobile number (India)
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+91 98450 00000"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 font-mono text-mono-md"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-pwd" className="font-label text-label-md">
                  Password (min 6 characters)
                </label>
                <input
                  id="reg-pwd"
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 font-body text-body-md"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="mt-1 w-full px-5 py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
              >
                {busy ? 'Creating account...' : 'Create patient account'}
              </button>
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline text-center"
              >
                Back to sign in
              </button>
            </form>
          )}

          {mode === 'register-doctor' && (
            <form onSubmit={handleRegisterDoctor} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-name" className="font-label text-label-md">
                    Doctor full name
                  </label>
                  <input
                    id="doc-name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Dr. Vikram Rao"
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-spec" className="font-label text-label-md">
                    Specialization
                  </label>
                  <select
                    id="doc-spec"
                    value={docSpec}
                    onChange={(e) => setDocSpec(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md"
                  >
                    {(specializations.length > 0
                      ? specializations.map((s) => s.name)
                      : ['Cardiology', 'Orthopedics', 'Pediatrics', 'Dermatology', 'General Medicine']
                    ).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-email" className="font-label text-label-md">
                    Clinic email
                  </label>
                  <input
                    id="doc-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="vikram@clinic.in"
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-phone" className="font-label text-label-md">
                    Phone number
                  </label>
                  <input
                    id="doc-phone"
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+91 98450 22334"
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono text-mono-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-qual" className="font-label text-label-md">
                    Qualifications
                  </label>
                  <input
                    id="doc-qual"
                    type="text"
                    required
                    value={docQual}
                    onChange={(e) => setDocQual(e.target.value)}
                    placeholder="MBBS, MD"
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-reg" className="font-label text-label-md">
                    Medical reg. no.
                  </label>
                  <input
                    id="doc-reg"
                    type="text"
                    required
                    value={docRegNo}
                    onChange={(e) => setDocRegNo(e.target.value)}
                    placeholder="KMC Reg. #108450"
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono text-mono-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-clinic" className="font-label text-label-md">
                    Clinic name
                  </label>
                  <input
                    id="doc-clinic"
                    type="text"
                    required
                    value={docClinic}
                    onChange={(e) => setDocClinic(e.target.value)}
                    placeholder="Indiranagar Medical Center"
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-loc" className="font-label text-label-md">
                    Locality &amp; city
                  </label>
                  <input
                    id="doc-loc"
                    type="text"
                    required
                    value={docLocality}
                    onChange={(e) => setDocLocality(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-exp" className="font-label text-label-md">
                    Experience (years)
                  </label>
                  <input
                    id="doc-exp"
                    type="number"
                    min={1}
                    required
                    value={docExp}
                    onChange={(e) => setDocExp(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono text-mono-md"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-fee" className="font-label text-label-md">
                    Consultation fee (INR)
                  </label>
                  <input
                    id="doc-fee"
                    type="number"
                    min={100}
                    required
                    value={docFee}
                    onChange={(e) => setDocFee(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono text-mono-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-conf" className="font-label text-label-md">
                    Booking confirmation model
                  </label>
                  <select
                    id="doc-conf"
                    value={docConfModel}
                    onChange={(e) => setDocConfModel(e.target.value as 'instant' | 'approval')}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md"
                  >
                    <option value="instant">Instant confirmation</option>
                    <option value="approval">Doctor acceptance required</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="doc-pwd" className="font-label text-label-md">
                    Account password
                  </label>
                  <input
                    id="doc-pwd"
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="doc-evidence" className="font-label text-label-md">
                  Verification evidence reference (for admin review)
                </label>
                <input
                  id="doc-evidence"
                  type="text"
                  required
                  value={docEvidence}
                  onChange={(e) => setDocEvidence(e.target.value)}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono text-mono-sm"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="mt-1 w-full px-5 py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
              >
                {busy ? 'Submitting application...' : 'Submit profile for verification'}
              </button>
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline text-center"
              >
                Back to sign in
              </button>
            </form>
          )}

          {mode === 'recover' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setRecoverSent(true);
              }}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <label htmlFor="rec-email" className="font-label text-label-md">
                  Registered email address
                </label>
                <input
                  id="rec-email"
                  type="email"
                  required
                  value={recoverEmail}
                  onChange={(e) => setRecoverEmail(e.target.value)}
                  placeholder="siddharth.rao@domain.in"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 font-body text-body-md"
                />
              </div>
              {recoverSent && (
                <div className="bg-success-container text-on-success-container rounded p-3 font-body text-body-sm">
                  If an account matches this email, a time-limited single-use recovery link has been queued.
                </div>
              )}
              <button
                type="submit"
                className="w-full px-5 py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
              >
                Send recovery link
              </button>
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline text-center"
              >
                Back to sign in
              </button>
            </form>
          )}
        </main>

        <p className="text-center font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Protected by role-based access and session expiry controls ·{' '}
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="text-light-primary dark:text-dark-primary hover:underline"
          >
            Admin console
          </button>
        </p>
      </div>
    </div>
  );
}
