"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { createUser, SafeUser, updateUserAccess, UserStatus } from "@/db/store";
import {
  EMAIL_REGEX,
  normalizeEmail,
  sanitizeText,
  validatePasswordStrength,
} from "@/lib/validation";
import type { UserRole } from "@/types/next-auth";

export async function createUserByAdminAction(input: {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}): Promise<{ ok: boolean; user?: SafeUser; error?: string }> {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  const name = sanitizeText(input.name, 80);
  const email = normalizeEmail(sanitizeText(input.email, 120));
  const password = typeof input.password === "string" ? input.password : "";
  const role: UserRole = input.role === "user" ? "user" : "admin";

  if (name.length < 2) {
    return { ok: false, error: "Full name must be at least 2 characters." };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    return { ok: false, error: passwordError };
  }

  try {
    const user = await createUser({
      name,
      email,
      password,
      role,
      actorEmail: session.user.email ?? "admin",
    });

    revalidatePath("/my-nursshifa-dashboard", "layout");
    return { ok: true, user };
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return {
        ok: false,
        error: "An account with this email already exists.",
      };
    }
    return { ok: false, error: "Failed to create account." };
  }
}

export async function updateUserAccessAction(
  userId: string,
  patch: { role?: UserRole; status?: UserStatus }
): Promise<{ ok: boolean; user?: SafeUser; error?: string }> {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  if (userId === session.user.id) {
    return {
      ok: false,
      error: "You cannot modify or suspend your own active admin account.",
    };
  }

  const role =
    patch.role === "admin" || patch.role === "user" ? patch.role : undefined;
  const status =
    patch.status === "active" || patch.status === "suspended"
      ? patch.status
      : undefined;

  if (!role && !status) {
    return { ok: false, error: "No valid role or status update provided." };
  }

  const updated = await updateUserAccess(
    userId,
    { role, status },
    session.user.email ?? "admin"
  );
  if (!updated) {
    return { ok: false, error: "User not found." };
  }

  revalidatePath("/my-nursshifa-dashboard", "layout");
  return { ok: true, user: updated };
}
