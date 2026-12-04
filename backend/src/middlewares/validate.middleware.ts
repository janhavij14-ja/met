import type { NextFunction, Request, Response } from 'express';
import { BadRequestError } from '../utils/errors';

export type ValidatorFn = (req: Request) => string | null;

export function validate(validator: ValidatorFn) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const errorMessage = validator(req);
    if (errorMessage) {
      next(new BadRequestError(errorMessage, 'VALIDATION_ERROR'));
      return;
    }
    next();
  };
}
