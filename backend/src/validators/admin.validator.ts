import type { Request } from 'express';

export function validateDoctorReview(req: Request): string | null {
  const { decision, reason } = req.body as { decision?: string; reason?: string };
  if (!decision || !['approved', 'rejected', 'suspended', 'pending_review'].includes(decision)) {
    return 'Invalid verification decision.';
  }
  if ((decision === 'rejected' || decision === 'suspended') && !reason?.trim()) {
    return 'A reason is required when rejecting or suspending a doctor profile.';
  }
  return null;
}

export function validateCreateSpecialization(req: Request): string | null {
  const { name } = req.body as { name?: string };
  if (!(name || '').trim()) {
    return 'Specialization name cannot be empty.';
  }
  return null;
}

export function validateUpdateUserStatus(req: Request): string | null {
  const { accountStatus } = req.body as { accountStatus?: string };
  if (accountStatus !== 'active' && accountStatus !== 'suspended') {
    return 'Invalid account status.';
  }
  return null;
}
