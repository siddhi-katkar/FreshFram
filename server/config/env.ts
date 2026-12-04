import os from 'os';
import path from 'path';

export interface AppEnv {
  port: number;
  nodeEnv: string;
  isProduction: boolean;
  isVercel: boolean;
  sessionSecret: string;
  enableDemoAuth: boolean;
  demoOtpCode: string;
  dataDir: string;
  rateLimitMax: number;
  rateLimitWindowMs: number;
  allowedOrigins: string[];
}

/** Reads runtime configuration from environment variables with safe defaults. */
export function getEnv(): AppEnv {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isVercel = Boolean(process.env.VERCEL);
  const customDir = process.env.FRESHFRAM_DATA_DIR?.trim();
  const dataDir = customDir
    ? path.resolve(customDir)
    : isVercel
      ? path.join(os.tmpdir(), 'freshfram-data')
      : path.resolve(process.cwd(), 'data');

  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    port: Number(process.env.PORT) || 3000,
    nodeEnv,
    isProduction: nodeEnv === 'production',
    isVercel,
    sessionSecret: process.env.SESSION_SECRET || 'freshfram-nashik-session-secret',
    enableDemoAuth: process.env.ENABLE_DEMO_AUTH !== 'false',
    demoOtpCode: process.env.DEMO_OTP_CODE || '1234',
    dataDir,
    rateLimitMax: Math.max(1, Number(process.env.RATE_LIMIT_MAX) || 60),
    rateLimitWindowMs: Math.max(1000, Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000),
    allowedOrigins,
  };
}
