import type {
  Appointment,
  AppointmentStatus,
  AvailabilitySlot,
  Doctor,
  StoredUser,
  WorkingRule,
} from '../models/types';
import { AppointmentRepository } from '../repositories/appointment.repository';
import { AuditRepository } from '../repositories/audit.repository';
import { DoctorRepository } from '../repositories/doctor.repository';
import { NotificationRepository } from '../repositories/notification.repository';
import { SlotRepository } from '../repositories/slot.repository';
import { ConflictError, NotFoundError } from '../utils/errors';
import { makeId, nowIso } from '../utils/id';

export class DoctorPortalService {
  constructor(
    private readonly doctorRepo: DoctorRepository,
    private readonly appointmentRepo: AppointmentRepository,
    private readonly slotRepo: SlotRepository,
    private readonly notificationRepo: NotificationRepository,
    private readonly auditRepo: AuditRepository
  ) {}

  private getLinkedDoctor(user: StoredUser): Doctor {
    const doctor = user.doctorId ? this.doctorRepo.findById(user.doctorId) : undefined;
    if (!doctor) {
      throw new NotFoundError('Doctor profile not linked to this account.');
    }
    return doctor;
  }

  getPortal(user: StoredUser) {
    const doctor = this.getLinkedDoctor(user);
    return {
      doctor,
      appointments: this.appointmentRepo.findByDoctorId(doctor.id),
      slots: this.slotRepo.findByDoctorId(doctor.id),
      closedDates: this.slotRepo.getClosedDates(doctor.id),
    };
  }

  transitionAppointment(
    user: StoredUser,
    appointmentId: string,
    action: 'accept' | 'reject' | 'complete' | 'cancel',
    reason?: string
  ): Appointment {
    const doctor = this.getLinkedDoctor(user);
    const appt = this.appointmentRepo.findByIdAndDoctor(appointmentId, doctor.id);
    if (!appt) {
      throw new NotFoundError('Appointment not found in your queue.');
    }

    const priorState = appt.status;
    let nextState: AppointmentStatus | null = null;
    if (action === 'accept' && priorState === 'pending') nextState = 'confirmed';
    if (action === 'reject' && priorState === 'pending') nextState = 'rejected';
    if (action === 'complete' && priorState === 'confirmed') nextState = 'completed';
    if (action === 'cancel' && (priorState === 'pending' || priorState === 'confirmed')) {
      nextState = 'cancelled';
    }

    if (!nextState) {
      throw new ConflictError(
        `Invalid transition: cannot ${action} an appointment currently in '${priorState}' state.`
      );
    }

    appt.status = nextState;
    appt.updatedAt = nowIso();
    if (nextState === 'rejected' || nextState === 'cancelled') {
      appt.cancellationNote =
        reason?.trim() || `${nextState === 'rejected' ? 'Rejected' : 'Cancelled'} by doctor`;
      const slot = this.slotRepo.findById(appt.slotId);
      if (slot && slot.appointmentId === appt.id) {
        slot.state = 'available';
        slot.appointmentId = undefined;
      }
    }

    appt.statusHistory.push({
      id: makeId('evt'),
      actorName: doctor.name,
      actorRole: 'doctor',
      priorState,
      newState: nextState,
      timestamp: appt.updatedAt,
      reason: reason?.trim() || `Updated by ${doctor.name}`,
    });

    this.notificationRepo.queue(
      appt.accountHolderName,
      'patient',
      `appointment_${nextState}`,
      `Your appointment ${appt.reference} with ${doctor.name} is now ${nextState}.`,
      appt.reference
    );
    this.auditRepo.record(
      doctor.name,
      'doctor',
      'appointment_status_changed',
      'appointment',
      appt.reference,
      `${priorState} -> ${nextState}`,
      reason?.trim()
    );
    this.appointmentRepo.save();

    return appt;
  }

  updateSchedule(
    user: StoredUser,
    input: {
      slotDurationMinutes?: number;
      workingRules?: WorkingRule[];
      confirmationModel?: 'instant' | 'approval';
    }
  ): Doctor {
    const doctor = this.getLinkedDoctor(user);
    if (input.slotDurationMinutes && [15, 20, 30].includes(input.slotDurationMinutes)) {
      doctor.slotDurationMinutes = input.slotDurationMinutes;
    }
    if (Array.isArray(input.workingRules)) {
      doctor.workingRules = input.workingRules;
    }
    if (input.confirmationModel === 'instant' || input.confirmationModel === 'approval') {
      doctor.confirmationModel = input.confirmationModel;
    }

    this.auditRepo.record(
      doctor.name,
      'doctor',
      'schedule_published',
      'schedule',
      doctor.id,
      `Published working rules (${doctor.slotDurationMinutes} min slots, ${doctor.confirmationModel} model)`
    );
    this.doctorRepo.save();

    return doctor;
  }

  toggleSlotBlock(user: StoredUser, slotId: string): AvailabilitySlot {
    const doctor = this.getLinkedDoctor(user);
    const slot = this.slotRepo.findByIdAndDoctor(slotId, doctor.id);
    if (!slot) {
      throw new NotFoundError('Slot not found.');
    }
    if (slot.state === 'booked') {
      throw new ConflictError(
        'Booked slots are protected and cannot be blocked without resolving the active appointment first.'
      );
    }

    const prev = slot.state;
    slot.state = slot.state === 'available' ? 'blocked' : 'available';
    this.auditRepo.record(
      doctor.name,
      'doctor',
      'slot_state_toggled',
      'slot',
      slot.id,
      `${slot.dateLabel} ${slot.timeLabel}: ${prev} -> ${slot.state}`
    );
    this.slotRepo.save();

    return slot;
  }

  addSlot(
    user: StoredUser,
    dateKey: string,
    timeLabel: string,
    sessionLabel?: string
  ): AvailabilitySlot {
    const doctor = this.getLinkedDoctor(user);
    const cleanTime = timeLabel.trim();

    if (this.slotRepo.existsForDoctorAt(doctor.id, dateKey, cleanTime)) {
      throw new ConflictError('A slot at this exact date and time already exists.');
    }

    const dateLabelMap: Record<string, string> = {
      '2026-12-03': 'Today, 3 Dec',
      '2026-12-04': 'Tomorrow, 4 Dec',
      '2026-12-05': 'Fri, 5 Dec',
    };

    const newSlot: AvailabilitySlot = {
      id: makeId('slot'),
      tenantId: doctor.tenantId,
      doctorId: doctor.id,
      dateKey,
      dateLabel: dateLabelMap[dateKey] || dateKey,
      sessionLabel: sessionLabel || 'Evening clinic (04:00 PM – 07:30 PM)',
      timeLabel: cleanTime,
      state: 'available',
    };

    this.slotRepo.create(newSlot);
    this.auditRepo.record(
      doctor.name,
      'doctor',
      'slot_added',
      'slot',
      newSlot.id,
      `Added open slot ${newSlot.dateLabel} ${cleanTime}`
    );
    this.slotRepo.save();

    return newSlot;
  }

  closeDate(user: StoredUser, dateKey: string) {
    const doctor = this.getLinkedDoctor(user);
    const affectedSlots = this.slotRepo
      .findByDoctorId(doctor.id)
      .filter((s) => s.dateKey === dateKey);

    let blockedCount = 0;
    let flaggedCount = 0;

    for (const s of affectedSlots) {
      if (s.state === 'available') {
        s.state = 'blocked';
        blockedCount++;
      } else if (s.state === 'booked' && s.appointmentId) {
        const appt = this.appointmentRepo.findById(s.appointmentId);
        if (appt && (appt.status === 'confirmed' || appt.status === 'pending')) {
          appt.flaggedClosure = true;
          flaggedCount++;
        }
      }
    }

    const closedDates = this.slotRepo.addClosedDate(doctor.id, dateKey);
    this.auditRepo.record(
      doctor.name,
      'doctor',
      'clinic_date_closed',
      'schedule',
      `${doctor.id}:${dateKey}`,
      `Marked ${dateKey} closed (${blockedCount} unbooked slots blocked, ${flaggedCount} active bookings flagged)`
    );
    this.slotRepo.save();

    return { blockedCount, flaggedCount, closedDates };
  }
}
