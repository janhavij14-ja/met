import type { Request } from 'express';

export function validateCreateAppointment(req: Request): string | null {
  const { doctorId, slotId, attendeeName, patientPhone } = req.body as {
    doctorId?: string;
    slotId?: string;
    attendeeName?: string;
    patientPhone?: string;
  };
  if (!doctorId || !slotId || !attendeeName?.trim() || !patientPhone?.trim()) {
    return 'Doctor, slot, patient name, and mobile number are required.';
  }
  return null;
}

export function validateRescheduleAppointment(req: Request): string | null {
  const { newSlotId } = req.body as { newSlotId?: string };
  if (!newSlotId?.trim()) {
    return 'A replacement slot ID is required.';
  }
  return null;
}
