import { JsonStore } from '../config/database';
import type { StoredUser, User } from '../models/types';

export function sanitizeUser(u: StoredUser): User {
  const { passwordHash: _ignored, ...safe } = u;
  return safe;
}

export class UserRepository {
  constructor(private readonly store: JsonStore) {}

  findById(id: string): StoredUser | undefined {
    return this.store.getState().users.find((u) => u.id === id);
  }

  findByEmail(email: string): StoredUser | undefined {
    const norm = email.trim().toLowerCase();
    return this.store.getState().users.find((u) => u.email.toLowerCase() === norm);
  }

  findByIdentifier(identifier: string): StoredUser | undefined {
    const norm = identifier.trim().toLowerCase();
    const normPhone = norm.replace(/\s+/g, '');
    return this.store.getState().users.find(
      (u) => u.email.toLowerCase() === norm || u.phone.replace(/\s+/g, '') === normPhone
    );
  }

  existsByEmailOrPhone(email: string, phone: string): boolean {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.replace(/\s+/g, '');
    return this.store.getState().users.some(
      (u) => u.email.toLowerCase() === cleanEmail || u.phone.replace(/\s+/g, '') === cleanPhone
    );
  }

  listPatients(): User[] {
    return this.store
      .getState()
      .users.filter((u) => u.role === 'patient')
      .map(sanitizeUser);
  }

  create(user: StoredUser): StoredUser {
    this.store.getState().users.push(user);
    this.store.save();
    return user;
  }

  save(): void {
    this.store.save();
  }
}
