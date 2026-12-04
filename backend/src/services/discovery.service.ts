import type { DoctorWithAvailability, Specialization } from '../models/types';
import { DoctorRepository } from '../repositories/doctor.repository';
import { SlotRepository } from '../repositories/slot.repository';
import { SpecializationRepository } from '../repositories/specialization.repository';
import { NotFoundError } from '../utils/errors';
import { toDoctorWithAvailability } from './slotGeneration.service';

export interface DoctorSearchQuery {
  q?: string;
  spec?: string;
  location?: string;
  date?: string;
  feeRange?: string;
  sort?: string;
}

export class DiscoveryService {
  constructor(
    private readonly specializationRepo: SpecializationRepository,
    private readonly doctorRepo: DoctorRepository,
    private readonly slotRepo: SlotRepository
  ) {}

  listSpecializations(): Specialization[] {
    return this.specializationRepo.findAll();
  }

  searchApprovedDoctors(query: DoctorSearchQuery): DoctorWithAvailability[] {
    const q = (query.q || '').trim().toLowerCase();
    const spec = (query.spec || '').trim();
    const location = (query.location || '').trim().toLowerCase();
    const dateFilter = query.date || 'any';
    const feeRange = query.feeRange || 'any';
    const sortBy = query.sort || 'earliest';

    let results = this.doctorRepo
      .findApproved()
      .map((doc) => toDoctorWithAvailability(doc, this.slotRepo));

    results = results.filter((d) => {
      const matchesQ =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        d.clinicName.toLowerCase().includes(q);
      const matchesSpec = !spec || spec === 'all' || d.specialization === spec;
      const matchesLoc =
        !location ||
        d.locality.toLowerCase().includes(location) ||
        d.city.toLowerCase().includes(location) ||
        d.clinicAddress.toLowerCase().includes(location);

      let matchesFee = true;
      if (feeRange === 'under-700') {
        matchesFee = d.consultationFee !== null && d.consultationFee <= 700;
      } else if (feeRange === '700-1000') {
        matchesFee = d.consultationFee !== null && d.consultationFee >= 700 && d.consultationFee <= 1000;
      } else if (feeRange === 'above-1000') {
        matchesFee = d.consultationFee !== null && d.consultationFee > 1000;
      }

      let matchesDate = true;
      if (dateFilter === 'today') {
        matchesDate = d.availableSlots.some((s) => s.dateKey === '2026-12-03');
      } else if (dateFilter === 'tomorrow') {
        matchesDate = d.availableSlots.some((s) => s.dateKey === '2026-12-04');
      } else if (dateFilter === 'fri') {
        matchesDate = d.availableSlots.some((s) => s.dateKey === '2026-12-05');
      }

      return matchesQ && matchesSpec && matchesLoc && matchesFee && matchesDate;
    });

    results.sort((a, b) => {
      if (sortBy === 'fee-asc') {
        return (a.consultationFee ?? 99999) - (b.consultationFee ?? 99999);
      }
      if (sortBy === 'exp-desc') {
        return b.experienceYears - a.experienceYears;
      }
      const aDate = a.nextAvailableSlot?.dateKey || '9999-99-99';
      const bDate = b.nextAvailableSlot?.dateKey || '9999-99-99';
      if (aDate !== bDate) return aDate.localeCompare(bDate);
      return (a.nextAvailableSlot?.timeLabel || '').localeCompare(b.nextAvailableSlot?.timeLabel || '');
    });

    return results;
  }

  getApprovedDoctorById(id: string): DoctorWithAvailability {
    const doctor = this.doctorRepo.findById(id);
    if (!doctor) {
      throw new NotFoundError('Doctor profile not found.');
    }
    if (doctor.verificationStatus !== 'approved') {
      throw new NotFoundError(
        'This doctor profile is currently unavailable for public viewing or new bookings.',
        'DOCTOR_UNAVAILABLE',
        { unavailable: true }
      );
    }
    return toDoctorWithAvailability(doctor, this.slotRepo);
  }
}
