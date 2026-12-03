import React, { useCallback, useEffect, useState } from 'react';
import { AccessDeniedCard, AppFooter, PatientHeader } from '../components/AppShells';
import { DoctorAvatar } from '../components/DoctorAvatar';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { Appointment, AvailabilitySlot, DoctorWithAvailability, User } from '../types';

export function PatientAppointmentsPage() {
  const { navigate, token, user, updateUser } = useApp();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  // Cancel modal state
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleSlots, setRescheduleSlots] = useState<AvailabilitySlot[]>([]);
  const [selectedNewSlotId, setSelectedNewSlotId] = useState<string>('');
  const [loadingRescheduleSlots, setLoadingRescheduleSlots] = useState(false);

  // Profile modal state
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  const loadAppointments = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ appointments: Appointment[] }>('/api/appointments/mine', {
        token,
      });
      setAppointments(res.appointments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfilePhone(user.phone);
    }
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <PatientHeader activeTab="appointments" />
        <AccessDeniedCard
          requiredRole="patient"
          title="Sign in to view your appointments"
          description="Your upcoming consultations, booking references, and cancellation options are private to your patient account."
        />
        <AppFooter />
      </div>
    );
  }

  const upcomingList = appointments.filter(
    (a) => a.status === 'confirmed' || a.status === 'pending'
  );
  const pastList = appointments.filter(
    (a) => a.status === 'completed' || a.status === 'cancelled' || a.status === 'rejected'
  );
  const displayed = activeTab === 'upcoming' ? upcomingList : pastList;

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !token) return;
    setActionBusy(true);
    try {
      await apiRequest(`/api/appointments/${cancelTarget.id}/cancel`, {
        method: 'POST',
        token,
        body: JSON.stringify({ reason: cancelReason.trim() || undefined }),
      });
      setCancelTarget(null);
      setCancelReason('');
      await loadAppointments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const openReschedule = async (appt: Appointment) => {
    setRescheduleTarget(appt);
    setLoadingRescheduleSlots(true);
    setSelectedNewSlotId('');
    try {
      const res = await apiRequest<{ doctor: DoctorWithAvailability }>(
        `/api/doctors/${appt.doctorId}`
      );
      setRescheduleSlots(res.doctor.availableSlots);
      if (res.doctor.availableSlots[0]) {
        setSelectedNewSlotId(res.doctor.availableSlots[0].id);
      }
    } catch {
      setRescheduleSlots([]);
    } finally {
      setLoadingRescheduleSlots(false);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleTarget || !selectedNewSlotId || !token) return;
    setActionBusy(true);
    try {
      await apiRequest(`/api/appointments/${rescheduleTarget.id}/reschedule`, {
        method: 'POST',
        token,
        body: JSON.stringify({ newSlotId: selectedNewSlotId }),
      });
      setRescheduleTarget(null);
      await loadAppointments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reschedule failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setActionBusy(true);
    setProfileSavedMsg(null);
    try {
      const res = await apiRequest<{ user: User }>('/api/patient/profile', {
        method: 'PATCH',
        token,
        body: JSON.stringify({ name: profileName, phone: profilePhone }),
      });
      updateUser(res.user);
      setProfileSavedMsg('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setActionBusy(false);
    }
  };

  const getStatusBadge = (appt: Appointment) => {
    switch (appt.status) {
      case 'confirmed':
        return (
          <span className="px-2.5 py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-label-sm">
            Confirmed
          </span>
        );
      case 'pending':
        return (
          <span className="px-2.5 py-0.5 rounded-sm bg-warning-container text-on-warning-container font-label text-label-sm">
            Pending confirmation
          </span>
        );
      case 'completed':
        return (
          <span className="px-2.5 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
            Completed
          </span>
        );
      case 'cancelled':
        return (
          <span className="px-2.5 py-0.5 rounded-sm bg-light-error-container text-light-on-error-container font-label text-label-sm">
            {appt.cancellationNote || 'Cancelled by patient'}
          </span>
        );
      case 'rejected':
        return (
          <span className="px-2.5 py-0.5 rounded-sm bg-light-error-container text-light-on-error-container font-label text-label-sm">
            Rejected by clinic
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PatientHeader activeTab="appointments" />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-6 py-8 flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              My appointments
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Track upcoming consultations and view your past appointment history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {user.role === 'patient' && (
              <button
                type="button"
                onClick={() => {
                  setProfileSavedMsg(null);
                  setProfileOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:border-light-primary font-label text-label-md whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  manage_accounts
                </span>
                Profile details
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span className="font-label text-label-lg">Book new appointment</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-light-error-container text-light-on-error-container rounded p-4 flex items-center justify-between gap-4">
            <span className="font-body text-body-md">{error}</span>
            <button
              type="button"
              onClick={loadAppointments}
              className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              Retry
            </button>
          </div>
        )}

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Appointment views"
          className="flex items-center gap-2 border-b border-light-outline-variant dark:border-dark-outline-variant"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'upcoming'}
            onClick={() => setActiveTab('upcoming')}
            className={`px-4 py-2.5 font-label text-label-lg whitespace-nowrap ${
              activeTab === 'upcoming'
                ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Upcoming ({upcomingList.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'past'}
            onClick={() => setActiveTab('past')}
            className={`px-4 py-2.5 font-label text-label-lg whitespace-nowrap ${
              activeTab === 'past'
                ? 'text-light-primary dark:text-dark-primary border-b-2 border-light-primary dark:border-dark-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Past &amp; cancelled ({pastList.length})
          </button>
        </div>

        {/* Appointment Cards */}
        {loading ? (
          <div className="flex flex-col gap-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 h-36 animate-pulse"
              />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-10 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[32px] text-light-outline" aria-hidden="true">
              event_note
            </span>
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              {activeTab === 'upcoming'
                ? 'No upcoming appointments'
                : 'No past or cancelled appointments'}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Search verified doctors in Bengaluru to book an in-clinic slot.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-1 px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Find doctors
            </button>
          </div>
        ) : (
          <section className="flex flex-col gap-4">
            {displayed.map((appt) => {
              const historyOpen = expandedHistoryId === appt.id;
              return (
                <article
                  key={appt.id}
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <DoctorAvatar
                        src={appt.doctorAvatarUrl}
                        name={appt.doctorName}
                        sizeClass="w-14 h-14"
                      />
                      <div className="flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                            {appt.doctorName}
                          </h2>
                          {getStatusBadge(appt)}
                          {appt.flaggedClosure && (
                            <span className="px-2.5 py-0.5 rounded-sm bg-warning-container text-on-warning-container font-label text-label-sm">
                              Clinic closure flagged — reschedule available
                            </span>
                          )}
                        </div>
                        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {appt.specialization} · {appt.clinicName}
                        </p>
                        <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {appt.dateLabel} · {appt.timeLabel} IST · Ref: {appt.reference}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className="font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {appt.consultationFee !== null ? `₹${appt.consultationFee}` : '—'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedHistoryId(historyOpen ? null : appt.id)}
                        className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                      >
                        {historyOpen ? 'Hide status timeline' : 'Status timeline'}
                      </button>
                    </div>
                  </div>

                  {historyOpen && (
                    <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded p-4 border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Appointment status history · Account holder: {appt.accountHolderName}
                      </span>
                      <div className="flex flex-col gap-1.5">
                        {appt.statusHistory.map((evt) => (
                          <div
                            key={evt.id}
                            className="flex flex-wrap items-center justify-between gap-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
                          >
                            <span>
                              <strong>{evt.newState}</strong> · {evt.reason || `Updated by ${evt.actorName}`}
                            </span>
                            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {new Date(evt.timestamp).toLocaleString('en-IN', {
                                timeZone: 'Asia/Kolkata',
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'upcoming' ? (
                    <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Patient: {appt.attendeeName} ·{' '}
                        {appt.status === 'confirmed'
                          ? 'Free cancellation up to 2 hours before slot'
                          : 'Awaiting clinic confirmation'}
                      </span>
                      <div className="flex items-center gap-3">
                        {appt.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => openReschedule(appt)}
                            className="px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                          >
                            Reschedule
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setCancelTarget(appt)}
                          className="px-4 py-2 rounded border border-light-tertiary/40 text-light-tertiary dark:text-dark-tertiary font-label text-label-md hover:bg-light-error-container/40"
                        >
                          {appt.status === 'pending' ? 'Cancel request' : 'Cancel appointment'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
                      <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Patient: {appt.attendeeName}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/doctor/${appt.doctorId}`)}
                        className="px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-primary dark:text-dark-primary hover:border-light-primary"
                      >
                        {appt.status === 'completed' ? 'Book follow-up' : 'Rebook slot'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </main>

      {/* Cancel Modal */}
      {cancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cancel appointment"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-4">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Cancel appointment {cancelTarget.reference}?
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              This will release the {cancelTarget.timeLabel} IST slot with {cancelTarget.doctorName} back to public availability.
            </p>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cancel-reason"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Reason (optional)
              </label>
              <input
                id="cancel-reason"
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Schedule conflict"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Keep appointment
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded bg-light-tertiary-container text-light-on-tertiary-container font-label text-label-md disabled:opacity-60"
              >
                {actionBusy ? 'Cancelling...' : 'Confirm cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reschedule appointment"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-4">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Reschedule {rescheduleTarget.doctorName}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Current slot: {rescheduleTarget.dateLabel} · {rescheduleTarget.timeLabel} IST. Your current slot is preserved until the new slot is locked.
            </p>

            {loadingRescheduleSlots ? (
              <p className="font-body text-body-md text-light-on-surface-variant">
                Loading open slots...
              </p>
            ) : rescheduleSlots.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant">
                No alternative slots are currently published for this doctor.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-1">
                {rescheduleSlots.map((s) => {
                  const selected = selectedNewSlotId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedNewSlotId(s.id)}
                      className={`px-3 py-2 rounded border font-mono text-mono-sm text-left transition-colors ${
                        selected
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary'
                          : 'bg-light-surface dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <span className="block text-[11px] opacity-80">{s.dateLabel}</span>
                      <span>{s.timeLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionBusy || !selectedNewSlotId}
                onClick={handleConfirmReschedule}
                className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50"
              >
                {actionBusy ? 'Updating...' : 'Confirm new slot'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Patient Profile Edit Modal (FR-USER-01) */}
      {profileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Patient profile details"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-4"
          >
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Patient profile
            </h2>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="edit-profile-name"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Full name
              </label>
              <input
                id="edit-profile-name"
                type="text"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="edit-profile-phone"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Mobile number
              </label>
              <input
                id="edit-profile-phone"
                type="tel"
                required
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface"
              />
            </div>
            {profileSavedMsg && (
              <p className="font-body text-body-sm text-success">{profileSavedMsg}</p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
              >
                {actionBusy ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <AppFooter />
    </div>
  );
}
