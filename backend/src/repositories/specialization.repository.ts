import { JsonStore } from '../config/database';
import type { Specialization } from '../models/types';

export class SpecializationRepository {
  constructor(private readonly store: JsonStore) {}

  findAll(): Specialization[] {
    return this.store.getState().specializations;
  }

  findById(id: string): Specialization | undefined {
    return this.store.getState().specializations.find((s) => s.id === id);
  }

  existsByName(name: string, excludeId?: string): boolean {
    const clean = name.trim().toLowerCase();
    return this.store
      .getState()
      .specializations.some((s) => s.id !== excludeId && s.name.toLowerCase() === clean);
  }

  create(spec: Specialization): Specialization {
    this.store.getState().specializations.push(spec);
    this.store.save();
    return spec;
  }

  save(): void {
    this.store.save();
  }
}
