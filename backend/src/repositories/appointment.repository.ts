import { JsonStore } from '../config/database';
import type { Appointment } from '../models/types';

export class AppointmentRepository {
  constructor(private readonly store: JsonStore) {}

  findAll(): Appointment[] {
    return this.store.getState().appointments;
  }

  findById(id: string): Appointment | undefined {
    return this.store.getState().appointments.find((a) => a.id === id);
  }

  findByIdAndDoctor(id: string, doctorId: string): Appointment | undefined {
    return this.store.getState().appointments.find((a) => a.id === id && a.doctorId === doctorId);
  }

  findByPatientId(patientUserId: string): Appointment[] {
    return this.store
      .getState()
      .appointments.filter((a) => a.patientUserId === patientUserId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  findByDoctorId(doctorId: string): Appointment[] {
    return this.store
      .getState()
      .appointments.filter((a) => a.doctorId === doctorId)
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey) || a.timeLabel.localeCompare(b.timeLabel));
  }

  findByIdempotencyKey(key: string, patientUserId: string): Appointment | undefined {
    return this.store
      .getState()
      .appointments.find((a) => a.idempotencyKey === key && a.patientUserId === patientUserId);
  }

  create(appointment: Appointment): Appointment {
    this.store.getState().appointments.unshift(appointment);
    this.store.save();
    return appointment;
  }

  save(): void {
    this.store.save();
  }
}
