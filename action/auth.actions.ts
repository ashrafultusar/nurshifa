"use server";

import crypto from "node:crypto";
import { createUser, SafeUser } from "@/db/store";
import { checkRateLimit, recordFailedAttempt } from "@/lib/rate-limit";
import {
  EMAIL_REGEX,
  normalizeEmail,
  sanitizeText,
  validatePasswordStrength,
} from "@/lib/validation";
import type { UserRole } from "@/types/next-auth";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function registerUserAction(input: {
  name: string;
  email: string;
  password: string;
  inviteCode?: string;
}): Promise<{ ok: boolean; user?: SafeUser; message?: string; error?: string }> {
  try {
    const name = sanitizeText(input.name, 80);
    const email = normalizeEmail(sanitizeText(input.email, 120));
    const password = typeof input.password === "string" ? input.password : "";
    const inviteCode = sanitizeText(input.inviteCode, 64);

    if (name.length < 2) {
      return { ok: false, error: "Full name must be at least 2 characters." };
    }

    if (!EMAIL_REGEX.test(email)) {
      return { ok: false, error: "Please enter a valid email address." };
    }

    const rate = checkRateLimit(`register:${email}`);
    if (!rate.allowed) {
      return {
        ok: false,
        error: `Too many registration attempts. Try again in ${rate.retryAfterSeconds}s.`,
      };
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return { ok: false, error: passwordError };
    }

    let role: UserRole = "user";
    if (inviteCode.length > 0) {
      const expectedCode = process.env.ADMIN_INVITE_CODE ?? "";
      if (!expectedCode || !safeCompare(inviteCode, expectedCode)) {
        recordFailedAttempt(`register:${email}`);
        return { ok: false, error: "Invalid Admin Invite Code." };
      }
      role = "admin";
    }

    const user = await createUser({ name, email, password, role });
    return {
      ok: true,
      user,
      message:
        role === "admin"
          ? "Admin account created successfully."
          : "Account created successfully. You can now sign in.",
    };
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return {
        ok: false,
        error: "An account with this email already exists.",
      };
    }
    return {
      ok: false,
      error: "Unable to process registration right now.",
    };
  }
}
