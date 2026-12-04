import type { Request, Response } from 'express';
import { DiscoveryService } from '../services/discovery.service';

export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  listSpecializations = (_req: Request, res: Response): void => {
    const specializations = this.discoveryService.listSpecializations();
    res.json({ specializations });
  };

  searchDoctors = (req: Request, res: Response): void => {
    const doctors = this.discoveryService.searchApprovedDoctors({
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
      spec: typeof req.query.spec === 'string' ? req.query.spec : undefined,
      location: typeof req.query.location === 'string' ? req.query.location : undefined,
      date: typeof req.query.date === 'string' ? req.query.date : undefined,
      feeRange: typeof req.query.feeRange === 'string' ? req.query.feeRange : undefined,
      sort: typeof req.query.sort === 'string' ? req.query.sort : undefined,
    });
    res.json({ doctors });
  };

  getDoctorById = (req: Request, res: Response): void => {
    const doctor = this.discoveryService.getApprovedDoctorById(req.params.id);
    res.json({ doctor });
  };
}
