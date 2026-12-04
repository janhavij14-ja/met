import type { Response } from 'express';
import type { AuthedRequest } from '../middlewares/auth.middleware';
import type { AccountStatus, VerificationStatus } from '../models/types';
import { AdminService } from '../services/admin.service';

export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  getOverview = (_req: AuthedRequest, res: Response): void => {
    res.json(this.adminService.getOverview());
  };

  reviewDoctor = (req: AuthedRequest, res: Response): void => {
    const { decision, reason } = req.body as {
      decision: VerificationStatus;
      reason?: string;
    };
    const doctor = this.adminService.reviewDoctor(req.authUser!, req.params.id, decision, reason);
    res.json({ doctor });
  };

  createSpecialization = (req: AuthedRequest, res: Response): void => {
    const { name } = req.body as { name: string };
    const specialization = this.adminService.createSpecialization(req.authUser!, name);
    res.status(201).json({ specialization });
  };

  updateSpecialization = (req: AuthedRequest, res: Response): void => {
    const { active, name } = req.body as { active?: boolean; name?: string };
    const specialization = this.adminService.updateSpecialization(req.authUser!, req.params.id, {
      active,
      name,
    });
    res.json({ specialization });
  };

  updateUserStatus = (req: AuthedRequest, res: Response): void => {
    const { accountStatus, reason } = req.body as {
      accountStatus: AccountStatus;
      reason?: string;
    };
    const user = this.adminService.updateUserStatus(
      req.authUser!,
      req.params.id,
      accountStatus,
      reason
    );
    res.json({ user });
  };
}
