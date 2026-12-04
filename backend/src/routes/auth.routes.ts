import { Router, type RequestHandler } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { createRateLimiter } from '../middlewares/rateLimit.middleware';
import { validate } from '../middlewares/validate.middleware';
import type { UserRole } from '../models/types';
import {
  validateLogin,
  validateRegisterDoctor,
  validateRegisterPatient,
  validateUpdatePatientProfile,
} from '../validators/auth.validator';

export function createAuthRoutes(
  controller: AuthController,
  requireAuth: (roles?: UserRole[]) => RequestHandler
): Router {
  const router = Router();
  const authLimiter = createRateLimiter(60, 60_000);

  router.post('/auth/login', authLimiter, validate(validateLogin), controller.login);
  router.post('/auth/demo', authLimiter, controller.demoLogin);
  router.post(
    '/auth/register-patient',
    authLimiter,
    validate(validateRegisterPatient),
    controller.registerPatient
  );
  router.post(
    '/auth/register-doctor',
    authLimiter,
    validate(validateRegisterDoctor),
    controller.registerDoctor
  );
  router.post('/auth/logout', controller.logout);
  router.get('/auth/me', controller.me);
  router.patch(
    '/patient/profile',
    requireAuth(['patient']),
    validate(validateUpdatePatientProfile),
    controller.updatePatientProfile
  );

  return router;
}
