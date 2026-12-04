import type { Response } from 'express';
import type { AuthedRequest } from '../middlewares/auth.middleware';
import { AppointmentService } from '../services/appointment.service';

export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) {}

  listMine = (req: AuthedRequest, res: Response): void => {
    const appointments = this.appointmentService.listMine(req.authUser!);
    res.json({ appointments });
  };

  create = (req: AuthedRequest, res: Response): void => {
    const result = this.appointmentService.create(req.authUser!, req.body);
    if (result.idempotentHit) {
      res.status(200).json({ appointment: result.appointment, idempotentHit: true });
      return;
    }
    res.status(201).json({ appointment: result.appointment });
  };

  cancel = (req: AuthedRequest, res: Response): void => {
    const { reason } = req.body as { reason?: string };
    const appointment = this.appointmentService.cancel(req.authUser!, req.params.id, reason);
    res.json({ appointment });
  };

  reschedule = (req: AuthedRequest, res: Response): void => {
    const { newSlotId } = req.body as { newSlotId: string };
    const appointment = this.appointmentService.reschedule(req.authUser!, req.params.id, newSlotId);
    res.json({ appointment });
  };
}
