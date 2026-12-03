import React, { useCallback, useEffect, useState } from 'react';
import { AccessDeniedCard, AppFooter, DoctorHeader } from '../components/AppShells';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { AvailabilitySlot, Doctor, WorkingRule } from '../types';

export function DoctorSchedulePage() {
  const { token, user, updateDoctorProfile } = useApp();

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [closedDates, setClosedDates] = useState<string[]>([]);
  const [slotDuration, setSlotDuration] = useState<number>(20);
  const [confirmationModel, setConfirmationModel] = useState<'instant' | 'approval'>('instant');
  const [workingRules, setWorkingRules] = useState<WorkingRule[]>([]);

  const [selectedDate, setSelectedDate] = useState<string>('2026-12-03');
  const [newSlotTime, setNewSlotTime] = useState<string>('');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadSchedule = useCallback(async () => {
    if (!token || user?.role !== 'doctor') return;
    try {
      const res = await apiRequest<{
        doctor: Doctor;
        slots: AvailabilitySlot[];
        closedDates: string[];
      }>('/api/doctor/portal', { token });
      setDoctor(res.doctor);
      updateDoctorProfile(res.doctor);
      setSlots(res.slots);
      setClosedDates(res.closedDates || []);
      setSlotDuration(res.doctor.slotDurationMinutes);
      setConfirmationModel(res.doctor.confirmationModel);
      setWorkingRules(res.doctor.workingRules);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load schedule.');
    }
  }, [token, user?.role, updateDoctorProfile]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  if (!user || user.role !== 'doctor') {
    return (
      <div className="min-h-screen flex flex-col">
        <DoctorHeader activeTab="schedule" />
        <AccessDeniedCard
          requiredRole="doctor"
          title="Doctor portal access required"
          description="Sign in with your doctor account to configure weekly working hours and manage availability slots."
        />
        <AppFooter rightLink={{ label: 'Patient directory view', to: '/' }} />
      </div>
    );
  }

  const handlePublishSchedule = async () => {
    if (!token) return;
    setBusy(true);
    setErrorMsg(null);
    setSavedBanner(null);
    try {
      const res = await apiRequest<{ doctor: Doctor }>('/api/doctor/schedule', {
        method: 'PUT',
        token,
        body: JSON.stringify({
          slotDurationMinutes: slotDuration,
          workingRules,
          confirmationModel,
        }),
      });
      setDoctor(res.doctor);
      updateDoctorProfile(res.doctor);
      setSavedBanner(
        'Schedule published. Future unbooked slots updated without affecting confirmed appointments.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to publish schedule.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSlot = async (slot: AvailabilitySlot) => {
    if (!token) return;
    if (slot.state === 'booked') {
      setErrorMsg(
        `Slot ${slot.timeLabel} has an active booking and is protected. Resolve the appointment in the queue before removing this slot.`
      );
      return;
    }
    setErrorMsg(null);
    try {
      await apiRequest('/api/doctor/slots/toggle-block', {
        method: 'POST',
        token,
        body: JSON.stringify({ slotId: slot.id }),
      });
      await loadSchedule();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update slot.');
    }
  };

  const handleMarkClosed = async () => {
    if (!token) return;
    setBusy(true);
    setErrorMsg(null);
    setSavedBanner(null);
    try {
      const res = await apiRequest<{ blockedCount: number; flaggedCount: number }>(
        '/api/doctor/slots/close-date',
        {
          method: 'POST',
          token,
          body: JSON.stringify({ dateKey: selectedDate }),
        }
      );
      setSavedBanner(
        `Clinic marked closed for ${selectedDate}. Blocked ${res.blockedCount} unbooked slot(s)${
          res.flaggedCount > 0
            ? ` and flagged ${res.flaggedCount} active booking(s) for resolution.`
            : '.'
        }`
      );
      await loadSchedule();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to mark clinic closed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newSlotTime.trim()) return;
    setErrorMsg(null);
    try {
      await apiRequest('/api/doctor/slots/add', {
        method: 'POST',
        token,
        body: JSON.stringify({
          dateKey: selectedDate,
          timeLabel: newSlotTime.trim(),
        }),
      });
      setNewSlotTime('');
      await loadSchedule();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to add slot.');
    }
  };

  const daySlots = slots
    .filter((s) => s.dateKey === selectedDate)
    .sort((a, b) => a.timeLabel.localeCompare(b.timeLabel));

  const dateFriendly =
    selectedDate === '2026-12-03'
      ? 'Today, 3 Dec'
      : selectedDate === '2026-12-04'
      ? 'Tomorrow, 4 Dec'
      : 'Fri, 5 Dec';

  return (
    <div className="min-h-screen flex flex-col">
      <DoctorHeader activeTab="schedule" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-8 flex flex-col gap-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Schedule &amp; slot manager
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Configure recurring clinic hours, appointment duration, and blocked dates in Asia/Kolkata (IST).
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handlePublishSchedule}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              save
            </span>
            <span className="font-label text-label-lg">
              {busy ? 'Publishing...' : 'Publish schedule'}
            </span>
          </button>
        </div>

        {savedBanner && (
          <div className="bg-success-container text-on-success-container rounded p-4 flex items-center justify-between gap-4">
            <span className="font-body text-body-md font-medium">{savedBanner}</span>
            <button
              type="button"
              onClick={() => setSavedBanner(null)}
              aria-label="Dismiss message"
              className="p-1"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="bg-light-error-container text-light-on-error-container rounded p-4 flex items-center justify-between gap-4">
            <span className="font-body text-body-md">{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              aria-label="Dismiss error"
              className="p-1"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Working Hours & Duration */}
          <section className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Weekly working hours
              </h2>
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="slot-duration"
                    className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Slot duration
                  </label>
                  <select
                    id="slot-duration"
                    value={slotDuration}
                    onChange={(e) => setSlotDuration(Number(e.target.value))}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-1.5 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
                  >
                    <option value={15}>15 min</option>
                    <option value={20}>20 min</option>
                    <option value={30}>30 min</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="conf-model"
                    className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Booking mode
                  </label>
                  <select
                    id="conf-model"
                    value={confirmationModel}
                    onChange={(e) =>
                      setConfirmationModel(e.target.value as 'instant' | 'approval')
                    }
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-1.5 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  >
                    <option value="instant">Instant confirm</option>
                    <option value="approval">Doctor approval</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {workingRules.map((rule, idx) => (
                <div
                  key={rule.groupLabel}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                >
                  <label className="flex items-center gap-3 min-w-[160px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setWorkingRules((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, enabled: checked } : r))
                        );
                      }}
                      className="rounded text-light-primary focus:ring-light-primary"
                    />
                    <span
                      className={`font-label text-label-lg ${
                        rule.enabled
                          ? 'text-light-on-surface dark:text-dark-on-surface'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {rule.groupLabel}
                    </span>
                  </label>

                  {rule.enabled && rule.sessions.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {rule.sessions.map((s) => (
                        <span
                          key={`${rule.groupLabel}-${s.label}`}
                          className="px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface"
                        >
                          {s.start} – {s.end}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Clinic closed
                    </span>
                  )}
                </div>
              ))}
            </div>

            {doctor && (
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Clinic timezone: Asia/Kolkata (IST) · Published duration: {doctor.slotDurationMinutes} min
              </p>
            )}
          </section>

          {/* Right: Block Date / Closure & Live Slot Preview */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-4">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Block unbooked slots
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Booked slots are protected and cannot be removed without resolving active appointments. Click an open or blocked slot below to toggle it.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  aria-label="Select date to manage slots"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  <option value="2026-12-03">2026-12-03 (Today)</option>
                  <option value="2026-12-04">2026-12-04 (Tomorrow)</option>
                  <option value="2026-12-05">2026-12-05 (Fri)</option>
                </select>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleMarkClosed}
                  className="px-4 py-2 rounded border border-light-tertiary/40 text-light-tertiary dark:text-dark-tertiary font-label text-label-md hover:bg-light-error-container/40 whitespace-nowrap"
                >
                  Mark clinic closed
                </button>
              </div>

              {closedDates.includes(selectedDate) && (
                <div className="px-3 py-2 rounded bg-warning-container text-on-warning-container font-label text-label-sm">
                  Clinic closure applied to {dateFriendly}. Any remaining booked slots are flagged.
                </div>
              )}

              <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {dateFriendly} · Slot states
                </span>
                {daySlots.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    No slots configured for this date.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-mono-sm tabular-nums">
                    {daySlots.map((slot) => {
                      if (slot.state === 'booked') {
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => handleToggleSlot(slot)}
                            title="Booked slot is protected"
                            className="px-2.5 py-2 rounded bg-success-container text-on-success-container text-center"
                          >
                            {slot.timeLabel.replace(' AM', '').replace(' PM', '')} Booked
                          </button>
                        );
                      }
                      if (slot.state === 'blocked') {
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => handleToggleSlot(slot)}
                            title="Click to reopen slot"
                            className="px-2.5 py-2 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant text-center line-through hover:border-light-primary border border-transparent"
                          >
                            {slot.timeLabel.replace(' AM', '').replace(' PM', '')} Blocked
                          </button>
                        );
                      }
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => handleToggleSlot(slot)}
                          title="Click to block slot"
                          className="px-2.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-center hover:border-light-primary"
                        >
                          {slot.timeLabel.replace(' AM', '').replace(' PM', '')} Open
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add Extra Open Slot */}
              <form
                onSubmit={handleAddSlot}
                className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2"
              >
                <input
                  type="text"
                  aria-label="New slot time"
                  value={newSlotTime}
                  onChange={(e) => setNewSlotTime(e.target.value)}
                  placeholder="e.g. 07:30 PM"
                  className="flex-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3 py-2 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md whitespace-nowrap"
                >
                  Add slot
                </button>
              </form>
            </article>
          </aside>
        </div>
      </main>

      <AppFooter
        message="MediSlot Doctor Portal · All status transitions are recorded in the audit log."
        rightLink={{ label: 'Patient directory view', to: '/' }}
      />
    </div>
  );
}
