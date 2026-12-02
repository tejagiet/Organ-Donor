import { NextFunction, Request, Response } from 'express';
import { RoleName, UserStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/apiResponse';
import { verifyAccessToken } from '../utils/jwt';

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  roles: RoleName[];
  sessionId: string;
  hospitalId?: string | null;
  donorProfileId?: string | null;
  recipientProfileId?: string | null;
  doctorId?: string | null;
  coordinatorId?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const bearer = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : undefined;
    const token = req.cookies?.accessToken || bearer;

    if (!token) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const decoded = verifyAccessToken(token);

    const session = await prisma.userSession.findUnique({
      where: { id: decoded.sessionId },
    });

    if (!session || session.status !== 'ACTIVE' || session.expiresAt < new Date()) {
      throw new AppError('Session expired or revoked', 401, 'SESSION_EXPIRED');
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      include: {
        userRoles: { include: { role: true } },
        donorProfile: { select: { id: true } },
        recipientProfile: { select: { id: true } },
        hospitalAdmin: { select: { id: true } },
        doctorProfile: { select: { id: true, hospitalId: true } },
        coordinatorProfile: { select: { id: true, hospitalId: true } },
      },
    });

    if (!user || user.deletedAt) {
      throw new AppError('Account not found', 401, 'UNAUTHORIZED');
    }

    if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DEACTIVATED) {
      throw new AppError(`Account is ${user.status.toLowerCase()}`, 403, 'ACCOUNT_RESTRICTED');
    }

    const roles = user.userRoles.map((ur) => ur.role.name);

    req.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roles,
      sessionId: session.id,
      hospitalId:
        user.hospitalAdmin?.id ||
        user.doctorProfile?.hospitalId ||
        user.coordinatorProfile?.hospitalId ||
        null,
      donorProfileId: user.donorProfile?.id || null,
      recipientProfileId: user.recipientProfile?.id || null,
      doctorId: user.doctorProfile?.id || null,
      coordinatorId: user.coordinatorProfile?.id || null,
    };

    next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(new AppError('Invalid or expired access token', 401, 'INVALID_TOKEN'));
  }
}

export async function optionalAuthenticate(req: Request, _res: Response, next: NextFunction) {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : undefined;
  const token = req.cookies?.accessToken || bearer;
  if (!token) return next();
  return authenticate(req, _res, (err?: unknown) => {
    if (err) req.user = undefined;
    next();
  });
}

export function requireRole(...allowedRoles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    const hasRole = req.user.roles.some((r) => allowedRoles.includes(r));
    if (!hasRole) {
      return next(new AppError('Insufficient role permissions for this resource', 403, 'FORBIDDEN'));
    }
    return next();
  };
}
