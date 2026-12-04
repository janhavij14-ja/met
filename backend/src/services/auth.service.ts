import { DEFAULT_WORKING_RULES } from '../config/seed';
import { TokenRevocationStore } from '../middlewares/auth.middleware';
import type { AuthSessionResponse, Doctor, StoredUser, User, UserRole } from '../models/types';
import { AuditRepository } from '../repositories/audit.repository';
import { DoctorRepository } from '../repositories/doctor.repository';
import { SlotRepository } from '../repositories/slot.repository';
import { sanitizeUser, UserRepository } from '../repositories/user.repository';
import { hashPassword, signAuthToken, verifyPassword } from '../utils/crypto';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../utils/errors';
import { makeId, nowIso } from '../utils/id';
import { generateDefaultSlotsForDoctor } from './slotGeneration.service';

export interface RegisterDoctorInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  specialization: string;
  qualifications: string;
  experienceYears: number;
  registrationNo: string;
  clinicName: string;
  clinicAddress?: string;
  locality?: string;
  consultationFee: number;
  confirmationModel?: string;
  verificationEvidence?: string;
  clinicalFocus?: string;
}

export class AuthService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly doctorRepo: DoctorRepository,
    private readonly slotRepo: SlotRepository,
    private readonly auditRepo: AuditRepository,
    private readonly revocationStore: TokenRevocationStore,
    private readonly sessionSecret: string,
    private readonly sessionTtlMs: number
  ) {}

  login(identifier: string, password: string, roleHint?: UserRole): AuthSessionResponse {
    const norm = identifier.trim().toLowerCase();
    const user = this.userRepo.findByIdentifier(norm);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      this.auditRepo.record(norm, 'system', 'login_failed', 'auth', norm, 'Invalid credentials submitted');
      this.userRepo.save();
      throw new UnauthorizedError('Invalid credentials. Please check your details and try again.');
    }

    if (roleHint && user.role !== roleHint) {
      throw new ForbiddenError(
        `This account is registered as ${user.role}. Please select the matching role tab.`
      );
    }

    if (user.accountStatus === 'suspended') {
      throw new ForbiddenError('Account is suspended. Please contact support.');
    }

    const token = signAuthToken(user.id, this.sessionTtlMs, this.sessionSecret);
    this.auditRepo.record(user.name, user.role, 'login_success', 'auth', user.id, 'Authenticated session started');
    this.userRepo.save();

    const doctor = user.doctorId ? this.doctorRepo.findById(user.doctorId) || null : null;
    return { token, user: sanitizeUser(user), doctor };
  }

  demoLogin(role?: UserRole): AuthSessionResponse {
    const targetEmail =
      role === 'doctor'
        ? 'ananya.deshmukh@sahyadriclinic.in'
        : role === 'admin'
        ? 'ops.admin@medislot.in'
        : 'siddharth.rao@domain.in';

    const user = this.userRepo.findByEmail(targetEmail);
    if (!user) {
      throw new NotFoundError('Demo user not configured.');
    }
    if (user.accountStatus === 'suspended') {
      throw new ForbiddenError('Account is suspended. Please contact support.');
    }

    const token = signAuthToken(user.id, this.sessionTtlMs, this.sessionSecret);
    this.auditRepo.record(user.name, user.role, 'demo_login', 'auth', user.id, `Signed in as ${user.role}`);
    this.userRepo.save();

    const doctor = user.doctorId ? this.doctorRepo.findById(user.doctorId) || null : null;
    return { token, user: sanitizeUser(user), doctor };
  }

  registerPatient(name: string, email: string, phone: string, password: string): AuthSessionResponse {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (this.userRepo.existsByEmailOrPhone(cleanEmail, cleanPhone)) {
      throw new ConflictError('An account with this email or mobile number already exists.');
    }

    const newUser: StoredUser = {
      id: makeId('usr'),
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      role: 'patient',
      accountStatus: 'active',
      createdAt: nowIso(),
      passwordHash: hashPassword(password),
    };

    this.userRepo.create(newUser);
    const token = signAuthToken(newUser.id, this.sessionTtlMs, this.sessionSecret);
    this.auditRepo.record(newUser.name, 'patient', 'account_registered', 'user', newUser.id, 'Patient account created');
    this.userRepo.save();

    return { token, user: sanitizeUser(newUser), doctor: null };
  }

  registerDoctor(input: RegisterDoctorInput): AuthSessionResponse {
    const cleanName = input.name.trim();
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanPhone = input.phone.trim();
    const cleanSpec = input.specialization.trim();
    const cleanQual = input.qualifications.trim();
    const cleanReg = input.registrationNo.trim();
    const cleanClinic = input.clinicName.trim();
    const cleanAddr = (input.clinicAddress || '').trim();
    const cleanLocality = (input.locality || '').trim() || 'Indiranagar, Bengaluru';

    if (this.userRepo.findByEmail(cleanEmail)) {
      throw new ConflictError('A user with this email address already exists.');
    }

    const docId = makeId('doc');
    const userId = makeId('usr');
    const tenantId = makeId('tenant');

    const newUser: StoredUser = {
      id: userId,
      name: cleanName.startsWith('Dr.') ? cleanName : `Dr. ${cleanName}`,
      email: cleanEmail,
      phone: cleanPhone,
      role: 'doctor',
      accountStatus: 'active',
      doctorId: docId,
      createdAt: nowIso(),
      passwordHash: hashPassword(input.password),
    };

    const newDoctor: Doctor = {
      id: docId,
      userId,
      tenantId,
      name: newUser.name,
      avatarUrl: '',
      specialization: cleanSpec,
      qualifications: cleanQual,
      roleTitle: `Consultant ${cleanSpec}`,
      experienceYears: Number(input.experienceYears),
      registrationNo: cleanReg,
      consultationFee: Number(input.consultationFee),
      slotDurationMinutes: 20,
      languages: ['English', 'Hindi', 'Kannada'],
      clinicName: cleanClinic,
      clinicAddress: cleanAddr || `${cleanClinic}, ${cleanLocality}`,
      locality: cleanLocality,
      city: 'Bengaluru',
      clinicHoursSummary: 'Mon – Sat · 09:30 AM – 01:00 PM, 04:00 PM – 07:30 PM IST',
      clinicalFocus:
        (input.clinicalFocus || '').trim() ||
        `${cleanSpec} consultations and preventive care at ${cleanClinic}.`,
      verificationStatus: 'pending_review',
      verificationEvidence: (input.verificationEvidence || '').trim() || `${cleanReg}_Document.pdf`,
      confirmationModel: input.confirmationModel === 'approval' ? 'approval' : 'instant',
      submittedAt: nowIso(),
      workingRules: JSON.parse(JSON.stringify(DEFAULT_WORKING_RULES)),
    };

    this.userRepo.create(newUser);
    this.doctorRepo.create(newDoctor);
    generateDefaultSlotsForDoctor(newDoctor, this.slotRepo);

    const token = signAuthToken(newUser.id, this.sessionTtlMs, this.sessionSecret);
    this.auditRepo.record(
      newUser.name,
      'doctor',
      'doctor_application_submitted',
      'doctor_profile',
      docId,
      `Submitted profile for ${cleanSpec} verification (${cleanReg})`
    );
    this.userRepo.save();

    return { token, user: sanitizeUser(newUser), doctor: newDoctor };
  }

  logout(jti?: string): void {
    if (jti) {
      this.revocationStore.revoke(jti);
    }
  }

  getMe(user: StoredUser): { user: User; doctor: Doctor | null } {
    const doctor = user.doctorId ? this.doctorRepo.findById(user.doctorId) || null : null;
    return { user: sanitizeUser(user), doctor };
  }

  updatePatientProfile(user: StoredUser, name: string, phone: string): User {
    user.name = name.trim();
    user.phone = phone.trim();
    this.auditRepo.record(user.name, 'patient', 'profile_updated', 'user', user.id, 'Updated patient contact details');
    this.userRepo.save();
    return sanitizeUser(user);
  }
}
