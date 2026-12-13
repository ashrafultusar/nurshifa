"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { createUser, SafeUser } from "@/db/store";
import {
  EMAIL_REGEX,
  normalizeEmail,
  sanitizeText,
  validatePasswordStrength,
} from "@/lib/validation";
import type { UserRole } from "@/types/next-auth";

export async function registerUserAction(input: {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}): Promise<{ ok: boolean; user?: SafeUser; message?: string; error?: string }> {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return {
      ok: false,
      error:
        "Unauthorized: Public registration is disabled. New admins can only be added inside the Admin Panel.",
    };
  }

  try {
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

    const user = await createUser({
      name,
      email,
      password,
      role,
      actorEmail: session.user.email ?? "admin",
    });

    revalidatePath("/my-nursshifa-dashboard", "layout");
    return {
      ok: true,
      user,
      message:
        role === "admin"
          ? "New Admin account created successfully."
          : "User account created successfully.",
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
      error: "Unable to create account right now.",
    };
  }
}
