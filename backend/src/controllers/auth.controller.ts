import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import {
  loginUser,
  logoutSession,
  registerUser,
  requestPasswordReset,
  resetPassword,
  rotateRefreshToken,
  verifyEmailToken,
} from '../services/auth.service';
import { AppError, sendSuccess } from '../utils/apiResponse';
import { sanitizeText } from '../utils/sanitize';

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  const baseOptions = {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  };
  res.cookie('accessToken', accessToken, { ...baseOptions, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...baseOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

function clearAuthCookies(res: Response) {
  res.clearCookie('accessToken', { path: '/' });
  res.clearCookie('refreshToken', { path: '/' });
}

export async function registerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await registerUser({ ...req.body, ipAddress: req.ip });
    return sendSuccess(res, result, 'Account registered successfully', 201);
  } catch (err) {
    return next(err);
  }
}

export async function loginHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await loginUser({
      ...req.body,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
    setAuthCookies(res, result.accessToken, result.refreshToken);
    return sendSuccess(res, { user: result.user, accessToken: result.accessToken }, 'Login successful');
  } catch (err) {
    return next(err);
  }
}

export async function refreshHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const raw = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!raw) throw new AppError('Refresh token missing', 401, 'REFRESH_TOKEN_MISSING');
    const tokens = await rotateRefreshToken(raw);
    setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
    return sendSuccess(res, { accessToken: tokens.accessToken }, 'Token refreshed');
  } catch (err) {
    return next(err);
  }
}

export async function logoutHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await logoutSession(req.user?.sessionId, req.cookies?.refreshToken);
    clearAuthCookies(res);
    return sendSuccess(res, null, 'Logged out successfully');
  } catch (err) {
    return next(err);
  }
}

export async function forgotPasswordHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await requestPasswordReset(req.body.email);
    return sendSuccess(res, result, 'If an account exists, reset instructions were generated');
  } catch (err) {
    return next(err);
  }
}

export async function resetPasswordHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await resetPassword(req.body.token, req.body.newPassword);
    return sendSuccess(res, null, 'Password updated successfully');
  } catch (err) {
    return next(err);
  }
}

export async function verifyEmailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    await verifyEmailToken(req.body.token);
    return sendSuccess(res, null, 'Email verified successfully');
  } catch (err) {
    return next(err);
  }
}

export async function meHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        emailVerified: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        userRoles: { include: { role: true } },
        donorProfile: { select: { id: true, donorCode: true, verificationStatus: true, consentStatus: true } },
        recipientProfile: { select: { id: true, recipientCode: true, caseReferenceNumber: true, verificationStatus: true } },
        hospitalAdmin: { select: { id: true, name: true, verificationStatus: true } },
        doctorProfile: { select: { id: true, hospitalId: true, specialization: true } },
        coordinatorProfile: { select: { id: true, hospitalId: true, employeeCode: true } },
      },
    });
    return sendSuccess(res, { ...user, roles: req.user.roles }, 'Profile retrieved');
  } catch (err) {
    return next(err);
  }
}

export async function updateMyProfileHandler(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) throw new AppError('Unauthorized', 401, 'UNAUTHORIZED');
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(req.body.fullName ? { fullName: sanitizeText(req.body.fullName) } : {}),
        ...(req.body.phone !== undefined ? { phone: req.body.phone ? sanitizeText(req.body.phone) : null } : {}),
      },
      select: { id: true, email: true, fullName: true, phone: true },
    });
    return sendSuccess(res, updated, 'Account settings updated');
  } catch (err) {
    return next(err);
  }
}

export async function listMySessionsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const sessions = await prisma.userSession.findMany({
      where: { userId: req.user!.id, status: 'ACTIVE' },
      orderBy: { lastSeenAt: 'desc' },
    });
    return sendSuccess(res, sessions);
  } catch (err) {
    return next(err);
  }
}

export async function revokeSessionHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const session = await prisma.userSession.findFirst({ where: { id, userId: req.user!.id } });
    if (!session) throw new AppError('Session not found', 404, 'NOT_FOUND');
    await logoutSession(id);
    return sendSuccess(res, null, 'Session revoked');
  } catch (err) {
    return next(err);
  }
}
