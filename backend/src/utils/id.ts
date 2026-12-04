import crypto from 'crypto';

export function nowIso(): string {
  return new Date().toISOString();
}

export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function makeRef(): string {
  const num = Math.floor(8500 + Math.random() * 1499);
  return `MS-2026-${num}`;
}
