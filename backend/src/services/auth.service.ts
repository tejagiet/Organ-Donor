import bcrypt from 'bcryptjs';
import { NotificationCategory, RoleName, UserStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/apiResponse';
import {
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt';
import { logAudit, logLoginAttempt } from './audit.service';
import { createNotification } from './notification.service';
import { sendOptionalEmail } from '../utils/mailer';

const REFRESH_DAYS = 7;

export async function registerUser(input: {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: RoleName;
  ipAddress?: string;
}) {
  if (input.role === RoleName.SUPER_ADMIN) {
    throw new AppError('Self-registration as Super Administrator is prohibited', 403, 'FORBIDDEN_ROLE');
  }

  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'DUPLICATE_EMAIL');
  }

  const role = await prisma.role.findUnique({ where: { name: input.role } });
  if (!role) {
    throw new AppError('Specified role is not configured in database', 400, 'INVALID_ROLE');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const rawVerifyToken = generateRandomToken();

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
        phone: input.phone,
        status: UserStatus.ACTIVE,
        emailVerified: false,
      },
    });

    await tx.userRole.create({
      data: {
        userId: created.id,
        roleId: role.id,
      },
    });

    await tx.emailVerificationToken.create({
      data: {
        userId: created.id,
        tokenHash: hashToken(rawVerifyToken),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    return created;
  });

  await createNotification({
    userId: user.id,
    category: NotificationCategory.REGISTRATION_CONFIRMATION,
    title: 'Welcome to LifeBridge (Academic Demonstration)',
    message: `Your ${role.displayName} account has been created. Complete your demonstration profile in the portal.`,
    actionUrl: '/login',
  });

  await sendOptionalEmail({
    to: user.email,
    subject: 'Verify your LifeBridge Academic Account',
    html: `<p>Welcome ${user.fullName}. Verification token: <b>${rawVerifyToken}</b></p>`,
  });

  await logAudit({
    userId: user.id,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user.id,
    details: `Registered with role ${input.role}`,
    ipAddress: input.ipAddress,
  });

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    roles: [input.role],
    verificationTokenDemo: rawVerifyToken,
  };
}

export async function loginUser(input: {
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      userRoles: { include: { role: true } },
    },
  });

  if (!user || user.deletedAt) {
    await logLoginAttempt({
      email: input.email,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      success: false,
      reason: 'USER_NOT_FOUND',
    });
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const validPassword = await bcrypt.compare(input.password, user.passwordHash);
  if (!validPassword) {
    await logLoginAttempt({
      userId: user.id,
      email: input.email,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      success: false,
      reason: 'INVALID_PASSWORD',
    });
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DEACTIVATED) {
    await logLoginAttempt({
      userId: user.id,
      email: input.email,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      success: false,
      reason: `ACCOUNT_${user.status}`,
    });
    throw new AppError(`Account is ${user.status.toLowerCase()}. Contact administrator.`, 403, 'ACCOUNT_RESTRICTED');
  }

  const roles = user.userRoles.map((ur) => ur.role.name);
  const expiresAt = new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000);

  const session = await prisma.userSession.create({
    data: {
      userId: user.id,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      expiresAt,
      status: 'ACTIVE',
    },
  });

  const jti = generateRandomToken();
  const refreshToken = signRefreshToken({ sub: user.id, sessionId: session.id, jti });
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    roles,
    sessionId: session.id,
  });

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      sessionId: session.id,
      tokenHash: hashToken(refreshToken),
      expiresAt,
      status: 'ACTIVE',
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await logLoginAttempt({
    userId: user.id,
    email: user.email,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
    success: true,
  });

  return {
    accessToken,
    refreshToken,
    sessionId: session.id,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      emailVerified: user.emailVerified,
      status: user.status,
      roles,
    },
  };
}

export async function rotateRefreshToken(rawRefreshToken: string) {
  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: { include: { userRoles: { include: { role: true } } } },
      session: true,
    },
  });

  if (!stored || stored.status !== 'ACTIVE' || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new AppError('Refresh token expired or revoked', 401, 'REFRESH_TOKEN_REVOKED');
  }

  if (!stored.session || stored.session.status !== 'ACTIVE') {
    throw new AppError('Session is no longer active', 401, 'SESSION_EXPIRED');
  }

  const roles = stored.user.userRoles.map((ur) => ur.role.name);
  const newJti = generateRandomToken();
  const newRefreshToken = signRefreshToken({
    sub: stored.userId,
    sessionId: stored.sessionId!,
    jti: newJti,
  });
  const newAccessToken = signAccessToken({
    sub: stored.userId,
    email: stored.user.email,
    roles,
    sessionId: stored.sessionId!,
  });

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: stored.id },
      data: { status: 'ROTATED', revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: stored.userId,
        sessionId: stored.sessionId,
        tokenHash: hashToken(newRefreshToken),
        expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
        status: 'ACTIVE',
      },
    }),
    prisma.userSession.update({
      where: { id: stored.sessionId! },
      data: { lastSeenAt: new Date() },
    }),
  ]);

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

export async function logoutSession(sessionId?: string, rawRefreshToken?: string) {
  if (sessionId) {
    await prisma.userSession.updateMany({
      where: { id: sessionId },
      data: { status: 'REVOKED' },
    });
    await prisma.refreshToken.updateMany({
      where: { sessionId, status: 'ACTIVE' },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });
  } else if (rawRefreshToken) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(rawRefreshToken) },
      data: { status: 'REVOKED', revokedAt: new Date() },
    });
  }
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { requested: true };
  }

  const rawToken = generateRandomToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  await sendOptionalEmail({
    to: user.email,
    subject: 'LifeBridge Password Reset Request',
    html: `<p>Use this reset token within 1 hour: <b>${rawToken}</b></p>`,
  });

  await createNotification({
    userId: user.id,
    category: NotificationCategory.SECURITY_ALERT,
    title: 'Password Reset Requested',
    message: 'A password reset token was generated for your LifeBridge account.',
  });

  return { requested: true, demoResetToken: rawToken };
}

export async function resetPassword(token: string, newPassword: string) {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!record || record.status !== 'PENDING' || record.usedAt || record.expiresAt < new Date()) {
    throw new AppError('Invalid or expired password reset token', 400, 'INVALID_RESET_TOKEN');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { status: 'USED', usedAt: new Date() },
    }),
    prisma.userSession.updateMany({
      where: { userId: record.userId, status: 'ACTIVE' },
      data: { status: 'REVOKED' },
    }),
  ]);

  await createNotification({
    userId: record.userId,
    category: NotificationCategory.SECURITY_ALERT,
    title: 'Password Updated',
    message: 'Your password was reset successfully and active sessions were signed out.',
  });
}

export async function verifyEmailToken(token: string) {
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!record || record.status !== 'PENDING' || record.verifiedAt || record.expiresAt < new Date()) {
    throw new AppError('Invalid or expired email verification token', 400, 'INVALID_VERIFICATION_TOKEN');
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerified: true },
    }),
    prisma.emailVerificationToken.update({
      where: { id: record.id },
      data: { status: 'VERIFIED', verifiedAt: new Date() },
    }),
  ]);
}
