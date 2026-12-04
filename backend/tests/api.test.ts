import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApiApp } from '../src/app';

process.env.NODE_ENV = 'test';
process.env.FRONTEND_URLS = 'https://frontend.example,https://preview.example';

let server: http.Server;
let baseUrl: string;
let tempDir: string;

async function reqJson<T = Record<string, unknown>>(
  pathname: string,
  options: { method?: string; body?: unknown; token?: string } = {}
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const res = await fetch(`${baseUrl}${pathname}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medislot-test-'));
  const { app } = createApiApp({
    dataDir: tempDir,
    dbFile: path.join(tempDir, 'store.json'),
    sessionSecret: 'test-session-secret-1234567890',
  });
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('MediSlot Backend API', () => {
  it('allows preflight only from configured frontend origins', async () => {
    const allowed = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://frontend.example',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,authorization',
      },
    });
    assert.equal(allowed.status, 204);
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'https://frontend.example');
    assert.match(allowed.headers.get('access-control-allow-methods') || '', /POST/);
    assert.match(allowed.headers.get('access-control-allow-headers') || '', /Authorization/i);

    const denied = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://untrusted.example',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(denied.status, 403);
    assert.equal(denied.headers.get('access-control-allow-origin'), null);
  });

  it('returns health status', async () => {
    const res = await reqJson<{ status: string; timeZone: string }>('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.timeZone, 'Asia/Kolkata');
  });

  it('exposes only approved doctors in public discovery', async () => {
    const res = await reqJson<{ doctors: Array<{ id: string; verificationStatus: string }> }>(
      '/api/doctors?location=Bengaluru&sort=earliest'
    );
    assert.equal(res.status, 200);
    assert.ok(res.data.doctors.length > 0);
    assert.ok(res.data.doctors.every((d) => d.verificationStatus === 'approved'));
  });

  it('registers a patient, logs in, and revokes token on logout', async () => {
    const reg = await reqJson<{ token: string; user: { id: string; role: string; passwordHash?: string } }>(
      '/api/auth/register-patient',
      {
        method: 'POST',
        body: {
          name: 'Aarav Mehta',
          email: 'aarav.test@domain.in',
          phone: '+91 99000 11223',
          password: 'password123',
        },
      }
    );
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    assert.equal(reg.data.user.role, 'patient');
    assert.equal(reg.data.user.passwordHash, undefined);

    const dup = await reqJson('/api/auth/register-patient', {
      method: 'POST',
      body: {
        name: 'Aarav Duplicate',
        email: 'aarav.test@domain.in',
        phone: '+91 99000 11223',
        password: 'password123',
      },
    });
    assert.equal(dup.status, 409);

    const login = await reqJson<{ token: string }>('/api/auth/login', {
      method: 'POST',
      body: { identifier: 'aarav.test@domain.in', password: 'password123' },
    });
    assert.equal(login.status, 200);

    const me = await reqJson('/api/auth/me', { token: login.data.token });
    assert.equal(me.status, 200);

    const logout = await reqJson('/api/auth/logout', { method: 'POST', token: login.data.token });
    assert.equal(logout.status, 200);

    const meAfterLogout = await reqJson('/api/auth/me', { token: login.data.token });
    assert.equal(meAfterLogout.status, 401);
  });

  it('returns auth errors from the login and signup routes instead of 404', async () => {
    const badLogin = await reqJson('/api/auth/login', {
      method: 'POST',
      body: { identifier: 'missing.user@example.test', password: 'wrong-password' },
    });
    assert.equal(badLogin.status, 401);

    const incompleteSignup = await reqJson('/api/auth/register-patient', {
      method: 'POST',
      body: { email: 'incomplete@example.test' },
    });
    assert.equal(incompleteSignup.status, 400);
  });

  it('enforces RBAC on protected routes', async () => {
    const unauthed = await reqJson('/api/admin/overview');
    assert.equal(unauthed.status, 401);

    const patientDemo = await reqJson<{ token: string }>('/api/auth/demo', {
      method: 'POST',
      body: { role: 'patient' },
    });
    assert.equal(patientDemo.status, 200);

    const adminAttempt = await reqJson('/api/admin/overview', { token: patientDemo.data.token });
    assert.equal(adminAttempt.status, 403);

    const doctorAttempt = await reqJson('/api/doctor/portal', { token: patientDemo.data.token });
    assert.equal(doctorAttempt.status, 403);
  });

  it('supports atomic slot booking, idempotency, conflict, reschedule, and cancel', async () => {
    const patientDemo = await reqJson<{ token: string }>('/api/auth/demo', {
      method: 'POST',
      body: { role: 'patient' },
    });
    const token = patientDemo.data.token;

    const docsRes = await reqJson<{
      doctors: Array<{ id: string; availableSlots: Array<{ id: string }> }>;
    }>('/api/doctors');
    const doc = docsRes.data.doctors.find((d) => d.availableSlots.length >= 2)!;
    const slot1 = doc.availableSlots[0];
    const slot2 = doc.availableSlots[1];

    const idempotencyKey = 'idem-test-001';
    const book1 = await reqJson<{ appointment: { id: string } }>('/api/appointments', {
      method: 'POST',
      token,
      body: {
        doctorId: doc.id,
        slotId: slot1.id,
        attendeeName: 'Siddharth Rao',
        patientPhone: '+91 98450 11234',
        visitReason: 'Routine checkup',
        idempotencyKey,
      },
    });
    assert.equal(book1.status, 201);
    const apptId = book1.data.appointment.id;

    // Idempotent retry returns 200 with same appointment
    const bookRetry = await reqJson<{ appointment: { id: string }; idempotentHit: boolean }>(
      '/api/appointments',
      {
        method: 'POST',
        token,
        body: {
          doctorId: doc.id,
          slotId: slot1.id,
          attendeeName: 'Siddharth Rao',
          patientPhone: '+91 98450 11234',
          idempotencyKey,
        },
      }
    );
    assert.equal(bookRetry.status, 200);
    assert.equal(bookRetry.data.idempotentHit, true);
    assert.equal(bookRetry.data.appointment.id, apptId);

    // Booking already-booked slot with a new key returns 409 SLOT_UNAVAILABLE
    const conflict = await reqJson<{ code: string }>('/api/appointments', {
      method: 'POST',
      token,
      body: {
        doctorId: doc.id,
        slotId: slot1.id,
        attendeeName: 'Someone Else',
        patientPhone: '+91 98450 99999',
        idempotencyKey: 'idem-test-002',
      },
    });
    assert.equal(conflict.status, 409);
    assert.equal(conflict.data.code, 'SLOT_UNAVAILABLE');

    // Reschedule to slot2
    const resched = await reqJson<{ appointment: { slotId: string } }>(
      `/api/appointments/${apptId}/reschedule`,
      {
        method: 'POST',
        token,
        body: { newSlotId: slot2.id },
      }
    );
    assert.equal(resched.status, 200);
    assert.equal(resched.data.appointment.slotId, slot2.id);

    // Cancel appointment
    const cancel = await reqJson<{ appointment: { status: string } }>(
      `/api/appointments/${apptId}/cancel`,
      {
        method: 'POST',
        token,
        body: { reason: 'Test cleanup' },
      }
    );
    assert.equal(cancel.status, 200);
    assert.equal(cancel.data.appointment.status, 'cancelled');
  });

  it('handles doctor portal and admin review validation', async () => {
    const doctorDemo = await reqJson<{ token: string }>('/api/auth/demo', {
      method: 'POST',
      body: { role: 'doctor' },
    });
    const portal = await reqJson<{ doctor: { id: string } }>('/api/doctor/portal', {
      token: doctorDemo.data.token,
    });
    assert.equal(portal.status, 200);

    const addSlot = await reqJson<{ slot: { id: string } }>('/api/doctor/slots/add', {
      method: 'POST',
      token: doctorDemo.data.token,
      body: { dateKey: '2026-12-05', timeLabel: '08:15 PM' },
    });
    assert.equal(addSlot.status, 201);

    const adminDemo = await reqJson<{ token: string }>('/api/auth/demo', {
      method: 'POST',
      body: { role: 'admin' },
    });
    const overview = await reqJson<{ doctors: Array<{ id: string }> }>('/api/admin/overview', {
      token: adminDemo.data.token,
    });
    assert.equal(overview.status, 200);

    // Rejecting without reason fails validation (400)
    const badReview = await reqJson(`/api/admin/doctors/${portal.data.doctor.id}/review`, {
      method: 'POST',
      token: adminDemo.data.token,
      body: { decision: 'rejected' },
    });
    assert.equal(badReview.status, 400);
  });
});
