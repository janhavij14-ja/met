import express, { type Express } from 'express';
import { JsonStore } from './config/database';
import { getEnvConfig } from './config/env';
import { AdminController } from './controllers/admin.controller';
import { AppointmentController } from './controllers/appointment.controller';
import { AuthController } from './controllers/auth.controller';
import { DiscoveryController } from './controllers/discovery.controller';
import { DoctorPortalController } from './controllers/doctorPortal.controller';
import { createAuthMiddleware, TokenRevocationStore } from './middlewares/auth.middleware';
import { errorHandler } from './middlewares/errorHandler.middleware';
import { requestLogger } from './middlewares/requestLogger.middleware';
import { corsMiddleware, securityHeaders } from './middlewares/security.middleware';
import { AppointmentRepository } from './repositories/appointment.repository';
import { AuditRepository } from './repositories/audit.repository';
import { DoctorRepository } from './repositories/doctor.repository';
import { NotificationRepository } from './repositories/notification.repository';
import { SlotRepository } from './repositories/slot.repository';
import { SpecializationRepository } from './repositories/specialization.repository';
import { UserRepository } from './repositories/user.repository';
import { createAdminRoutes } from './routes/admin.routes';
import { createAppointmentRoutes } from './routes/appointment.routes';
import { createAuthRoutes } from './routes/auth.routes';
import { createDiscoveryRoutes } from './routes/discovery.routes';
import { createDoctorPortalRoutes } from './routes/doctorPortal.routes';
import { AdminService } from './services/admin.service';
import { AppointmentService } from './services/appointment.service';
import { AuthService } from './services/auth.service';
import { DiscoveryService } from './services/discovery.service';
import { DoctorPortalService } from './services/doctorPortal.service';

export interface ApiAppOptions {
  dataDir?: string;
  dbFile?: string;
  sessionSecret?: string;
}

export function createApiApp(options: ApiAppOptions = {}): { app: Express; store: JsonStore } {
  const cfg = getEnvConfig();
  const sessionSecret = options.sessionSecret ?? cfg.sessionSecret;
  const store = new JsonStore(options.dataDir, options.dbFile);

  const userRepo = new UserRepository(store);
  const doctorRepo = new DoctorRepository(store);
  const slotRepo = new SlotRepository(store);
  const appointmentRepo = new AppointmentRepository(store);
  const specializationRepo = new SpecializationRepository(store);
  const auditRepo = new AuditRepository(store);
  const notificationRepo = new NotificationRepository(store);
  const revocationStore = new TokenRevocationStore();

  const { authenticateOptional, requireAuth } = createAuthMiddleware(
    userRepo,
    auditRepo,
    revocationStore,
    sessionSecret
  );

  const authService = new AuthService(
    userRepo,
    doctorRepo,
    slotRepo,
    auditRepo,
    revocationStore,
    sessionSecret,
    cfg.sessionTtlMs
  );
  const discoveryService = new DiscoveryService(specializationRepo, doctorRepo, slotRepo);
  const appointmentService = new AppointmentService(
    appointmentRepo,
    doctorRepo,
    slotRepo,
    notificationRepo,
    auditRepo
  );
  const doctorPortalService = new DoctorPortalService(
    doctorRepo,
    appointmentRepo,
    slotRepo,
    notificationRepo,
    auditRepo
  );
  const adminService = new AdminService(
    doctorRepo,
    specializationRepo,
    appointmentRepo,
    userRepo,
    slotRepo,
    notificationRepo,
    auditRepo
  );

  const app = express();
  app.use(securityHeaders);
  app.use(corsMiddleware(cfg.allowedOrigins));
  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger);
  app.use(authenticateOptional);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timeZone: 'Asia/Kolkata' });
  });

  app.use('/api', createAuthRoutes(new AuthController(authService), requireAuth));
  app.use('/api', createDiscoveryRoutes(new DiscoveryController(discoveryService)));
  app.use('/api', createAppointmentRoutes(new AppointmentController(appointmentService), requireAuth));
  app.use('/api', createDoctorPortalRoutes(new DoctorPortalController(doctorPortalService), requireAuth));
  app.use('/api', createAdminRoutes(new AdminController(adminService), requireAuth));

  app.use('/api', (_req, res) => {
    res.status(404).json({
      success: false,
      error: 'API endpoint not found.',
      message: 'API endpoint not found.',
      code: 'NOT_FOUND',
    });
  });

  app.use(errorHandler);

  return { app, store };
}
