import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });

// Support Vercel Neon/Postgres integration env var aliases
const resolvedDbUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  '';

const resolvedDirectUrl =
  process.env.DIRECT_DATABASE_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  resolvedDbUrl;

const vercelOrigin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
const isVercel = process.env.VERCEL === '1';

const resolveUrl = (val: string | undefined, fallback: string) => {
  if (isVercel && (!val || val.includes('localhost'))) {
    return vercelOrigin || fallback;
  }
  return val || vercelOrigin || fallback;
};

const rawEnv = {
  ...process.env,
  DATABASE_URL: resolvedDbUrl,
  DIRECT_DATABASE_URL: resolvedDirectUrl,
  FRONTEND_URL: resolveUrl(process.env.FRONTEND_URL, 'http://localhost:5173'),
  API_URL: resolveUrl(process.env.API_URL, 'http://localhost:5000'),
  COOKIE_SECURE: isVercel ? 'true' : process.env.COOKIE_SECURE || 'false',
};

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_DATABASE_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 characters'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  API_URL: z.string().default('http://localhost:5000'),
  SMTP_ENABLED: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().default('LifeBridge Academic <noreply@lifebridge.local>'),
  DEMO_MODE: z
    .string()
    .transform((v) => v !== 'false')
    .default('true'),
  COOKIE_SECURE: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().default(5),
});

const parsed = envSchema.safeParse(rawEnv);

export const envValidationErrors = parsed.success ? null : parsed.error.flatten().fieldErrors;

if (!parsed.success) {
  console.error('❌ Invalid environment configuration:', envValidationErrors);
  if (process.env.NODE_ENV !== 'test' && process.env.VERCEL !== '1') {
    process.exit(1);
  }
}

export const env = parsed.success
  ? parsed.data
  : {
      NODE_ENV: (process.env.NODE_ENV as 'development' | 'test' | 'production') || 'test',
      PORT: 5000,
      DATABASE_URL: resolvedDbUrl || 'postgresql://postgres:postgres@localhost:5432/lifebridge_test',
      DIRECT_DATABASE_URL: resolvedDirectUrl,
      JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || '',
      JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || '',
      JWT_ACCESS_EXPIRY: '15m',
      JWT_REFRESH_EXPIRY: '7d',
      FRONTEND_URL: rawEnv.FRONTEND_URL,
      API_URL: rawEnv.API_URL,
      SMTP_ENABLED: false,
      SMTP_FROM: 'LifeBridge Academic <noreply@lifebridge.local>',
      DEMO_MODE: true,
      COOKIE_SECURE: process.env.VERCEL === '1',
      COOKIE_SAME_SITE: 'lax' as const,
      MAX_UPLOAD_SIZE_MB: 5,
    };
