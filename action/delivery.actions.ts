"use server";

import { revalidatePath, updateTag } from "next/cache";
import { auth } from "@/auth";
import type { DeliveryArea } from "@/data/product";
import {
  createDeliveryArea,
  deleteDeliveryArea,
  updateDeliveryArea,
} from "@/db/store";
import { sanitizeText } from "@/lib/validation";

async function requireAdminEmail(): Promise<string | null> {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") {
    return null;
  }
  return session.user.email ?? "admin";
}

export async function createDeliveryAreaAction(input: {
  label: string;
  charge: number;
  estimatedDays?: string;
  sortOrder?: number;
  isActive?: boolean;
}): Promise<{ ok: boolean; area?: DeliveryArea; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  const label = sanitizeText(input.label, 60);
  const charge = Number(input.charge);
  const estimatedDays = sanitizeText(input.estimatedDays, 40) || "1-3 Days";
  const sortOrder = Number(input.sortOrder ?? 10);
  const isActive = input.isActive !== false;

  if (!label || !Number.isFinite(charge) || charge < 0) {
    return {
      ok: false,
      error: "Valid delivery zone label and non-negative charge required.",
    };
  }

  const area = await createDeliveryArea({
    label,
    charge,
    estimatedDays,
    sortOrder: Number.isFinite(sortOrder) ? sortOrder : 10,
    isActive,
    actorEmail,
  });

  updateTag("storefront");
  revalidatePath("/");
  revalidatePath("/my-nursshifa-dashboard", "layout");
  return { ok: true, area };
}

export async function updateDeliveryAreaAction(
  areaId: string,
  patch: {
    label?: string;
    charge?: number;
    estimatedDays?: string;
    sortOrder?: number;
    isActive?: boolean;
  }
): Promise<{ ok: boolean; area?: DeliveryArea; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  const label =
    typeof patch.label === "string"
      ? sanitizeText(patch.label, 60)
      : undefined;
  const charge =
    patch.charge !== undefined ? Number(patch.charge) : undefined;
  const estimatedDays =
    typeof patch.estimatedDays === "string"
      ? sanitizeText(patch.estimatedDays, 40)
      : undefined;
  const sortOrder =
    patch.sortOrder !== undefined ? Number(patch.sortOrder) : undefined;
  const isActive =
    typeof patch.isActive === "boolean" ? patch.isActive : undefined;

  if (charge !== undefined && (!Number.isFinite(charge) || charge < 0)) {
    return { ok: false, error: "Delivery charge must be zero or positive." };
  }

  try {
    const area = await updateDeliveryArea(
      areaId,
      { label, charge, estimatedDays, sortOrder, isActive },
      actorEmail
    );
    if (!area) {
      return { ok: false, error: "Delivery zone not found." };
    }

    updateTag("storefront");
    revalidatePath("/");
    revalidatePath("/my-nursshifa-dashboard", "layout");
    return { ok: true, area };
  } catch (err) {
    if (err instanceof Error && err.message === "LAST_ACTIVE_DELIVERY") {
      return {
        ok: false,
        error: "At least one delivery zone must remain active.",
      };
    }
    return { ok: false, error: "Failed to update delivery zone." };
  }
}

export async function deleteDeliveryAreaAction(
  areaId: string
): Promise<{ ok: boolean; error?: string }> {
  const actorEmail = await requireAdminEmail();
  if (!actorEmail) {
    return { ok: false, error: "Unauthorized: Admin access required." };
  }

  try {
    const deleted = await deleteDeliveryArea(areaId, actorEmail);
    if (!deleted) {
      return { ok: false, error: "Delivery zone not found." };
    }

    updateTag("storefront");
    revalidatePath("/");
    revalidatePath("/my-nursshifa-dashboard", "layout");
    return { ok: true };
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message === "LAST_DELIVERY_ZONE" ||
        err.message === "LAST_ACTIVE_DELIVERY")
    ) {
      return {
        ok: false,
        error: "At least one active delivery zone is required.",
      };
    }
    return { ok: false, error: "Failed to delete delivery zone." };
  }
}
