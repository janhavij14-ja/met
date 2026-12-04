import type { Response } from 'express';
import type { AuthedRequest } from '../middlewares/auth.middleware';
import type { WorkingRule } from '../models/types';
import { DoctorPortalService } from '../services/doctorPortal.service';

export class DoctorPortalController {
  constructor(private readonly doctorPortalService: DoctorPortalService) {}

  getPortal = (req: AuthedRequest, res: Response): void => {
    const portal = this.doctorPortalService.getPortal(req.authUser!);
    res.json(portal);
  };

  transitionAppointment = (req: AuthedRequest, res: Response): void => {
    const { action, reason } = req.body as {
      action: 'accept' | 'reject' | 'complete' | 'cancel';
      reason?: string;
    };
    const appointment = this.doctorPortalService.transitionAppointment(
      req.authUser!,
      req.params.id,
      action,
      reason
    );
    res.json({ appointment });
  };

  updateSchedule = (req: AuthedRequest, res: Response): void => {
    const { slotDurationMinutes, workingRules, confirmationModel } = req.body as {
      slotDurationMinutes?: number;
      workingRules?: WorkingRule[];
      confirmationModel?: 'instant' | 'approval';
    };
    const doctor = this.doctorPortalService.updateSchedule(req.authUser!, {
      slotDurationMinutes,
      workingRules,
      confirmationModel,
    });
    res.json({ doctor });
  };

  toggleSlotBlock = (req: AuthedRequest, res: Response): void => {
    const { slotId } = req.body as { slotId: string };
    const slot = this.doctorPortalService.toggleSlotBlock(req.authUser!, slotId);
    res.json({ slot });
  };

  addSlot = (req: AuthedRequest, res: Response): void => {
    const { dateKey, timeLabel, sessionLabel } = req.body as {
      dateKey: string;
      timeLabel: string;
      sessionLabel?: string;
    };
    const slot = this.doctorPortalService.addSlot(req.authUser!, dateKey, timeLabel, sessionLabel);
    res.status(201).json({ slot });
  };

  closeDate = (req: AuthedRequest, res: Response): void => {
    const { dateKey } = req.body as { dateKey: string };
    const result = this.doctorPortalService.closeDate(req.authUser!, dateKey);
    res.json(result);
  };
}
