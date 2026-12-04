import { JsonStore } from '../config/database';
import type { AvailabilitySlot } from '../models/types';

export class SlotRepository {
  constructor(private readonly store: JsonStore) {}

  findByDoctorId(doctorId: string): AvailabilitySlot[] {
    return this.store.getState().slots.filter((s) => s.doctorId === doctorId);
  }

  findAvailableByDoctorId(doctorId: string): AvailabilitySlot[] {
    return this.store
      .getState()
      .slots.filter((s) => s.doctorId === doctorId && s.state === 'available')
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey) || a.timeLabel.localeCompare(b.timeLabel));
  }

  findById(slotId: string): AvailabilitySlot | undefined {
    return this.store.getState().slots.find((s) => s.id === slotId);
  }

  findByIdAndDoctor(slotId: string, doctorId: string): AvailabilitySlot | undefined {
    return this.store.getState().slots.find((s) => s.id === slotId && s.doctorId === doctorId);
  }

  existsForDoctorAt(doctorId: string, dateKey: string, timeLabel: string): boolean {
    const cleanTime = timeLabel.trim().toLowerCase();
    return this.store
      .getState()
      .slots.some(
        (s) => s.doctorId === doctorId && s.dateKey === dateKey && s.timeLabel.toLowerCase() === cleanTime
      );
  }

  hasAnyForDoctor(doctorId: string): boolean {
    return this.store.getState().slots.some((s) => s.doctorId === doctorId);
  }

  create(slot: AvailabilitySlot): AvailabilitySlot {
    this.store.getState().slots.push(slot);
    this.store.save();
    return slot;
  }

  createMany(slots: AvailabilitySlot[]): void {
    this.store.getState().slots.push(...slots);
    this.store.save();
  }

  getClosedDates(doctorId: string): string[] {
    return this.store.getState().closedDates[doctorId] || [];
  }

  addClosedDate(doctorId: string, dateKey: string): string[] {
    const map = this.store.getState().closedDates;
    const list = map[doctorId] || [];
    if (!list.includes(dateKey)) {
      list.push(dateKey);
    }
    map[doctorId] = list;
    this.store.save();
    return list;
  }

  save(): void {
    this.store.save();
  }
}
