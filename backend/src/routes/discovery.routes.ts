import { Router } from 'express';
import { DiscoveryController } from '../controllers/discovery.controller';

export function createDiscoveryRoutes(controller: DiscoveryController): Router {
  const router = Router();

  router.get('/specializations', controller.listSpecializations);
  router.get('/doctors', controller.searchDoctors);
  router.get('/doctors/:id', controller.getDoctorById);

  return router;
}
