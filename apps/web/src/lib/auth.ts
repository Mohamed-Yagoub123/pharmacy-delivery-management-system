import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "./prisma";

const COOKIE_NAME = "pdms_token";

export type SessionUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  pharmacyId: string | null;
  active: boolean;
};

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function signToken(user: SessionUser) {
  return new SignJWT({
    sub: user.id,
    email: user.email,
    role: user.role,
    pharmacyId: user.pharmacyId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyToken(token: string) {
  const { payload } = await jwtVerify(token, getSecret());
  return payload as {
    sub: string;
    email: string;
    role: UserRole;
    pharmacyId: string | null;
  };
}

export async function setAuthCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAuthCookie() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function getTokenFromRequest(req?: NextRequest) {
  if (req) {
    const auth = req.headers.get("authorization");
    if (auth?.startsWith("Bearer ")) return auth.slice(7);
    return req.cookies.get(COOKIE_NAME)?.value;
  }

  const h = await headers();
  const auth = h.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7);

  const jar = await cookies();
  return jar.get(COOKIE_NAME)?.value;
}

export async function getSessionUser(req?: NextRequest): Promise<SessionUser | null> {
  const token = await getTokenFromRequest(req);
  if (!token) return null;

  try {
    const payload = await verifyToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.active) return null;
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      pharmacyId: user.pharmacyId,
      active: user.active,
    };
  } catch {
    return null;
  }
}

export function requireRoles(user: SessionUser, roles: UserRole[]) {
  if (!roles.includes(user.role)) {
    const err = new Error("Forbidden");
    (err as Error & { status: number }).status = 403;
    throw err;
  }
}

export function pharmacyScope(user: SessionUser, pharmacyId?: string | null) {
  if (user.role === "SUPER_ADMIN") {
    return pharmacyId ?? undefined;
  }
  if (!user.pharmacyId) {
    const err = new Error("Pharmacy not assigned");
    (err as Error & { status: number }).status = 403;
    throw err;
  }
  if (pharmacyId && pharmacyId !== user.pharmacyId) {
    const err = new Error("Cross-pharmacy access denied");
    (err as Error & { status: number }).status = 403;
    throw err;
  }
  return user.pharmacyId;
}

export { COOKIE_NAME };
