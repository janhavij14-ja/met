import { Router, type RequestHandler } from 'express';
import { AppointmentController } from '../controllers/appointment.controller';
import { validate } from '../middlewares/validate.middleware';
import type { UserRole } from '../models/types';
import {
  validateCreateAppointment,
  validateRescheduleAppointment,
} from '../validators/appointment.validator';

export function createAppointmentRoutes(
  controller: AppointmentController,
  requireAuth: (roles?: UserRole[]) => RequestHandler
): Router {
  const router = Router();

  router.get(
    '/appointments/mine',
    requireAuth(['patient', 'doctor', 'admin']),
    controller.listMine
  );
  router.post(
    '/appointments',
    requireAuth(['patient', 'doctor', 'admin']),
    validate(validateCreateAppointment),
    controller.create
  );
  router.post(
    '/appointments/:id/cancel',
    requireAuth(['patient', 'doctor', 'admin']),
    controller.cancel
  );
  router.post(
    '/appointments/:id/reschedule',
    requireAuth(['patient', 'admin']),
    validate(validateRescheduleAppointment),
    controller.reschedule
  );

  return router;
}
