import type { Request } from 'express';

export function validateLogin(req: Request): string | null {
  const { identifier, password } = req.body as { identifier?: string; password?: string };
  if (!(identifier || '').trim() || !password) {
    return 'Please provide both your email/phone and password.';
  }
  return null;
}

export function validateRegisterPatient(req: Request): string | null {
  const { name, email, phone, password } = req.body as {
    name?: string;
    email?: string;
    phone?: string;
    password?: string;
  };
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').trim();
  if (!cleanName || !cleanEmail || !cleanEmail.includes('@') || !cleanPhone || !password || password.length < 6) {
    return 'Please enter a valid full name, email address, mobile number, and password (min 6 characters).';
  }
  return null;
}

export function validateRegisterDoctor(req: Request): string | null {
  const body = req.body as Record<string, unknown>;
  const cleanName = String(body.name || '').trim();
  const cleanEmail = String(body.email || '').trim().toLowerCase();
  const cleanPhone = String(body.phone || '').trim();
  const cleanPwd = String(body.password || '');
  const cleanSpec = String(body.specialization || '').trim();
  const cleanQual = String(body.qualifications || '').trim();
  const cleanReg = String(body.registrationNo || '').trim();
  const cleanClinic = String(body.clinicName || '').trim();
  const feeNum = Number(body.consultationFee);
  const expNum = Number(body.experienceYears);

  if (
    !cleanName ||
    !cleanEmail.includes('@') ||
    !cleanPhone ||
    cleanPwd.length < 6 ||
    !cleanSpec ||
    !cleanQual ||
    !cleanReg ||
    !cleanClinic ||
    Number.isNaN(feeNum) ||
    feeNum <= 0 ||
    Number.isNaN(expNum)
  ) {
    return 'All professional, clinic, registration, and fee fields are required for doctor onboarding.';
  }
  return null;
}

export function validateUpdatePatientProfile(req: Request): string | null {
  const { name, phone } = req.body as { name?: string; phone?: string };
  if (!(name || '').trim() || !(phone || '').trim()) {
    return 'Name and mobile number are required.';
  }
  return null;
}
