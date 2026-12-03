import { useCallback, useEffect, useState } from 'react';
import { AppFooter, ThemeToggleButton } from '../components/AppShells';
import { DoctorAvatar } from '../components/DoctorAvatar';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { AvailabilitySlot, DoctorWithAvailability } from '../types';

const DATE_TABS = [
  { key: '2026-12-03', title: 'Today', shortDate: '3 Dec' },
  { key: '2026-12-04', title: 'Tomorrow', shortDate: '4 Dec' },
  { key: '2026-12-05', title: 'Fri, 5 Dec', shortDate: '5 Dec' },
];

export function DoctorProfilePage({ doctorId }: { doctorId: string }) {
  const { navigate, setBookingDraft } = useApp();
  const [doctor, setDoctor] = useState<DoctorWithAvailability | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('2026-12-03');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');

  const loadDoctor = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ doctor: DoctorWithAvailability }>(`/api/doctors/${doctorId}`);
      setDoctor(res.doctor);

      // Default to first date that has available slots
      const firstSlot = res.doctor.availableSlots[0];
      if (firstSlot) {
        setSelectedDay(firstSlot.dateKey);
        setSelectedSlotId(firstSlot.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load doctor profile.');
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    loadDoctor();
  }, [loadDoctor]);

  const slotsForDay = (doctor?.availableSlots || []).filter((s) => s.dateKey === selectedDay);

  // Group slots by sessionLabel
  const sessionsMap = slotsForDay.reduce<Record<string, AvailabilitySlot[]>>((acc, slot) => {
    if (!acc[slot.sessionLabel]) acc[slot.sessionLabel] = [];
    acc[slot.sessionLabel].push(slot);
    return acc;
  }, {});

  const selectedSlot =
    doctor?.availableSlots.find((s) => s.id === selectedSlotId) || slotsForDay[0] || null;

  const handleDayChange = (dayKey: string) => {
    setSelectedDay(dayKey);
    const first = doctor?.availableSlots.find((s) => s.dateKey === dayKey);
    if (first) setSelectedSlotId(first.id);
  };

  const handleProceed = () => {
    if (!doctor || !selectedSlot) return;
    setBookingDraft({ doctor, slot: selectedSlot });
    navigate('/booking-review');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Contextual Detail Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
              <span className="font-label text-label-md">Back to search</span>
            </button>
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface hidden sm:inline">
              Doctor profile
            </span>
          </div>

          <ThemeToggleButton />
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-8">
        {loading && (
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-8 animate-pulse">
            <div className="h-6 w-64 bg-light-surface-container-high dark:bg-dark-surface-container-high rounded mb-4" />
            <div className="h-4 w-96 bg-light-surface-container dark:bg-dark-surface-container rounded" />
          </div>
        )}

        {!loading && error && (
          <div className="max-w-xl mx-auto bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-8 text-center flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-[36px] text-light-outline" aria-hidden="true">
              person_off
            </span>
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Profile unavailable
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {error}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
              >
                Browse verified doctors
              </button>
              <button
                type="button"
                onClick={loadDoctor}
                className="px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {!loading && !error && doctor && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Doctor & Clinic Details */}
            <section aria-label="Doctor information" className="lg:col-span-7 flex flex-col gap-6">
              <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-5">
                <div className="flex flex-col sm:flex-row sm:items-start gap-5">
                  <DoctorAvatar src={doctor.avatarUrl} name={doctor.name} sizeClass="w-24 h-24" />
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                        {doctor.name}
                      </h1>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-label-sm">
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          verified
                        </span>
                        Verified doctor
                      </span>
                    </div>
                    <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {doctor.qualifications}
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {doctor.roleTitle} · {doctor.experienceYears} years clinical experience
                    </p>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      {doctor.registrationNo}
                    </p>
                  </div>
                </div>

                <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Consultation fee
                    </span>
                    <span className="font-mono text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {doctor.consultationFee !== null ? `₹${doctor.consultationFee}` : 'Unavailable'}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Payable at clinic
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Slot duration
                    </span>
                    <span className="font-mono text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {doctor.slotDurationMinutes} min
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      In-clinic consultation
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Languages
                    </span>
                    <span className="font-body text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {doctor.languages.join(', ')}
                    </span>
                  </div>
                </div>
              </article>

              {/* Clinic Information */}
              <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-4">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Clinic &amp; location
                </h2>
                <div className="flex items-start gap-3">
                  <span
                    className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary mt-0.5 shrink-0"
                    aria-hidden="true"
                  >
                    apartment
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {doctor.clinicName}
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                      {doctor.clinicAddress}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      Clinic hours: {doctor.clinicHoursSummary}
                    </p>
                  </div>
                </div>
              </article>

              {/* Clinical Focus */}
              <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-3">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Clinical focus
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty max-w-prose">
                  {doctor.clinicalFocus}
                </p>
              </article>
            </section>

            {/* Right Sticky Column: Slot Selection */}
            <aside
              aria-label="Bookable appointment slots"
              className="lg:col-span-5 lg:sticky lg:top-24 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-5"
            >
              <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
                <div>
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Select an appointment slot
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    All times shown in clinic-local IST
                  </p>
                </div>
                <span className="font-mono text-title-md text-light-primary dark:text-dark-primary tabular-nums">
                  {doctor.consultationFee !== null ? `₹${doctor.consultationFee}` : '—'}
                </span>
              </div>

              {/* Date Selector Tabs */}
              <div role="tablist" aria-label="Select date" className="grid grid-cols-3 gap-2">
                {DATE_TABS.map((tab) => {
                  const count = doctor.availableSlots.filter((s) => s.dateKey === tab.key).length;
                  const active = selectedDay === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleDayChange(tab.key)}
                      className={`px-3 py-2.5 rounded border text-center transition-colors duration-state-change ease-state-change ${
                        active
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                      }`}
                    >
                      <span className="block font-label text-label-md">{tab.title}</span>
                      <span
                        className={`block font-body text-body-sm tabular-nums ${
                          active
                            ? ''
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {tab.shortDate} · {count} slots
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Slot Grids by Session */}
              {slotsForDay.length === 0 ? (
                <div className="p-6 rounded bg-light-surface-container-low dark:bg-dark-surface-container text-center">
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No open slots on this date. Select another date tab above.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {Object.entries(sessionsMap).map(([sessionLabel, sessionSlots]) => (
                    <div key={sessionLabel} className="flex flex-col gap-2">
                      <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {sessionLabel}
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {sessionSlots.map((slot) => {
                          const active = selectedSlot?.id === slot.id;
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              onClick={() => setSelectedSlotId(slot.id)}
                              className={`px-3 py-2.5 rounded font-mono text-mono-sm tabular-nums border transition-colors duration-state-change ease-state-change ${
                                active
                                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                              }`}
                            >
                              {slot.timeLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Selected Slot Summary & CTA */}
              <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded p-4 flex flex-col gap-3 border border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Selected slot
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums font-semibold">
                    {selectedSlot
                      ? `${selectedSlot.dateLabel} · ${selectedSlot.timeLabel} IST`
                      : 'None selected'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!selectedSlot}
                  onClick={handleProceed}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change disabled:opacity-50"
                >
                  <span className="font-label text-label-lg">Proceed to booking review</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </aside>
          </div>
        )}
      </main>

      <AppFooter message="MediSlot · Slot availability is revalidated on the server before confirmation." />
    </div>
  );
}
