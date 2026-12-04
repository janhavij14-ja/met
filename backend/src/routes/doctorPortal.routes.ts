import { Router, type RequestHandler } from 'express';
import { DoctorPortalController } from '../controllers/doctorPortal.controller';
import { validate } from '../middlewares/validate.middleware';
import type { UserRole } from '../models/types';
import {
  validateAddSlot,
  validateCloseDate,
  validateDoctorTransition,
  validateToggleSlot,
} from '../validators/doctor.validator';

export function createDoctorPortalRoutes(
  controller: DoctorPortalController,
  requireAuth: (roles?: UserRole[]) => RequestHandler
): Router {
  const router = Router();

  router.get('/doctor/portal', requireAuth(['doctor']), controller.getPortal);
  router.post(
    '/doctor/appointments/:id/transition',
    requireAuth(['doctor']),
    validate(validateDoctorTransition),
    controller.transitionAppointment
  );
  router.put('/doctor/schedule', requireAuth(['doctor']), controller.updateSchedule);
  router.post(
    '/doctor/slots/toggle-block',
    requireAuth(['doctor']),
    validate(validateToggleSlot),
    controller.toggleSlotBlock
  );
  router.post(
    '/doctor/slots/add',
    requireAuth(['doctor']),
    validate(validateAddSlot),
    controller.addSlot
  );
  router.post(
    '/doctor/slots/close-date',
    requireAuth(['doctor']),
    validate(validateCloseDate),
    controller.closeDate
  );

  return router;
}
