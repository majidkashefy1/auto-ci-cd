/** Credentials auth: bcrypt password hashing + signed JWT session cookie. */

import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import type { Role, User } from '@prisma/client';
import { prisma } from './prisma';

export type { Role };

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

const COOKIE_NAME = 'panel_session';
const encoder = new TextEncoder();

function sessionSecret(): Uint8Array {
  const value = process.env['AUTH_SECRET'];
  if (!value || value.length < 32) {
    throw new Error('AUTH_SECRET must be set and be at least 32 characters long');
  }
  return encoder.encode(value);
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  const ttlHours = Number.parseInt(process.env['SESSION_TTL_HOURS'] ?? '8', 10) || 8;
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${ttlHours}h`)
    .sign(sessionSecret());
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, sessionSecret());
    const role = payload['role'];
    if (
      typeof payload['email'] !== 'string' ||
      typeof payload['name'] !== 'string' ||
      (role !== 'admin' && role !== 'developer' && role !== 'viewer')
    ) {
      return null;
    }
    return {
      id: typeof payload.sub === 'string' ? payload.sub : '',
      email: payload['email'] as string,
      name: payload['name'] as string,
      role,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const ttlHours = Number.parseInt(process.env['SESSION_TTL_HOURS'] ?? '8', 10) || 8;
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ttlHours * 3600,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/** Verify credentials against the users table; returns a session user or null. */
export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  const user: User | null = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });
  if (!user) return null;
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

/** RBAC helpers. */
export function canManageEnvironments(user: SessionUser | null): boolean {
  return user?.role === 'admin';
}

export function canTriggerDeployments(user: SessionUser | null): boolean {
  return user?.role === 'admin' || user?.role === 'developer';
}
