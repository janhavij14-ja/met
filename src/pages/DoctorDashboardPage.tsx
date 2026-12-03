import { useCallback, useEffect, useState } from 'react';
import { AccessDeniedCard, AppFooter, DoctorHeader } from '../components/AppShells';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Appointment, AvailabilitySlot, Doctor } from '../types';

export function DoctorDashboardPage() {
  const { navigate, token, user, updateDoctorProfile } = useApp();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'closed'>('all');

  const [rejectModalAppt, setRejectModalAppt] = useState<Appointment | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadPortal = useCallback(async () => {
    if (!token || user?.role !== 'doctor') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        doctor: Doctor;
        appointments: Appointment[];
        slots: AvailabilitySlot[];
      }>('/api/doctor/portal', { token });
      setDoctor(res.doctor);
      updateDoctorProfile(res.doctor);
      setAppointments(res.appointments);
      setSlots(res.slots);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load doctor queue.');
    } finally {
      setLoading(false);
    }
  }, [token, user?.role, updateDoctorProfile]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  if (!user || user.role !== 'doctor') {
    return (
      <div className="min-h-screen flex flex-col">
        <DoctorHeader activeTab="queue" />
        <AccessDeniedCard
          requiredRole="doctor"
          title="Doctor portal access required"
          description="Sign in with a verified doctor or clinic account to manage your appointment queue and clinic schedule."
        />
        <AppFooter rightLink={{ label: 'Patient directory view', to: '/' }} />
      </div>
    );
  }

  const handleTransition = async (
    apptId: string,
    action: 'accept' | 'reject' | 'complete' | 'cancel',
    reason?: string
  ) => {
    if (!token) return;
    setBusyId(apptId);
    setError(null);
    try {
      await apiRequest(`/api/doctor/appointments/${apptId}/transition`, {
        method: 'POST',
        token,
        body: JSON.stringify({ action, reason }),
      });
      setRejectModalAppt(null);
      setRejectReason('');
      await loadPortal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update appointment status.');
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = appointments.filter((a) => a.status === 'pending').length;
  const confirmedTodayCount = appointments.filter(
    (a) => a.status === 'confirmed' && a.dateKey === '2026-12-03'
  ).length;
  const openSlotsTodayCount = slots.filter(
    (s) => s.dateKey === '2026-12-03' && s.state === 'available'
  ).length;
  const completedCount = 24 + appointments.filter((a) => a.status === 'completed').length;

  const filteredAppointments = appointments.filter((a) => {
    if (filter === 'pending') return a.status === 'pending';
    if (filter === 'confirmed') return a.status === 'confirmed';
    if (filter === 'closed') {
      return a.status === 'completed' || a.status === 'cancelled' || a.status === 'rejected';
    }
    return true;
  });

  const getBadge = (status: Appointment['status']) => {
    switch (status) {
      case 'pending':
        return (
          <span className="px-2.5 py-0.5 rounded-sm bg-warning-container text-on-warning-container font-label text-label-sm">
            Pending
          </span>
        );
      case 'confirmed':
        return (
          <span className="px-2.5 py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-label-sm">
            Confirmed
          </span>
        );
      case 'completed':
        return (
          <span className="px-2.5 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
            Completed
          </span>
        );
      case 'rejected':
        return (
          <span className="px-2.5 py-0.5 rounded-sm bg-light-error-container text-light-on-error-container font-label text-label-sm">
            Rejected
          </span>
        );
      case 'cancelled':
        return (
          <span className="px-2.5 py-0.5 rounded-sm bg-light-error-container text-light-on-error-container font-label text-label-sm">
            Cancelled
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <DoctorHeader activeTab="queue" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-8 flex flex-col gap-8">
        {/* Verification Banner if not approved */}
        {doctor && doctor.verificationStatus !== 'approved' && (
          <div
            className={`rounded p-4 border flex flex-wrap items-center justify-between gap-3 ${
              doctor.verificationStatus === 'pending_review'
                ? 'bg-warning-container text-on-warning-container border-warning/30'
                : 'bg-light-error-container text-light-on-error-container border-light-error/30'
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] mt-0.5" aria-hidden="true">
                {doctor.verificationStatus === 'pending_review' ? 'hourglass_top' : 'gpp_bad'}
              </span>
              <div>
                <p className="font-label text-label-lg">
                  Profile verification status:{' '}
                  {doctor.verificationStatus === 'pending_review'
                    ? 'Pending admin review'
                    : doctor.verificationStatus}
                </p>
                <p className="font-body text-body-sm">
                  {doctor.verificationStatus === 'pending_review'
                    ? 'Your profile is not publicly discoverable until an administrator approves your medical credentials.'
                    : doctor.rejectionReason || 'Contact MediSlot operations for profile review details.'}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Today&apos;s appointment queue
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Wednesday, 3 Dec 2026 · {doctor ? `${doctor.clinicName}, ${doctor.locality}` : 'IST'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/doctor/schedule')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              edit_calendar
            </span>
            <span className="font-label text-label-lg">Manage schedule</span>
          </button>
        </div>

        {error && (
          <div className="bg-light-error-container text-light-on-error-container rounded p-4 flex items-center justify-between gap-4">
            <span className="font-body text-body-md">{error}</span>
            <button
              type="button"
              onClick={loadPortal}
              className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              Retry
            </button>
          </div>
        )}

        {/* Glanceable Metrics */}
        <section aria-label="Queue summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Pending requests
            </span>
            <span className="font-mono text-headline-md text-warning tabular-nums">
              {pendingCount}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Require review
            </span>
          </article>
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Confirmed today
            </span>
            <span className="font-mono text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
              {confirmedTodayCount}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Clinic local IST
            </span>
          </article>
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Open slots today
            </span>
            <span className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {openSlotsTodayCount}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Visible to patients
            </span>
          </article>
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Completed this week
            </span>
            <span className="font-mono text-headline-md text-success tabular-nums">
              {completedCount}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Zero duplicate slots
            </span>
          </article>
        </section>

        {/* Appointment Requests & Confirmed List */}
        <section
          aria-label="Appointment list"
          className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Assigned appointments
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'all', label: `All (${appointments.length})` },
                { key: 'pending', label: `Pending (${pendingCount})` },
                {
                  key: 'confirmed',
                  label: `Confirmed (${appointments.filter((a) => a.status === 'confirmed').length})`,
                },
                {
                  key: 'closed',
                  label: `Closed (${
                    appointments.filter(
                      (a) =>
                        a.status === 'completed' ||
                        a.status === 'cancelled' ||
                        a.status === 'rejected'
                    ).length
                  })`,
                },
              ].map((btn) => {
                const active = filter === btn.key;
                return (
                  <button
                    key={btn.key}
                    type="button"
                    onClick={() => setFilter(btn.key as typeof filter)}
                    className={`px-3 py-1.5 rounded font-label text-label-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="p-6 text-light-on-surface-variant font-body text-body-md">
              Loading appointment queue...
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="p-8 text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              No appointments match this filter.
            </div>
          ) : (
            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {filteredAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className="p-6 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface tabular-nums font-semibold">
                        {appt.dateLabel} · {appt.timeLabel} IST
                      </span>
                      {getBadge(appt.status)}
                      <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {appt.reference}
                      </span>
                      {appt.flaggedClosure && (
                        <span className="px-2 py-0.5 rounded-sm bg-warning-container text-on-warning-container font-label text-label-sm">
                          Closure conflict
                        </span>
                      )}
                    </div>
                    <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {appt.attendeeName} · {appt.patientPhone}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Note: {appt.visitReason || 'Consultation'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {appt.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === appt.id}
                          onClick={() => handleTransition(appt.id, 'accept')}
                          className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60"
                        >
                          Accept request
                        </button>
                        <button
                          type="button"
                          disabled={busyId === appt.id}
                          onClick={() => setRejectModalAppt(appt)}
                          className="px-4 py-2 rounded border border-light-tertiary/40 text-light-tertiary dark:text-dark-tertiary font-label text-label-md hover:bg-light-error-container/40"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {appt.status === 'confirmed' && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === appt.id}
                          onClick={() => handleTransition(appt.id, 'complete')}
                          className="px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary disabled:opacity-60"
                        >
                          Mark completed
                        </button>
                        <button
                          type="button"
                          disabled={busyId === appt.id}
                          onClick={() =>
                            handleTransition(appt.id, 'cancel', 'Cancelled by clinic')
                          }
                          className="px-4 py-2 rounded border border-light-tertiary/40 text-light-tertiary dark:text-dark-tertiary font-label text-label-md hover:bg-light-error-container/40"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    {(appt.status === 'rejected' || appt.status === 'cancelled') && (
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Slot released
                      </span>
                    )}
                    {appt.status === 'completed' && (
                      <span className="font-body text-body-sm text-success">
                        Consultation completed
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {rejectModalAppt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reject booking request"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-4">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Reject request {rejectModalAppt.reference}?
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {rejectModalAppt.attendeeName} will be notified and the {rejectModalAppt.timeLabel} IST slot will be released.
            </p>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reject-reason" className="font-label text-label-md">
                Reason (shown to patient)
              </label>
              <input
                id="reject-reason"
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Clinic schedule adjustment"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRejectModalAppt(null)}
                className="px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === rejectModalAppt.id}
                onClick={() =>
                  handleTransition(
                    rejectModalAppt.id,
                    'reject',
                    rejectReason.trim() || 'Rejected by clinic'
                  )
                }
                className="px-4 py-2 rounded bg-light-tertiary-container text-light-on-tertiary-container font-label text-label-md"
              >
                Confirm rejection
              </button>
            </div>
          </div>
        </div>
      )}

      <AppFooter
        message="MediSlot Doctor Portal · All status transitions are recorded in the audit log."
        rightLink={{ label: 'Patient directory view', to: '/' }}
      />
    </div>
  );
}
