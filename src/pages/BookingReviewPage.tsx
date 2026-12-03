import React, { useEffect, useState } from 'react';
import { AppFooter, ThemeToggleButton } from '../components/AppShells';
import { DoctorAvatar } from '../components/DoctorAvatar';
import { useApp } from '../context/AppContext';
import { ApiError, apiRequest } from '../lib/api';
import type { Appointment, AvailabilitySlot } from '../types';

export function BookingReviewPage() {
  const {
    navigate,
    token,
    user,
    demoSignIn,
    bookingDraft,
    setBookingDraft,
  } = useApp();

  const [patientName, setPatientName] = useState(user?.name || 'Siddharth Rao');
  const [patientPhone, setPatientPhone] = useState(user?.phone || '+91 98450 11234');
  const [visitReason, setVisitReason] = useState('');
  const [idempotencyKey] = useState(() => `idem-${crypto.randomUUID().slice(0, 12)}`);

  const [submitting, setSubmitting] = useState(false);
  const [signingInDemo, setSigningInDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alternatives, setAlternatives] = useState<AvailabilitySlot[]>([]);
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    if (user) {
      setPatientName(user.name);
      setPatientPhone(user.phone);
    }
  }, [user]);

  const handleQuickSignIn = async () => {
    setSigningInDemo(true);
    setError(null);
    try {
      const auth = await demoSignIn('patient');
      setPatientName(auth.user.name);
      setPatientPhone(auth.user.phone);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSigningInDemo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingDraft) return;
    setError(null);
    setAlternatives([]);

    let activeToken = token;
    if (!activeToken) {
      // Sign in as demo patient automatically if user submits directly or prompt them?
      // PRD FR-BOOK-01 requires authenticated patient; let's offer 1-click sign-in banner above OR fail clearly if unauthenticated.
      setError('Please sign in or continue as a patient account below before confirming your booking.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ appointment: Appointment }>('/api/appointments', {
        method: 'POST',
        token: activeToken,
        body: JSON.stringify({
          doctorId: bookingDraft.doctor.id,
          slotId: bookingDraft.slot.id,
          attendeeName: patientName.trim(),
          patientPhone: patientPhone.trim(),
          visitReason: visitReason.trim() || undefined,
          idempotencyKey,
        }),
      });
      setConfirmedAppointment(res.appointment);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(err.message);
        const data = err.data as { alternatives?: AvailabilitySlot[] } | undefined;
        if (data?.alternatives) {
          setAlternatives(data.alternatives);
        }
      } else {
        setError(err instanceof Error ? err.message : 'Unable to complete booking.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Contextual Task-Flow Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-3xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() =>
              bookingDraft ? navigate(`/doctor/${bookingDraft.doctor.id}`) : navigate('/')
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span className="font-label text-label-md">Change slot</span>
          </button>
          <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
            Booking review
          </span>
          <ThemeToggleButton />
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 md:px-6 py-8">
        {!bookingDraft && !confirmedAppointment && (
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-8 text-center flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-[32px] text-light-outline" aria-hidden="true">
              event_busy
            </span>
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              No appointment slot selected
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
              Select a verified doctor and an available clinic slot from the directory to review and confirm your appointment.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Find a verified doctor
            </button>
          </div>
        )}

        {/* Review State */}
        {bookingDraft && !confirmedAppointment && (
          <section className="flex flex-col gap-6">
            <div>
              <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance mb-1">
                Review and confirm your appointment
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Your selected slot will be locked atomically upon confirmation.
              </p>
            </div>

            {/* Sign-in Prompt if Unauthenticated */}
            {!user && (
              <div className="bg-warning-container text-on-warning-container rounded p-4 flex flex-wrap items-center justify-between gap-3 border border-warning/30">
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[20px] mt-0.5 shrink-0" aria-hidden="true">
                    account_circle
                  </span>
                  <div className="flex flex-col">
                    <span className="font-label text-label-md">Sign in required to lock this slot</span>
                    <span className="font-body text-body-sm">
                      Continue with the demo patient account or sign in with your own credentials.
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={signingInDemo}
                    onClick={handleQuickSignIn}
                    className="px-3.5 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md whitespace-nowrap"
                  >
                    {signingInDemo ? 'Signing in...' : 'Continue as Siddharth Rao'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/auth')}
                    className="px-3.5 py-2 rounded border border-on-warning-container/40 font-label text-label-md whitespace-nowrap"
                  >
                    Sign in
                  </button>
                </div>
              </div>
            )}

            {/* Appointment Summary Card */}
            <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-5">
              <div className="flex items-start gap-4">
                <DoctorAvatar
                  src={bookingDraft.doctor.avatarUrl}
                  name={bookingDraft.doctor.name}
                  sizeClass="w-16 h-16"
                />
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {bookingDraft.doctor.name}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {bookingDraft.doctor.qualifications} · {bookingDraft.doctor.experienceYears} yrs experience
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {bookingDraft.doctor.clinicName}, {bookingDraft.doctor.locality}
                  </p>
                </div>
              </div>

              <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Date &amp; time
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {bookingDraft.slot.dateLabel} · {bookingDraft.slot.timeLabel} IST
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Consultation fee
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {bookingDraft.doctor.consultationFee !== null
                      ? `₹${bookingDraft.doctor.consultationFee} (pay at clinic)`
                      : 'Unavailable'}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Confirmation model
                  </span>
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {bookingDraft.doctor.confirmationModel === 'instant'
                      ? 'Instant confirmation'
                      : 'Doctor acceptance'}
                  </span>
                </div>
              </div>
            </article>

            {/* Error / Slot Conflict Recovery */}
            {error && (
              <div className="bg-light-error-container text-light-on-error-container rounded p-4 flex flex-col gap-3 border border-light-error/30">
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[20px] mt-0.5 shrink-0" aria-hidden="true">
                    warning
                  </span>
                  <p className="font-body text-body-md font-medium">{error}</p>
                </div>
                {alternatives.length > 0 && (
                  <div className="flex flex-col gap-2 pt-1">
                    <span className="font-label text-label-sm">
                      Select an alternative available slot:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {alternatives.map((alt) => (
                        <button
                          key={alt.id}
                          type="button"
                          onClick={() => {
                            setBookingDraft({ doctor: bookingDraft.doctor, slot: alt });
                            setError(null);
                            setAlternatives([]);
                          }}
                          className="px-3 py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-sm border border-light-outline-variant hover:border-light-primary"
                        >
                          {alt.dateLabel} · {alt.timeLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Patient Details Form */}
            <form
              onSubmit={handleSubmit}
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-5"
            >
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Patient details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="patient-name"
                    className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
                  >
                    Patient full name
                  </label>
                  <input
                    id="patient-name"
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none focus:ring-0"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="patient-phone"
                    className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
                  >
                    Mobile number (India)
                  </label>
                  <input
                    id="patient-phone"
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:border-light-primary focus:outline-none focus:ring-0"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="visit-reason"
                  className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
                >
                  Reason for visit (optional, non-clinical)
                </label>
                <input
                  id="visit-reason"
                  type="text"
                  value={visitReason}
                  onChange={(e) => setVisitReason(e.target.value)}
                  placeholder="e.g. Routine blood pressure follow-up"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline focus:border-light-primary focus:outline-none focus:ring-0"
                />
              </div>

              {/* Cancellation Policy Notice */}
              <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded p-4 flex items-start gap-3 border border-light-outline-variant dark:border-dark-outline-variant">
                <span
                  className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary mt-0.5 shrink-0"
                  aria-hidden="true"
                >
                  info
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  <strong>Cancellation policy:</strong> You may cancel or reschedule up to 2 hours before the scheduled slot time. No online payment is collected on MediSlot.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(`/doctor/${bookingDraft.doctor.id}`)}
                  className="px-5 py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="font-label text-label-lg">
                    {submitting
                      ? 'Confirming slot...'
                      : bookingDraft.doctor.confirmationModel === 'instant'
                      ? 'Confirm booking'
                      : 'Submit booking request'}
                  </span>
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Confirmed / Pending Acknowledgement State (FR-BOOK-04) */}
        {confirmedAppointment && (
          <section className="flex flex-col gap-6">
            <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-8 flex flex-col gap-6">
              <div className="flex items-start gap-4">
                <span
                  className={`inline-flex items-center justify-center w-12 h-12 rounded-full shrink-0 ${
                    confirmedAppointment.status === 'confirmed'
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-warning-container text-on-warning-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                    {confirmedAppointment.status === 'confirmed' ? 'check_circle' : 'schedule'}
                  </span>
                </span>
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                      {confirmedAppointment.status === 'confirmed'
                        ? 'Appointment confirmed'
                        : 'Booking request submitted'}
                    </h1>
                    <span
                      className={`px-2.5 py-0.5 rounded-sm font-label text-label-sm ${
                        confirmedAppointment.status === 'confirmed'
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {confirmedAppointment.status === 'confirmed'
                        ? 'Confirmed'
                        : 'Pending confirmation'}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {confirmedAppointment.status === 'confirmed'
                      ? 'A confirmation email and reminder have been queued for your account.'
                      : 'Your request has been sent to the clinic queue. You will be notified once the doctor accepts.'}
                  </p>
                </div>
              </div>

              <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 border border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Booking reference
                  </span>
                  <span className="font-mono text-title-lg text-light-primary dark:text-dark-primary tabular-nums">
                    {confirmedAppointment.reference}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Patient
                  </span>
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface font-semibold">
                    {confirmedAppointment.attendeeName}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Doctor &amp; clinic
                  </span>
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {confirmedAppointment.doctorName} · {confirmedAppointment.clinicName}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Scheduled slot
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {confirmedAppointment.dateLabel} · {confirmedAppointment.timeLabel} IST
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setBookingDraft(null);
                    navigate('/');
                  }}
                  className="px-5 py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                >
                  Back to doctor search
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBookingDraft(null);
                    navigate('/appointments');
                  }}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container"
                >
                  <span className="font-label text-label-lg">View my appointments</span>
                </button>
              </div>
            </article>
          </section>
        )}
      </main>

      <AppFooter
        narrow
        message="MediSlot · Idempotent booking protection active."
      />
    </div>
  );
}
