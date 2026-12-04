import { Router, type RequestHandler } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { validate } from '../middlewares/validate.middleware';
import type { UserRole } from '../models/types';
import {
  validateCreateSpecialization,
  validateDoctorReview,
  validateUpdateUserStatus,
} from '../validators/admin.validator';

export function createAdminRoutes(
  controller: AdminController,
  requireAuth: (roles?: UserRole[]) => RequestHandler
): Router {
  const router = Router();

  router.get('/admin/overview', requireAuth(['admin']), controller.getOverview);
  router.post(
    '/admin/doctors/:id/review',
    requireAuth(['admin']),
    validate(validateDoctorReview),
    controller.reviewDoctor
  );
  router.post(
    '/admin/specializations',
    requireAuth(['admin']),
    validate(validateCreateSpecialization),
    controller.createSpecialization
  );
  router.patch(
    '/admin/specializations/:id',
    requireAuth(['admin']),
    controller.updateSpecialization
  );
  router.post(
    '/admin/users/:id/status',
    requireAuth(['admin']),
    validate(validateUpdateUserStatus),
    controller.updateUserStatus
  );

  return router;
}
