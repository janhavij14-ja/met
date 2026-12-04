import type { Appointment, AppointmentStatus, StoredUser } from '../models/types';
import { AppointmentRepository } from '../repositories/appointment.repository';
import { AuditRepository } from '../repositories/audit.repository';
import { DoctorRepository } from '../repositories/doctor.repository';
import { NotificationRepository } from '../repositories/notification.repository';
import { SlotRepository } from '../repositories/slot.repository';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { makeId, makeRef, nowIso } from '../utils/id';

export interface CreateAppointmentInput {
  doctorId: string;
  slotId: string;
  attendeeName: string;
  patientPhone: string;
  visitReason?: string;
  idempotencyKey?: string;
}

export class AppointmentService {
  constructor(
    private readonly appointmentRepo: AppointmentRepository,
    private readonly doctorRepo: DoctorRepository,
    private readonly slotRepo: SlotRepository,
    private readonly notificationRepo: NotificationRepository,
    private readonly auditRepo: AuditRepository
  ) {}

  listMine(user: StoredUser): Appointment[] {
    return this.appointmentRepo.findByPatientId(user.id);
  }

  create(
    user: StoredUser,
    input: CreateAppointmentInput
  ): { appointment: Appointment; idempotentHit: boolean } {
    if (input.idempotencyKey) {
      const existing = this.appointmentRepo.findByIdempotencyKey(input.idempotencyKey, user.id);
      if (existing) {
        return { appointment: existing, idempotentHit: true };
      }
    }

    const doctor = this.doctorRepo.findById(input.doctorId);
    if (!doctor || doctor.verificationStatus !== 'approved') {
      throw new NotFoundError('Doctor is not available for booking.');
    }

    const slot = this.slotRepo.findByIdAndDoctor(input.slotId, doctor.id);
    if (!slot || slot.state !== 'available') {
      const alternatives = this.slotRepo
        .findByDoctorId(doctor.id)
        .filter((s) => s.state === 'available')
        .slice(0, 6);
      throw new ConflictError(
        'This slot is no longer available. Please choose another open slot.',
        'SLOT_UNAVAILABLE',
        { alternatives }
      );
    }

    const appointmentId = makeId('appt');
    const reference = makeRef();
    const initialStatus: AppointmentStatus =
      doctor.confirmationModel === 'instant' ? 'confirmed' : 'pending';
    const ts = nowIso();

    slot.state = 'booked';
    slot.appointmentId = appointmentId;

    const appointment: Appointment = {
      id: appointmentId,
      reference,
      tenantId: doctor.tenantId,
      patientUserId: user.id,
      accountHolderName: user.name,
      attendeeName: input.attendeeName.trim(),
      patientPhone: input.patientPhone.trim(),
      doctorId: doctor.id,
      doctorName: doctor.name,
      doctorAvatarUrl: doctor.avatarUrl,
      specialization: doctor.specialization,
      clinicName: `${doctor.clinicName}, ${doctor.locality.split(',')[0]}`,
      locality: doctor.locality,
      slotId: slot.id,
      dateKey: slot.dateKey,
      dateLabel: slot.dateLabel,
      timeLabel: slot.timeLabel,
      consultationFee: doctor.consultationFee,
      status: initialStatus,
      confirmationModel: doctor.confirmationModel,
      visitReason: input.visitReason?.trim() || undefined,
      idempotencyKey: input.idempotencyKey,
      createdAt: ts,
      updatedAt: ts,
      statusHistory: [
        {
          id: makeId('evt'),
          actorName: user.name,
          actorRole: user.role,
          priorState: 'none',
          newState: initialStatus,
          timestamp: ts,
          reason:
            initialStatus === 'confirmed'
              ? 'Instant confirmation booking created'
              : 'Booking request submitted for doctor acceptance',
        },
      ],
    };

    this.appointmentRepo.create(appointment);
    this.notificationRepo.queue(
      user.name,
      'patient',
      initialStatus === 'confirmed' ? 'booking_confirmed' : 'booking_pending',
      `${initialStatus === 'confirmed' ? 'Confirmed' : 'Pending request'}: ${doctor.name} on ${slot.dateLabel} at ${slot.timeLabel} IST`,
      reference
    );
    this.auditRepo.record(
      user.name,
      user.role,
      'appointment_created',
      'appointment',
      reference,
      `Booked ${slot.dateLabel} ${slot.timeLabel} IST with ${doctor.name} (${initialStatus})`
    );
    this.appointmentRepo.save();

    return { appointment, idempotentHit: false };
  }

  cancel(user: StoredUser, appointmentId: string, reason?: string): Appointment {
    const appt = this.appointmentRepo.findById(appointmentId);
    if (!appt) {
      throw new NotFoundError('Appointment not found.');
    }

    const isOwnerPatient = appt.patientUserId === user.id;
    const isAssignedDoctor = user.role === 'doctor' && user.doctorId === appt.doctorId;
    const isAdmin = user.role === 'admin';

    if (!isOwnerPatient && !isAssignedDoctor && !isAdmin) {
      throw new ForbiddenError('You are not authorized to cancel this appointment.');
    }

    if (appt.status === 'completed' || appt.status === 'cancelled' || appt.status === 'rejected') {
      throw new ConflictError(`Cannot cancel an appointment that is already ${appt.status}.`);
    }

    const priorState = appt.status;
    appt.status = 'cancelled';
    appt.cancellationNote =
      reason?.trim() ||
      (user.role === 'patient'
        ? 'Cancelled by patient'
        : user.role === 'doctor'
        ? 'Cancelled by doctor'
        : 'Cancelled by admin');
    appt.updatedAt = nowIso();
    appt.statusHistory.push({
      id: makeId('evt'),
      actorName: user.name,
      actorRole: user.role,
      priorState,
      newState: 'cancelled',
      timestamp: appt.updatedAt,
      reason: appt.cancellationNote,
    });

    const slot = this.slotRepo.findById(appt.slotId);
    if (slot && slot.appointmentId === appt.id) {
      slot.state = 'available';
      slot.appointmentId = undefined;
    }

    this.notificationRepo.queue(
      appt.accountHolderName,
      'patient',
      'appointment_cancelled',
      `Appointment ${appt.reference} (${appt.dateLabel} ${appt.timeLabel}) was cancelled.`,
      appt.reference
    );
    this.auditRepo.record(
      user.name,
      user.role,
      'appointment_cancelled',
      'appointment',
      appt.reference,
      appt.cancellationNote
    );
    this.appointmentRepo.save();

    return appt;
  }

  reschedule(user: StoredUser, appointmentId: string, newSlotId: string): Appointment {
    const appt = this.appointmentRepo.findById(appointmentId);
    if (!appt) {
      throw new NotFoundError('Appointment not found.');
    }
    if (user.role !== 'admin' && appt.patientUserId !== user.id) {
      throw new ForbiddenError('You are not authorized to reschedule this appointment.');
    }
    if (appt.status !== 'confirmed' && appt.status !== 'pending') {
      throw new ConflictError('Only upcoming confirmed or pending appointments can be rescheduled.');
    }

    const newSlot = this.slotRepo.findByIdAndDoctor(newSlotId, appt.doctorId);
    if (!newSlot || newSlot.state !== 'available') {
      throw new ConflictError('Selected replacement slot is no longer available.');
    }

    const oldSlot = this.slotRepo.findById(appt.slotId);
    const oldSummary = `${appt.dateLabel} · ${appt.timeLabel}`;

    newSlot.state = 'booked';
    newSlot.appointmentId = appt.id;
    if (oldSlot && oldSlot.appointmentId === appt.id) {
      oldSlot.state = 'available';
      oldSlot.appointmentId = undefined;
    }

    const priorState = appt.status;
    appt.slotId = newSlot.id;
    appt.dateKey = newSlot.dateKey;
    appt.dateLabel = newSlot.dateLabel;
    appt.timeLabel = newSlot.timeLabel;
    appt.flaggedClosure = false;
    appt.updatedAt = nowIso();
    appt.statusHistory.push({
      id: makeId('evt'),
      actorName: user.name,
      actorRole: user.role,
      priorState,
      newState: appt.status,
      timestamp: appt.updatedAt,
      reason: `Rescheduled from ${oldSummary} to ${newSlot.dateLabel} · ${newSlot.timeLabel}`,
    });

    this.notificationRepo.queue(
      appt.accountHolderName,
      'patient',
      'appointment_rescheduled',
      `Appointment ${appt.reference} moved to ${newSlot.dateLabel} at ${newSlot.timeLabel} IST.`,
      appt.reference
    );
    this.auditRepo.record(
      user.name,
      user.role,
      'appointment_rescheduled',
      'appointment',
      appt.reference,
      `Moved from ${oldSummary} to ${newSlot.dateLabel} ${newSlot.timeLabel}`
    );
    this.appointmentRepo.save();

    return appt;
  }
}
