import { JsonStore } from '../config/database';
import type { Doctor } from '../models/types';

export class DoctorRepository {
  constructor(private readonly store: JsonStore) {}

  findAll(): Doctor[] {
    return this.store.getState().doctors;
  }

  findById(id: string): Doctor | undefined {
    return this.store.getState().doctors.find((d) => d.id === id);
  }

  findApproved(): Doctor[] {
    return this.store.getState().doctors.filter((d) => d.verificationStatus === 'approved');
  }

  create(doctor: Doctor): Doctor {
    this.store.getState().doctors.push(doctor);
    this.store.save();
    return doctor;
  }

  save(): void {
    this.store.save();
  }
}
