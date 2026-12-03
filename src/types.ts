export type UserRole = 'patient' | 'doctor' | 'admin';

export type AccountStatus = 'active' | 'suspended';

export type VerificationStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type BookingConfirmationModel = 'instant' | 'approval';

export type SlotState = 'available' | 'booked' | 'blocked';

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  accountStatus: AccountStatus;
  doctorId?: string;
  createdAt: string;
}

export interface Specialization {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
}

export interface SessionWindow {
  label: string;
  start: string;
  end: string;
}

export interface WorkingRule {
  groupLabel: string;
  enabled: boolean;
  sessions: SessionWindow[];
}

export interface Doctor {
  id: string;
  userId: string;
  tenantId: string;
  name: string;
  avatarUrl: string;
  specialization: string;
  qualifications: string;
  roleTitle: string;
  experienceYears: number;
  registrationNo: string;
  consultationFee: number | null;
  slotDurationMinutes: number;
  languages: string[];
  clinicName: string;
  clinicAddress: string;
  locality: string;
  city: string;
  clinicHoursSummary: string;
  clinicalFocus: string;
  verificationStatus: VerificationStatus;
  verificationEvidence: string;
  rejectionReason?: string;
  confirmationModel: BookingConfirmationModel;
  submittedAt: string;
  workingRules: WorkingRule[];
}

export interface AvailabilitySlot {
  id: string;
  tenantId: string;
  doctorId: string;
  dateKey: string;
  dateLabel: string;
  sessionLabel: string;
  timeLabel: string;
  state: SlotState;
  appointmentId?: string;
}

export interface AppointmentStatusEvent {
  id: string;
  actorName: string;
  actorRole: UserRole | 'system';
  priorState: AppointmentStatus | 'none';
  newState: AppointmentStatus;
  timestamp: string;
  reason?: string;
}

export interface Appointment {
  id: string;
  reference: string;
  tenantId: string;
  patientUserId: string;
  accountHolderName: string;
  attendeeName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  doctorAvatarUrl: string;
  specialization: string;
  clinicName: string;
  locality: string;
  slotId: string;
  dateKey: string;
  dateLabel: string;
  timeLabel: string;
  consultationFee: number | null;
  status: AppointmentStatus;
  confirmationModel: BookingConfirmationModel;
  visitReason?: string;
  cancellationNote?: string;
  flaggedClosure?: boolean;
  idempotencyKey?: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: AppointmentStatusEvent[];
}

export interface NotificationRecord {
  id: string;
  recipientName: string;
  recipientRole: UserRole;
  channel: 'email';
  template: string;
  appointmentRef?: string;
  summary: string;
  deliveryState: 'provider_accepted' | 'sent' | 'queued';
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  correlationId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  resourceType: string;
  resourceId: string;
  summary: string;
  reason?: string;
  timestamp: string;
}

export interface DoctorWithAvailability extends Doctor {
  availableSlots: AvailabilitySlot[];
  nextAvailableSlot: AvailabilitySlot | null;
}

export interface AuthSessionResponse {
  token: string;
  user: User;
  doctor?: Doctor | null;
}
