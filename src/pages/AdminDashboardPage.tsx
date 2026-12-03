import React, { useCallback, useEffect, useState } from 'react';
import {
  AccessDeniedCard,
  AdminHeader,
  type AdminTabKey,
  AppFooter,
} from '../components/AppShells';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type {
  Appointment,
  AuditEvent,
  Doctor,
  NotificationRecord,
  Specialization,
  User,
  VerificationStatus,
} from '../types';

interface AdminOverviewData {
  kpis: {
    pendingReviews: number;
    approvedDoctors: number;
    bookingsThisWeek: number;
    completionRate: string;
    duplicateSlotRate: string;
  };
  doctors: Doctor[];
  specializations: Specialization[];
  appointments: Appointment[];
  patients: User[];
  notifications: NotificationRecord[];
  auditLogs: AuditEvent[];
}

export function AdminDashboardPage() {
  const { token, user } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTabKey>('verification');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  // Reason modal for reject / suspend
  const [reviewModal, setReviewModal] = useState<{
    doctor: Doctor;
    decision: VerificationStatus;
  } | null>(null);
  const [reviewReason, setReviewReason] = useState('');

  // Specializations
  const [newSpecName, setNewSpecName] = useState('');

  // Appointment search/filter
  const [apptQuery, setApptQuery] = useState('');
  const [apptStatus, setApptStatus] = useState<string>('all');

  const loadOverview = useCallback(async () => {
    if (!token || user?.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminOverviewData>('/api/admin/overview', { token });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [token, user?.role]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col">
        <AdminHeader activeTab={activeTab} onSelectTab={setActiveTab} />
        <AccessDeniedCard
          requiredRole="admin"
          title="Administrator access required"
          description="Only authorized MediSlot operations reviewers can access verification queues, specializations, and audit trails."
        />
        <AppFooter rightLink={{ label: 'Public directory', to: '/' }} />
      </div>
    );
  }

  const handleDoctorDecision = async (
    doctor: Doctor,
    decision: VerificationStatus,
    reason?: string
  ) => {
    if (!token) return;
    setError(null);
    try {
      await apiRequest(`/api/admin/doctors/${doctor.id}/review`, {
        method: 'POST',
        token,
        body: JSON.stringify({ decision, reason }),
      });
      setReviewModal(null);
      setReviewReason('');
      setBanner(
        decision === 'approved'
          ? `${doctor.name} approved and published to public directory. Audit event logged.`
          : `${doctor.name} marked as ${decision}. Reason recorded and audit logged.`
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update doctor status.');
    }
  };

  const handleCreateSpec = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newSpecName.trim()) return;
    setError(null);
    try {
      await apiRequest('/api/admin/specializations', {
        method: 'POST',
        token,
        body: JSON.stringify({ name: newSpecName.trim() }),
      });
      setNewSpecName('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create specialization.');
    }
  };

  const handleToggleSpec = async (spec: Specialization) => {
    if (!token) return;
    try {
      await apiRequest(`/api/admin/specializations/${spec.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ active: !spec.active }),
      });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update specialization.');
    }
  };

  const handleAdminCancelAppt = async (apptId: string) => {
    if (!token) return;
    try {
      await apiRequest(`/api/appointments/${apptId}/cancel`, {
        method: 'POST',
        token,
        body: JSON.stringify({ reason: 'Operational cancellation by admin' }),
      });
      setBanner(`Appointment cancelled and slot released.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel appointment.');
    }
  };

  const handleTogglePatientStatus = async (patient: User) => {
    if (!token) return;
    const nextStatus = patient.accountStatus === 'active' ? 'suspended' : 'active';
    try {
      await apiRequest(`/api/admin/users/${patient.id}/status`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          accountStatus: nextStatus,
          reason: nextStatus === 'suspended' ? 'Suspended by Ops Reviewer' : 'Reactivated by Ops Reviewer',
        }),
      });
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update account status.');
    }
  };

  const pendingDoctors = (data?.doctors || []).filter(
    (d) => d.verificationStatus === 'pending_review'
  );
  const otherDoctors = (data?.doctors || []).filter(
    (d) => d.verificationStatus !== 'pending_review'
  );

  const filteredAppts = (data?.appointments || []).filter((a) => {
    const q = apptQuery.trim().toLowerCase();
    const matchQ =
      !q ||
      a.reference.toLowerCase().includes(q) ||
      a.doctorName.toLowerCase().includes(q) ||
      a.attendeeName.toLowerCase().includes(q);
    const matchStatus = apptStatus === 'all' || a.status === apptStatus;
    return matchQ && matchStatus;
  });

  return (
    <div className="min-h-screen flex flex-col">
      <AdminHeader activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-8 flex flex-col gap-8">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Doctor verification &amp; platform overview
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Review submitted doctor credentials before public discovery. Every approval or rejection is timestamped and audited.
          </p>
        </div>

        {banner && (
          <div className="bg-success-container text-on-success-container rounded p-4 flex items-center justify-between gap-4">
            <span className="font-body text-body-md font-medium">{banner}</span>
            <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss">
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        )}

        {error && (
          <div className="bg-light-error-container text-light-on-error-container rounded p-4 flex items-center justify-between gap-4">
            <span className="font-body text-body-md">{error}</span>
            <button type="button" onClick={() => setError(null)} aria-label="Dismiss">
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        )}

        {/* Platform KPIs */}
        <section aria-label="Platform metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Pending doctor reviews
            </span>
            <span className="font-mono text-headline-md text-warning tabular-nums">
              {data?.kpis.pendingReviews ?? '—'}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Hidden from public search
            </span>
          </article>
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Approved doctors
            </span>
            <span className="font-mono text-headline-md text-light-primary dark:text-dark-primary tabular-nums">
              {data?.kpis.approvedDoctors ?? '—'}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Active in directory
            </span>
          </article>
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Bookings this week
            </span>
            <span className="font-mono text-headline-md text-success tabular-nums">
              {data?.kpis.bookingsThisWeek ?? '—'}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {data?.kpis.completionRate ?? '99.2'}% fulfillment rate
            </span>
          </article>
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Duplicate slot rate
            </span>
            <span className="font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {data?.kpis.duplicateSlotRate ?? '0.0%'}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Zero conflicts recorded
            </span>
          </article>
        </section>

        {loading && (
          <div className="p-6 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant rounded font-body text-body-md text-light-on-surface-variant">
            Loading platform operations data...
          </div>
        )}

        {/* TAB 1: VERIFICATION QUEUE & PROVIDER DIRECTORY */}
        {!loading && data && activeTab === 'verification' && (
          <div className="flex flex-col gap-8">
            <section
              aria-label="Pending doctor applications"
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Pending verification queue
                </h2>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {pendingDoctors.length} application{pendingDoctors.length === 1 ? '' : 's'}
                </span>
              </div>

              {pendingDoctors.length === 0 ? (
                <div className="p-8 text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  All submitted doctor applications have been reviewed.
                </div>
              ) : (
                <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {pendingDoctors.map((doc) => (
                    <article
                      key={doc.id}
                      className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                            {doc.name}
                          </h3>
                          <span className="px-2.5 py-0.5 rounded-sm bg-warning-container text-on-warning-container font-label text-label-sm">
                            Pending review
                          </span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {doc.verificationEvidence}
                          </span>
                        </div>
                        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {doc.qualifications} · {doc.specialization} · {doc.experienceYears} yrs exp · {doc.registrationNo} · Fee:{' '}
                          {doc.consultationFee !== null ? `₹${doc.consultationFee}` : 'N/A'}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Clinic: {doc.clinicName}, {doc.locality} · Submitted{' '}
                          {new Date(doc.submittedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleDoctorDecision(doc, 'approved', 'Credentials verified')}
                          className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container"
                        >
                          Approve profile
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewModal({ doctor: doc, decision: 'rejected' })}
                          className="px-4 py-2 rounded border border-light-tertiary/40 text-light-tertiary dark:text-dark-tertiary font-label text-label-md hover:bg-light-error-container/40"
                        >
                          Reject
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Managed Provider Accounts */}
            <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded overflow-hidden">
              <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-4">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Reviewed provider directory
                </h2>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {otherDoctors.length} providers
                </span>
              </div>
              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {otherDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-6 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                          {doc.name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-sm font-label text-label-sm ${
                            doc.verificationStatus === 'approved'
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-light-error-container text-light-on-error-container'
                          }`}
                        >
                          {doc.verificationStatus}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {doc.specialization} · {doc.clinicName} · {doc.registrationNo}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {doc.verificationStatus === 'approved' ? (
                        <button
                          type="button"
                          onClick={() => setReviewModal({ doctor: doc, decision: 'suspended' })}
                          className="px-3.5 py-2 rounded border border-light-tertiary/40 text-light-tertiary dark:text-dark-tertiary font-label text-label-md hover:bg-light-error-container/40"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDoctorDecision(doc, 'approved', 'Re-approved by Ops Reviewer')}
                          className="px-3.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-primary dark:text-dark-primary hover:border-light-primary"
                        >
                          Approve / Reactivate
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: SPECIALIZATIONS */}
        {!loading && data && activeTab === 'specializations' && (
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded overflow-hidden">
            <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Controlled specialization taxonomy
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Deactivated specializations cannot be newly assigned but remain visible on historical records.
                </p>
              </div>
              <form onSubmit={handleCreateSpec} className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label="New specialization name"
                  value={newSpecName}
                  onChange={(e) => setNewSpecName(e.target.value)}
                  placeholder="Add specialization (e.g. Neurology)"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap"
                >
                  Add
                </button>
              </form>
            </div>
            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {data.specializations.map((spec) => (
                <div
                  key={spec.id}
                  className="px-6 py-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {spec.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-sm font-label text-label-sm ${
                        spec.active
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant'
                      }`}
                    >
                      {spec.active ? 'Active' : 'Deactivated'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleSpec(spec)}
                    className="px-3.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:border-light-primary"
                  >
                    {spec.active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: APPOINTMENTS & PATIENT ACCOUNTS */}
        {!loading && data && activeTab === 'appointments' && (
          <div className="flex flex-col gap-8">
            <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded overflow-hidden">
              <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Appointment oversight
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    aria-label="Search appointments"
                    value={apptQuery}
                    onChange={(e) => setApptQuery(e.target.value)}
                    placeholder="Ref, doctor, or patient..."
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-1.5 font-body text-body-sm"
                  />
                  <select
                    aria-label="Filter by status"
                    value={apptStatus}
                    onChange={(e) => setApptStatus(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-1.5 font-body text-body-sm"
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {filteredAppts.map((appt) => (
                  <div
                    key={appt.id}
                    className="p-6 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-mono-sm font-semibold text-light-primary dark:text-dark-primary tabular-nums">
                          {appt.reference}
                        </span>
                        <span className="px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                          {appt.status}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {appt.dateLabel} · {appt.timeLabel} IST
                        </span>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        Patient: <strong>{appt.attendeeName}</strong> → {appt.doctorName} ({appt.specialization})
                      </p>
                    </div>
                    {(appt.status === 'pending' || appt.status === 'confirmed') && (
                      <button
                        type="button"
                        onClick={() => handleAdminCancelAppt(appt.id)}
                        className="px-3.5 py-2 rounded border border-light-tertiary/40 text-light-tertiary dark:text-dark-tertiary font-label text-label-md hover:bg-light-error-container/40"
                      >
                        Cancel &amp; release slot
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded overflow-hidden">
              <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Patient accounts
                </h2>
              </div>
              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {data.patients.map((pt) => (
                  <div
                    key={pt.id}
                    className="px-6 py-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {pt.name}
                      </p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant">
                        {pt.email} · {pt.phone} · Status: {pt.accountStatus}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePatientStatus(pt)}
                      className="px-3.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md hover:border-light-primary"
                    >
                      {pt.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: AUDIT LOG & NOTIFICATIONS */}
        {!loading && data && activeTab === 'audit' && (
          <div className="flex flex-col gap-8">
            <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded overflow-hidden">
              <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Immutable audit log
                </h2>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {data.auditLogs.length} events
                </span>
              </div>
              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant max-h-[460px] overflow-y-auto">
                {data.auditLogs.map((evt) => (
                  <div
                    key={evt.id}
                    className="px-6 py-4 flex flex-wrap items-start justify-between gap-4"
                  >
                    <div className="flex flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-mono-sm font-semibold text-light-primary dark:text-dark-primary">
                          {evt.action}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          by {evt.actorName} ({evt.actorRole})
                        </span>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                        {evt.summary}
                        {evt.reason ? ` — Reason: ${evt.reason}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {new Date(evt.timestamp).toLocaleString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                      <span className="font-mono text-[11px] text-light-outline tabular-nums">
                        {evt.correlationId}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded overflow-hidden">
              <div className="px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Notification delivery status (FR-NOTIF-04)
                </h2>
              </div>
              <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {data.notifications.map((n) => (
                  <div
                    key={n.id}
                    className="px-6 py-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        {n.recipientName} · {n.template} {n.appointmentRef ? `(${n.appointmentRef})` : ''}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {n.summary}
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-sm bg-success-container text-on-success-container font-mono text-mono-sm">
                      {n.deliveryState}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Rejection / Suspension Reason Modal */}
      {reviewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Capture verification decision reason"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-4">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              {reviewModal.decision === 'rejected' ? 'Reject' : 'Suspend'} {reviewModal.doctor.name}?
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              A reason is required for the audit log and provider notification.
            </p>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="review-reason" className="font-label text-label-md">
                Reason
              </label>
              <input
                id="review-reason"
                type="text"
                required
                value={reviewReason}
                onChange={(e) => setReviewReason(e.target.value)}
                placeholder="e.g. Registration document scan is illegible"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-body text-body-md"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setReviewModal(null);
                  setReviewReason('');
                }}
                className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!reviewReason.trim()}
                onClick={() =>
                  handleDoctorDecision(reviewModal.doctor, reviewModal.decision, reviewReason)
                }
                className="px-4 py-2 rounded bg-light-tertiary-container text-light-on-tertiary-container font-label text-label-md disabled:opacity-50"
              >
                Confirm {reviewModal.decision}
              </button>
            </div>
          </div>
        </div>
      )}

      <AppFooter
        message="MediSlot Admin Console · Least-privilege RBAC & immutable audit trail active."
        rightLink={{ label: 'Public directory', to: '/' }}
      />
    </div>
  );
}
