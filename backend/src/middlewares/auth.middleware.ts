import type { NextFunction, Request, Response } from 'express';
import type { StoredUser, UserRole } from '../models/types';
import { AuditRepository } from '../repositories/audit.repository';
import { UserRepository } from '../repositories/user.repository';
import { verifyAuthToken } from '../utils/crypto';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authToken?: string;
  authTokenJti?: string;
}

export class TokenRevocationStore {
  private readonly revokedJtis = new Set<string>();

  revoke(jti: string): void {
    this.revokedJtis.add(jti);
  }

  isRevoked(jti: string): boolean {
    return this.revokedJtis.has(jti);
  }
}

export function createAuthMiddleware(
  userRepo: UserRepository,
  auditRepo: AuditRepository,
  revocationStore: TokenRevocationStore,
  sessionSecret: string
) {
  function authenticateOptional(req: AuthedRequest, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    if (header && header.startsWith('Bearer ')) {
      const token = header.slice(7).trim();
      const verified = verifyAuthToken(token, sessionSecret);
      if (verified.valid && !revocationStore.isRevoked(verified.payload.jti)) {
        const user = userRepo.findById(verified.payload.sub);
        if (user && user.accountStatus === 'active') {
          req.authUser = user;
          req.authToken = token;
          req.authTokenJti = verified.payload.jti;
        }
      }
    }
    next();
  }

  function requireAuth(roles?: UserRole[]) {
    return (req: AuthedRequest, _res: Response, next: NextFunction): void => {
      const header = req.headers.authorization;
      if (!header || !header.startsWith('Bearer ')) {
        next(new UnauthorizedError('Authentication required. Please sign in to continue.'));
        return;
      }

      const token = header.slice(7).trim();
      const verified = verifyAuthToken(token, sessionSecret);
      if (!verified.valid) {
        if (verified.reason === 'expired') {
          next(new UnauthorizedError('Your session has expired due to inactivity. Please sign in again.'));
        } else {
          next(new UnauthorizedError('Your session is invalid or expired. Please sign in again.'));
        }
        return;
      }

      if (revocationStore.isRevoked(verified.payload.jti)) {
        next(new UnauthorizedError('Your session is invalid or expired. Please sign in again.'));
        return;
      }

      const user = userRepo.findById(verified.payload.sub);
      if (!user) {
        next(new UnauthorizedError('Account not found.'));
        return;
      }

      if (user.accountStatus === 'suspended') {
        next(new ForbiddenError('Your account is currently suspended. Contact MediSlot support.'));
        return;
      }

      if (roles && !roles.includes(user.role)) {
        auditRepo.record(
          user.name,
          user.role,
          'unauthorized_access_attempt',
          'route',
          req.originalUrl,
          `Denied ${user.role} access to ${req.originalUrl}`
        );
        userRepo.save();
        next(new ForbiddenError('Access denied for your current account role.'));
        return;
      }

      req.authUser = user;
      req.authToken = token;
      req.authTokenJti = verified.payload.jti;
      next();
    };
  }

  return { authenticateOptional, requireAuth };
}
