import type { Request } from 'express';

export function validateDoctorTransition(req: Request): string | null {
  const { action } = req.body as { action?: string };
  if (!action || !['accept', 'reject', 'complete', 'cancel'].includes(action)) {
    return 'Invalid appointment transition action.';
  }
  return null;
}

export function validateAddSlot(req: Request): string | null {
  const { dateKey, timeLabel } = req.body as { dateKey?: string; timeLabel?: string };
  if (!dateKey || !(timeLabel || '').trim()) {
    return 'Date and time label are required.';
  }
  return null;
}

export function validateCloseDate(req: Request): string | null {
  const { dateKey } = req.body as { dateKey?: string };
  if (!dateKey?.trim()) {
    return 'Valid date required.';
  }
  return null;
}

export function validateToggleSlot(req: Request): string | null {
  const { slotId } = req.body as { slotId?: string };
  if (!slotId?.trim()) {
    return 'Slot ID is required.';
  }
  return null;
}
