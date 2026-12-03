import React, { useCallback, useEffect, useState } from 'react';
import { AppFooter, PatientHeader } from '../components/AppShells';
import { DoctorAvatar } from '../components/DoctorAvatar';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';
import type { AvailabilitySlot, DoctorWithAvailability, Specialization } from '../types';

export function DoctorDiscoveryPage() {
  const { navigate, setBookingDraft } = useApp();

  const [queryInput, setQueryInput] = useState('');
  const [locationInput, setLocationInput] = useState('Bengaluru');
  const [dateFilter, setDateFilter] = useState<'any' | 'today' | 'tomorrow' | 'fri'>('any');
  const [activeSpec, setActiveSpec] = useState<string>('all');
  const [feeRange, setFeeRange] = useState<string>('any');
  const [sortBy, setSortBy] = useState<string>('earliest');

  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [doctors, setDoctors] = useState<DoctorWithAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({ 'doc-ananya': true });
  const [selectedSlotByDoc, setSelectedSlotByDoc] = useState<Record<string, string>>({});

  useEffect(() => {
    apiRequest<{ specializations: Specialization[] }>('/api/specializations')
      .then((res) => setSpecializations(res.specializations.filter((s) => s.active)))
      .catch(() => {
        // Non-blocking fallback
      });
  }, []);

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (queryInput.trim()) params.set('q', queryInput.trim());
      if (locationInput.trim()) params.set('location', locationInput.trim());
      if (activeSpec !== 'all') params.set('spec', activeSpec);
      if (feeRange !== 'any') params.set('feeRange', feeRange);
      if (dateFilter !== 'any') params.set('date', dateFilter);
      params.set('sort', sortBy);

      const res = await apiRequest<{ doctors: DoctorWithAvailability[] }>(
        `/api/doctors?${params.toString()}`
      );
      setDoctors(res.doctors);

      setSelectedSlotByDoc((prev) => {
        const next = { ...prev };
        for (const d of res.doctors) {
          const valid = d.availableSlots.some((s) => s.id === next[d.id]);
          if (!valid && d.availableSlots[0]) {
            next[d.id] = d.availableSlots[0].id;
          }
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load doctors right now.');
    } finally {
      setLoading(false);
    }
  }, [queryInput, locationInput, activeSpec, feeRange, dateFilter, sortBy]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDoctors();
  };

  const resetAllFilters = () => {
    setQueryInput('');
    setLocationInput('');
    setDateFilter('any');
    setActiveSpec('all');
    setFeeRange('any');
  };

  const toggleExpand = (doctorId: string) => {
    setExpandedIds((prev) => ({ ...prev, [doctorId]: !prev[doctorId] }));
  };

  const getVisibleSlotsForCard = (doc: DoctorWithAvailability): AvailabilitySlot[] => {
    if (dateFilter === 'today') {
      return doc.availableSlots.filter((s) => s.dateKey === '2026-12-03');
    }
    if (dateFilter === 'tomorrow') {
      return doc.availableSlots.filter((s) => s.dateKey === '2026-12-04');
    }
    if (dateFilter === 'fri') {
      return doc.availableSlots.filter((s) => s.dateKey === '2026-12-05');
    }
    // By default show slots for the doctor's earliest available date
    const firstDateKey = doc.nextAvailableSlot?.dateKey;
    return firstDateKey
      ? doc.availableSlots.filter((s) => s.dateKey === firstDateKey)
      : [];
  };

  const handleBookSlot = (doc: DoctorWithAvailability, slot: AvailabilitySlot) => {
    setBookingDraft({ doctor: doc, slot });
    navigate('/booking-review');
  };

  const filterSpecs =
    specializations.length > 0
      ? specializations.map((s) => s.name)
      : ['Cardiology', 'Orthopedics', 'Pediatrics', 'Dermatology'];

  return (
    <div className="min-h-screen flex flex-col">
      <PatientHeader activeTab="search" />

      {/* Search Hero Band */}
      <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-10">
          <div className="max-w-3xl mb-6">
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance mb-2">
              Find a verified doctor and book an available slot
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Compare INR consultation fees, clinic locations, and live clinic-local availability without phone calls.
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-light-surface dark:bg-dark-surface p-2 rounded border border-light-outline-variant dark:border-dark-outline-variant"
          >
            <div className="md:col-span-5 flex items-center gap-2.5 px-3 py-2 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary">
              <span
                className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                aria-label="Doctor name or specialization"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Doctor name or specialization (e.g. Cardiology)"
                className="w-full bg-transparent border-0 p-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-0"
              />
            </div>

            <div className="md:col-span-3 flex items-center gap-2.5 px-3 py-2 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary">
              <span
                className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline"
                aria-hidden="true"
              >
                location_on
              </span>
              <input
                type="text"
                aria-label="Clinic locality or city"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="Locality or city"
                className="w-full bg-transparent border-0 p-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-0"
              />
            </div>

            <div className="md:col-span-2 flex items-center gap-2 px-3 py-2 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary">
              <span
                className="material-symbols-outlined text-[20px] text-light-outline dark:text-dark-outline"
                aria-hidden="true"
              >
                calendar_today
              </span>
              <select
                aria-label="Availability date"
                value={dateFilter}
                onChange={(e) =>
                  setDateFilter(e.target.value as 'any' | 'today' | 'tomorrow' | 'fri')
                }
                className="w-full bg-transparent border-0 p-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-0"
              >
                <option value="any">Any date</option>
                <option value="today">Today, 3 Dec</option>
                <option value="tomorrow">Tomorrow, 4 Dec</option>
                <option value="fri">Fri, 5 Dec</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full h-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container dark:hover:text-dark-on-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
              >
                <span className="font-label text-label-lg">Search doctors</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Main Content: Left Filter Rail + Right Directory Results */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Filter Rail */}
          <aside
            aria-label="Directory filters"
            className="lg:col-span-3 bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-6"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                Filters
              </h2>
              <button
                type="button"
                onClick={resetAllFilters}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Reset all
              </button>
            </div>

            {/* Specialization Filter */}
            <div className="flex flex-col gap-3">
              <h3 className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Specialization
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={activeSpec === 'all'}
                  onClick={() => setActiveSpec('all')}
                  className={`px-3 py-1.5 rounded font-label text-label-md border transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 ${
                    activeSpec === 'all'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                  }`}
                >
                  All
                </button>
                {filterSpecs.map((specName) => {
                  const selected = activeSpec === specName;
                  return (
                    <button
                      key={specName}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setActiveSpec(specName)}
                      className={`px-3 py-1.5 rounded font-label text-label-md border transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 ${
                        selected
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                      }`}
                    >
                      {specName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Consultation Fee Filter */}
            <div className="flex flex-col gap-3 border-t border-light-outline-variant dark:border-dark-outline-variant pt-5">
              <h3 className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Consultation fee (INR)
              </h3>
              <div className="flex flex-col gap-2.5">
                {[
                  { value: 'any', label: 'Any fee' },
                  { value: 'under-700', label: 'Up to ₹700' },
                  { value: '700-1000', label: '₹700 – ₹1,000' },
                  { value: 'above-1000', label: 'Above ₹1,000' },
                ].map((opt) => (
                  <label key={opt.value} className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="radio"
                      name="fee-range"
                      value={opt.value}
                      checked={feeRange === opt.value}
                      onChange={() => setFeeRange(opt.value)}
                      className="text-light-primary focus:ring-light-primary border-light-outline-variant"
                    />
                    <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {opt.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Verification Info Note */}
            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5 flex items-start gap-2.5">
              <span
                className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary mt-0.5 shrink-0"
                aria-hidden="true"
              >
                verified_user
              </span>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                Only admin-verified doctors with published clinic schedules appear in search results.
              </p>
            </div>
          </aside>

          {/* Right Doctor Directory Results */}
          <section aria-label="Doctor search results" className="lg:col-span-9 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-2">
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {loading
                    ? 'Searching verified doctors...'
                    : `Showing ${doctors.length} verified doctor${doctors.length === 1 ? '' : 's'}`}
                </p>
                {locationInput.trim() && (
                  <span className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                    <span className="font-label text-label-md">{locationInput.trim()}</span>
                    <button
                      type="button"
                      onClick={() => setLocationInput('')}
                      aria-label={`Remove ${locationInput.trim()} filter`}
                      className="inline-flex items-center justify-center w-5 h-5 rounded-sm hover:bg-light-surface-container-lowest/60 dark:hover:bg-dark-surface-container/60"
                    >
                      <span className="material-symbols-outlined text-[14px]">close</span>
                    </button>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="sort-select"
                  className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  Sort by
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-1.5 font-label text-label-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-0"
                >
                  <option value="earliest">Earliest available</option>
                  <option value="fee-asc">Fee: Low to High</option>
                  <option value="exp-desc">Experience: High to Low</option>
                </select>
              </div>
            </div>

            {error && (
              <div className="bg-light-error-container text-light-on-error-container rounded p-5 flex flex-wrap items-center justify-between gap-4 border border-light-error/30">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    error
                  </span>
                  <p className="font-body text-body-md">{error}</p>
                </div>
                <button
                  type="button"
                  onClick={fetchDoctors}
                  className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                >
                  Retry search
                </button>
              </div>
            )}

            {loading && !error && (
              <div className="flex flex-col gap-4">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 animate-pulse flex flex-col gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high shrink-0" />
                      <div className="flex-1 flex flex-col gap-2">
                        <div className="h-5 w-48 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high" />
                        <div className="h-4 w-64 rounded bg-light-surface-container dark:bg-dark-surface-container" />
                        <div className="h-3 w-80 rounded bg-light-surface-container dark:bg-dark-surface-container" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && !error && doctors.length === 0 && (
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-10 text-center flex flex-col items-center gap-3">
                <span
                  className="material-symbols-outlined text-[32px] text-light-outline dark:text-dark-outline"
                  aria-hidden="true"
                >
                  search_off
                </span>
                <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  No approved doctors match your filters
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md mx-auto">
                  Try clearing your specialization or fee filter, or search another locality in Bengaluru.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                >
                  <span className="font-label text-label-lg">Clear all filters</span>
                </button>
              </div>
            )}

            {!loading && !error && doctors.length > 0 && (
              <div className="flex flex-col gap-4">
                {doctors.map((doc) => {
                  const isExpanded = Boolean(expandedIds[doc.id]);
                  const cardSlots = getVisibleSlotsForCard(doc);
                  const chosenSlotId = selectedSlotByDoc[doc.id];
                  const chosenSlot =
                    cardSlots.find((s) => s.id === chosenSlotId) || cardSlots[0] || null;
                  const hasTodaySlot = doc.nextAvailableSlot?.dateKey === '2026-12-03';

                  return (
                    <article
                      key={doc.id}
                      className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded p-6 flex flex-col gap-4 hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change ease-state-change"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <DoctorAvatar src={doc.avatarUrl} name={doc.name} sizeClass="w-16 h-16" />
                          <div className="flex flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                                {doc.name}
                              </h3>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-label-sm">
                                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                  verified
                                </span>
                                Verified
                              </span>
                            </div>
                            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {doc.qualifications} · {doc.specialization} · {doc.experienceYears} yrs experience
                            </p>
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
                              <span
                                className="material-symbols-outlined text-[16px] text-light-outline dark:text-dark-outline shrink-0"
                                aria-hidden="true"
                              >
                                apartment
                              </span>
                              <span>
                                {doc.clinicName}, {doc.locality}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-1 shrink-0">
                          <span className="font-mono text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                            {doc.consultationFee !== null ? `₹${doc.consultationFee}` : 'Unavailable'}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Consultation fee
                          </span>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              doc.nextAvailableSlot
                                ? hasTodaySlot
                                  ? 'bg-success'
                                  : 'bg-warning'
                                : 'bg-light-outline'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                            {doc.nextAvailableSlot ? (
                              <>
                                Next available:{' '}
                                <strong className="font-semibold">
                                  {doc.nextAvailableSlot.dateLabel} at {doc.nextAvailableSlot.timeLabel} IST
                                </strong>
                              </>
                            ) : (
                              'No upcoming open slots'
                            )}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => navigate(`/doctor/${doc.id}`)}
                            className="font-label text-label-lg text-light-primary dark:text-dark-primary hover:underline px-2 py-1.5 whitespace-nowrap shrink-0"
                          >
                            View profile
                          </button>
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => toggleExpand(doc.id)}
                            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 ${
                              isExpanded
                                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                              calendar_month
                            </span>
                            <span className="font-label text-label-lg">
                              {isExpanded ? 'Hide slots' : 'Check slots'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4">
                          {cardSlots.length === 0 ? (
                            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              No open slots for this date window. View full profile for other upcoming dates.
                            </p>
                          ) : (
                            <>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                  Available slots · {cardSlots[0].dateLabel} (IST)
                                </span>
                                <span className="font-label text-label-sm text-light-tertiary dark:text-dark-tertiary tabular-nums">
                                  {cardSlots.length} slot{cardSlots.length === 1 ? '' : 's'} remaining
                                </span>
                              </div>

                              <div className="flex flex-wrap gap-2.5">
                                {cardSlots.map((slot) => {
                                  const isSelected = chosenSlot?.id === slot.id;
                                  return (
                                    <button
                                      key={slot.id}
                                      type="button"
                                      onClick={() =>
                                        setSelectedSlotByDoc((prev) => ({ ...prev, [doc.id]: slot.id }))
                                      }
                                      className={`px-3.5 py-2 rounded font-mono text-mono-sm tabular-nums border transition-colors duration-state-change ease-state-change ${
                                        isSelected
                                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                                      }`}
                                    >
                                      {slot.timeLabel}
                                    </button>
                                  );
                                })}
                              </div>

                              {chosenSlot && (
                                <div className="flex flex-wrap items-center justify-between gap-3 bg-light-surface-container-low dark:bg-dark-surface-container p-3 rounded">
                                  <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                    Selected:{' '}
                                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                                      {chosenSlot.dateLabel} · {chosenSlot.timeLabel} IST
                                    </strong>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleBookSlot(doc, chosenSlot)}
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
                                  >
                                    <span className="font-label text-label-md">
                                      Book {chosenSlot.timeLabel} slot
                                    </span>
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
