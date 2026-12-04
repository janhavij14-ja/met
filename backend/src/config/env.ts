import 'dotenv/config';
import crypto from 'crypto';
import path from 'path';

export interface AppConfig {
  nodeEnv: string;
  port: number;
  dataDir: string;
  dbFile: string;
  sessionSecret: string;
  sessionTtlMs: number;
  allowedOrigins: string[];
  isProduction: boolean;
  isTest: boolean;
}

const fallbackSecret = crypto.randomBytes(32).toString('hex');
let warnedMissingSecret = false;

export function getEnvConfig(): AppConfig {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const isTest = nodeEnv === 'test';
  const port = Number(process.env.PORT || 3000);
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.resolve(process.cwd(), '.medislot-data');
  const dbFile = path.join(dataDir, 'store.json');
  const allowedOrigins = [process.env.FRONTEND_URLS, process.env.APP_URL]
    .filter(Boolean)
    .flatMap((value) => (value || '').split(','))
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  const sessionSecret = process.env.SESSION_SECRET || fallbackSecret;
  if (isProduction && !process.env.SESSION_SECRET && !warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn('SESSION_SECRET is not set in production; using an ephemeral secret (sessions will reset on restart).');
  }

  return {
    nodeEnv,
    port,
    dataDir,
    dbFile,
    sessionSecret,
    sessionTtlMs: 1000 * 60 * 60 * 12,
    allowedOrigins: [...new Set(allowedOrigins)],
    isProduction,
    isTest,
  };
}
