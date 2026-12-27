import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "@twiggy/database";
import {
  getCityCoords,
  normalizeAllergens,
  normalizeCity,
  normalizeDiet,
  safeParseStringArray,
  type Diet,
} from "@twiggy/shared";

const DEFAULT_DEV_SECRET = crypto.randomBytes(32).toString("hex");
let cachedSecret: string | null = null;

function getJwtSecret(): string {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16) {
    return process.env.JWT_SECRET;
  }
  if (!cachedSecret) {
    cachedSecret = DEFAULT_DEV_SECRET;
    console.warn("[auth] JWT_SECRET not set or too short; using ephemeral random secret for this process.");
  }
  return cachedSecret;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  city: string;
  diet: Diet;
  allergens: string[];
  defaultBudget: number;
  isEvalUser: boolean;
}

export interface TokenPayload {
  sub: string;
  email: string;
  isEvalUser?: boolean;
  jti: string;
}

export class CommerceError extends Error {
  statusCode: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(message: string, statusCode = 400, code = "COMMERCE_ERROR", details?: Record<string, unknown>) {
    super(message);
    this.name = "CommerceError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function formatAuthUser(user: {
  id: string;
  name: string;
  email: string;
  city: string;
  diet: string;
  allergens: string;
  defaultBudget: number;
  isEvalUser: boolean;
}): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    city: normalizeCity(user.city),
    diet: normalizeDiet(user.diet),
    allergens: normalizeAllergens(safeParseStringArray(user.allergens)),
    defaultBudget: user.defaultBudget,
    isEvalUser: user.isEvalUser,
  };
}

export function signAuthToken(user: { id: string; email: string; isEvalUser?: boolean }): string {
  const ttl = Number(process.env.TOKEN_TTL_SECONDS || 60 * 60 * 24 * 7);
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    isEvalUser: Boolean(user.isEvalUser),
    jti: crypto.randomUUID(),
  };
  return jwt.sign(payload, getJwtSecret(), { algorithm: "HS256", expiresIn: ttl });
}

export function verifyAuthToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] }) as TokenPayload;
    if (!decoded || !decoded.sub) {
      throw new CommerceError("Invalid bearer token payload.", 401, "INVALID_TOKEN");
    }
    return decoded;
  } catch (err) {
    if (err instanceof CommerceError) throw err;
    throw new CommerceError("Invalid or expired bearer token.", 401, "INVALID_TOKEN");
  }
}

export async function getUserFromToken(token: string | undefined | null): Promise<AuthUser> {
  if (!token || !token.trim()) {
    throw new CommerceError("Authentication required. Provide a valid Bearer token.", 401, "UNAUTHORIZED");
  }
  const clean = token.replace(/^Bearer\s+/i, "").trim();
  if (!clean) {
    throw new CommerceError("Authentication required. Provide a valid Bearer token.", 401, "UNAUTHORIZED");
  }
  const payload = verifyAuthToken(clean);
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) {
    throw new CommerceError("Authenticated user no longer exists.", 401, "USER_NOT_FOUND");
  }
  return formatAuthUser(user);
}

export async function signupUser(input: {
  name: string;
  email: string;
  password: string;
  city?: string;
  diet?: string;
  allergens?: string[];
  defaultBudget?: number;
}): Promise<{ user: AuthUser; token: string }> {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new CommerceError("An account with this email already exists.", 409, "EMAIL_EXISTS");
  }

  const city = normalizeCity(input.city || "Bengaluru");
  const diet = normalizeDiet(input.diet || "veg");
  const allergens = normalizeAllergens(input.allergens || []);
  const passwordHash = await bcrypt.hash(input.password, 10);
  const coords = getCityCoords(city);

  const user = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email,
      passwordHash,
      city,
      diet,
      allergens: JSON.stringify(allergens),
      defaultBudget: input.defaultBudget ?? 500,
      isEvalUser: false,
      profile: {
        create: {
          defaultCity: city,
          spicePref: 3,
        },
      },
      addresses: {
        create: {
          label: "Home",
          street: coords.label,
          city,
          postalCode: coords.postalCode,
          lat: coords.lat,
          lng: coords.lng,
          isDefault: true,
        },
      },
      cart: {
        create: {},
      },
    },
  });

  const token = signAuthToken(user);
  return { user: formatAuthUser(user), token };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ user: AuthUser; token: string }> {
  const email = input.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new CommerceError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) {
    throw new CommerceError("Invalid email or password.", 401, "INVALID_CREDENTIALS");
  }
  const token = signAuthToken(user);
  return { user: formatAuthUser(user), token };
}

/**
 * Mandatory evaluation endpoint helper:
 * Creates a fresh isolated test user with the requested profile and returns a signed Bearer token
 * that works directly against both REST API and remote MCP endpoint (/mcp).
 */
export async function createEvalUserAndToken(input: {
  diet?: string;
  allergens?: string[];
  city?: string;
  budget?: number;
}): Promise<{ token: string; user: AuthUser }> {
  const city = normalizeCity(input.city || "Bengaluru");
  const diet = normalizeDiet(input.diet || "veg");
  const allergens = normalizeAllergens(input.allergens || []);
  const budget = Math.max(50, Math.min(50000, Math.round(input.budget ?? 500)));
  const coords = getCityCoords(city);
  const nonce = crypto.randomBytes(6).toString("hex");
  const email = `eval-${nonce}@twiggy.local`;
  const passwordHash = await bcrypt.hash(crypto.randomBytes(16).toString("hex"), 6);

  const user = await prisma.user.create({
    data: {
      name: `Eval User (${diet}, ${city})`,
      email,
      passwordHash,
      city,
      diet,
      allergens: JSON.stringify(allergens),
      defaultBudget: budget,
      isEvalUser: true,
      profile: {
        create: {
          defaultCity: city,
          spicePref: 3,
          bio: "Automated evaluation profile",
        },
      },
      addresses: {
        create: {
          label: "Default",
          street: coords.label,
          city,
          postalCode: coords.postalCode,
          lat: coords.lat,
          lng: coords.lng,
          isDefault: true,
        },
      },
      cart: {
        create: {},
      },
    },
  });

  const token = signAuthToken(user);
  return { token, user: formatAuthUser(user) };
}

export async function getDefaultUserAddress(userId: string, addressId?: string) {
  if (addressId) {
    const addr = await prisma.address.findFirst({ where: { id: addressId, userId } });
    if (!addr) {
      throw new CommerceError("Delivery address not found for this user.", 404, "ADDRESS_NOT_FOUND");
    }
    return addr;
  }
  const existing =
    (await prisma.address.findFirst({ where: { userId, isDefault: true } })) ??
    (await prisma.address.findFirst({ where: { userId } }));
  if (existing) return existing;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  const city = normalizeCity(user?.city || "Bengaluru");
  const coords = getCityCoords(city);
  return prisma.address.create({
    data: {
      userId,
      label: "Home",
      street: coords.label,
      city,
      postalCode: coords.postalCode,
      lat: coords.lat,
      lng: coords.lng,
      isDefault: true,
    },
  });
}

export async function updateUserProfile(
  userId: string,
  input: {
    name?: string;
    city?: string;
    diet?: Diet;
    allergens?: string[];
    defaultBudget?: number;
    phone?: string;
    spicePref?: number;
  }
): Promise<AuthUser> {
  const data: Record<string, unknown> = {};
  if (input.name !== undefined) data.name = input.name.trim();
  if (input.city !== undefined) data.city = normalizeCity(input.city);
  if (input.diet !== undefined) data.diet = normalizeDiet(input.diet);
  if (input.allergens !== undefined) data.allergens = JSON.stringify(normalizeAllergens(input.allergens));
  if (input.defaultBudget !== undefined) data.defaultBudget = input.defaultBudget;

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
  });

  if (input.phone !== undefined || input.spicePref !== undefined || input.city !== undefined) {
    await prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        defaultCity: normalizeCity(input.city || updated.city),
        phone: input.phone ?? null,
        spicePref: input.spicePref ?? 3,
      },
      update: {
        ...(input.city !== undefined ? { defaultCity: normalizeCity(input.city) } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.spicePref !== undefined ? { spicePref: input.spicePref } : {}),
      },
    });
  }

  // Keep default address city aligned when user changes city if they only have one default address
  if (input.city !== undefined) {
    const city = normalizeCity(input.city);
    const coords = getCityCoords(city);
    const defAddr = await prisma.address.findFirst({ where: { userId, isDefault: true } });
    if (defAddr && defAddr.city !== city) {
      await prisma.address.update({
        where: { id: defAddr.id },
        data: { city, street: coords.label, postalCode: coords.postalCode, lat: coords.lat, lng: coords.lng },
      });
    }
  }

  return formatAuthUser(updated);
}
