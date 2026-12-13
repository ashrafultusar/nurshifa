"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { SafeUser, updateUserAccess, UserStatus } from "@/db/store";
import type { UserRole } from "@/types/next-auth";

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

  revalidatePath("/my-nursshifa-dashboard");
  return { ok: true, user: updated };
}
