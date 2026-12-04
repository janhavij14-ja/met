import type { AvailabilitySlot, Doctor, DoctorWithAvailability } from '../models/types';
import { SlotRepository } from '../repositories/slot.repository';
import { makeId } from '../utils/id';

export function toDoctorWithAvailability(
  doctor: Doctor,
  slotRepo: SlotRepository
): DoctorWithAvailability {
  const availableSlots = slotRepo.findAvailableByDoctorId(doctor.id);
  return {
    ...doctor,
    availableSlots,
    nextAvailableSlot: availableSlots[0] || null,
  };
}

export function generateDefaultSlotsForDoctor(
  doctor: Doctor,
  slotRepo: SlotRepository
): void {
  if (slotRepo.hasAnyForDoctor(doctor.id)) return;

  const dates = [
    { key: '2026-12-03', label: 'Today, 3 Dec' },
    { key: '2026-12-04', label: 'Tomorrow, 4 Dec' },
    { key: '2026-12-05', label: 'Fri, 5 Dec' },
  ];
  const morningTimes = ['10:00 AM', '10:30 AM', '11:00 AM'];
  const eveningTimes = ['04:30 PM', '05:00 PM', '05:30 PM'];
  const created: AvailabilitySlot[] = [];

  for (const d of dates) {
    for (const t of morningTimes) {
      created.push({
        id: makeId('slot'),
        tenantId: doctor.tenantId,
        doctorId: doctor.id,
        dateKey: d.key,
        dateLabel: d.label,
        sessionLabel: 'Morning clinic (09:30 AM – 01:00 PM)',
        timeLabel: t,
        state: 'available',
      });
    }
    for (const t of eveningTimes) {
      created.push({
        id: makeId('slot'),
        tenantId: doctor.tenantId,
        doctorId: doctor.id,
        dateKey: d.key,
        dateLabel: d.label,
        sessionLabel: 'Evening clinic (04:00 PM – 07:30 PM)',
        timeLabel: t,
        state: 'available',
      });
    }
  }

  slotRepo.createMany(created);
}
