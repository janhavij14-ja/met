import type { Response } from 'express';
import type { AuthedRequest } from '../middlewares/auth.middleware';
import type { UserRole } from '../models/types';
import { AuthService } from '../services/auth.service';
import { UnauthorizedError } from '../utils/errors';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  login = (req: AuthedRequest, res: Response): void => {
    const { identifier, password, roleHint } = req.body as {
      identifier: string;
      password: string;
      roleHint?: UserRole;
    };
    const result = this.authService.login(identifier, password, roleHint);
    res.json(result);
  };

  demoLogin = (req: AuthedRequest, res: Response): void => {
    const { role } = req.body as { role?: UserRole };
    const result = this.authService.demoLogin(role);
    res.json(result);
  };

  registerPatient = (req: AuthedRequest, res: Response): void => {
    const { name, email, phone, password } = req.body as {
      name: string;
      email: string;
      phone: string;
      password: string;
    };
    const result = this.authService.registerPatient(name, email, phone, password);
    res.status(201).json(result);
  };

  registerDoctor = (req: AuthedRequest, res: Response): void => {
    const result = this.authService.registerDoctor(req.body);
    res.status(201).json(result);
  };

  logout = (req: AuthedRequest, res: Response): void => {
    this.authService.logout(req.authTokenJti);
    res.json({ ok: true });
  };

  me = (req: AuthedRequest, res: Response): void => {
    if (!req.authUser) {
      throw new UnauthorizedError('Not signed in');
    }
    const result = this.authService.getMe(req.authUser);
    res.json(result);
  };

  updatePatientProfile = (req: AuthedRequest, res: Response): void => {
    const { name, phone } = req.body as { name: string; phone: string };
    const user = this.authService.updatePatientProfile(req.authUser!, name, phone);
    res.json({ user });
  };
}
