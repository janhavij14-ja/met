import crypto from 'crypto';
import path from 'path';

export interface AppConfig {
  nodeEnv: string;
  port: number;
  dataDir: string;
  dbFile: string;
  sessionSecret: string;
  sessionTtlMs: number;
  appUrl: string;
  isProduction: boolean;
  isTest: boolean;
}

const fallbackDevSecret = crypto.randomBytes(32).toString('hex');

export function getEnvConfig(): AppConfig {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const isTest = nodeEnv === 'test';
  const port = Number(process.env.PORT || 3000);
  const dataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.resolve(process.cwd(), '.medislot-data');
  const dbFile = path.join(dataDir, 'store.json');

  const sessionSecret = process.env.SESSION_SECRET || (isProduction ? '' : fallbackDevSecret);
  if (isProduction && !sessionSecret) {
    throw new Error('SESSION_SECRET must be set in production.');
  }

  return {
    nodeEnv,
    port,
    dataDir,
    dbFile,
    sessionSecret,
    sessionTtlMs: 1000 * 60 * 60 * 12,
    appUrl: process.env.APP_URL || '',
    isProduction,
    isTest,
  };
}
