import fs from 'fs';
import { getEnvConfig } from './env';
import { logger } from './logger';
import { createSeedDatabase } from './seed';
import type { DatabaseState } from '../models/types';

export class JsonStore {
  private state: DatabaseState;
  private readonly dataDir: string;
  private readonly dbFile: string;

  constructor(dataDir?: string, dbFile?: string) {
    const cfg = getEnvConfig();
    this.dataDir = dataDir ?? cfg.dataDir;
    this.dbFile = dbFile ?? cfg.dbFile;
    this.state = this.load();
  }

  private load(): DatabaseState {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      if (fs.existsSync(this.dbFile)) {
        const raw = fs.readFileSync(this.dbFile, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.doctors) && Array.isArray(parsed.slots)) {
          return parsed;
        }
      }
    } catch (err) {
      logger.warn('Resetting MediSlot data store due to load error', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
    const seeded = createSeedDatabase();
    this.persist(seeded);
    return seeded;
  }

  private persist(dbState: DatabaseState): void {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      fs.writeFileSync(this.dbFile, JSON.stringify(dbState, null, 2), 'utf-8');
    } catch (err) {
      logger.error('Failed to persist store.json', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  getState(): DatabaseState {
    return this.state;
  }

  save(): void {
    this.persist(this.state);
  }
}
