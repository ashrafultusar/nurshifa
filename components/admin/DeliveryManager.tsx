"use client";

import React, { useState } from "react";
import {
  createDeliveryAreaAction,
  deleteDeliveryAreaAction,
  updateDeliveryAreaAction,
} from "@/action/delivery.actions";
import type { DeliveryArea } from "@/data/product";

interface DeliveryManagerProps {
  deliveryAreas: DeliveryArea[];
  onAreasChanged: (areas: DeliveryArea[]) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export function DeliveryManager({
  deliveryAreas,
  onAreasChanged,
  onNotify,
}: DeliveryManagerProps) {
  const [newLabel, setNewLabel] = useState("");
  const [newCharge, setNewCharge] = useState("80");
  const [newDays, setNewDays] = useState("1-3 Days");
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editCharge, setEditCharge] = useState("");
  const [editDays, setEditDays] = useState("");
  const [editSort, setEditSort] = useState("1");
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating || !newLabel.trim()) return;
    setCreating(true);

    try {
      const data = await createDeliveryAreaAction({
        label: newLabel.trim(),
        charge: Number(newCharge),
        estimatedDays: newDays.trim() || "1-3 Days",
        sortOrder: deliveryAreas.length + 1,
        isActive: true,
      });
      if (!data.ok || !data.area) {
        onNotify(data.error ?? "Failed to create delivery zone", "error");
        return;
      }
      onAreasChanged([...deliveryAreas, data.area]);
      setNewLabel("");
      setNewCharge("80");
      setNewDays("1-3 Days");
      onNotify(`Added delivery zone "${data.area.label}"`);
    } catch {
      onNotify("Network error while adding delivery zone", "error");
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (area: DeliveryArea) => {
    setEditingId(area.id);
    setEditLabel(area.label);
    setEditCharge(String(area.charge));
    setEditDays(area.estimatedDays ?? "1-3 Days");
    setEditSort(String(area.sortOrder ?? 1));
  };

  const handleSaveEdit = async (areaId: string) => {
    setBusyId(areaId);
    try {
      const data = await updateDeliveryAreaAction(areaId, {
        label: editLabel.trim(),
        charge: Number(editCharge),
        estimatedDays: editDays.trim(),
        sortOrder: Number(editSort),
      });
      if (!data.ok || !data.area) {
        onNotify(data.error ?? "Failed to update delivery zone", "error");
        return;
      }
      const next = deliveryAreas
        .map((a) => (a.id === areaId ? data.area! : a))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
      onAreasChanged(next);
      setEditingId(null);
      onNotify(`Updated "${data.area.label}"`);
    } catch {
      onNotify("Network error while updating zone", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (area: DeliveryArea) => {
    setBusyId(area.id);
    try {
      const data = await updateDeliveryAreaAction(area.id, {
        isActive: !(area.isActive !== false),
      });
      if (!data.ok || !data.area) {
        onNotify(data.error ?? "Unable to toggle zone status", "error");
        return;
      }
      onAreasChanged(
        deliveryAreas.map((a) => (a.id === area.id ? data.area! : a))
      );
      onNotify(
        `${data.area.label} is now ${data.area.isActive ? "Active" : "Hidden"} on storefront`
      );
    } catch {
      onNotify("Network error while toggling zone", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (area: DeliveryArea) => {
    setBusyId(area.id);
    try {
      const data = await deleteDeliveryAreaAction(area.id);
      if (!data.ok) {
        onNotify(data.error ?? "Unable to delete delivery zone", "error");
        return;
      }
      onAreasChanged(deliveryAreas.filter((a) => a.id !== area.id));
      onNotify(`Deleted delivery zone "${area.label}"`);
    } catch {
      onNotify("Network error while deleting zone", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add New Delivery Zone */}
      <form
        onSubmit={handleCreate}
        className="rounded-xl border border-[#dfe3e8] bg-white p-5"
      >
        <h2 className="text-[18px] font-bold text-[#212b36]">
          Add Delivery Zone
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[#637381]">
          Active zones update live on the checkout page and server-side order pricing.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Zone name (e.g. Express Dhaka)"
            className="h-11 rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none sm:col-span-2"
          />
          <input
            type="number"
            min={0}
            required
            value={newCharge}
            onChange={(e) => setNewCharge(e.target.value)}
            placeholder="Charge (৳)"
            className="h-11 rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] font-semibold text-[#159758] focus:border-[#159758] focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={newDays}
              onChange={(e) => setNewDays(e.target.value)}
              placeholder="1-2 Days"
              className="h-11 w-full rounded-lg border border-[#dfe3e8] px-3.5 text-[14.5px] text-[#212b36] focus:border-[#159758] focus:outline-none"
            />
            <button
              type="submit"
              disabled={creating}
              className="h-11 shrink-0 cursor-pointer rounded-lg bg-[#159758] px-4 text-[14px] font-bold text-white hover:bg-[#007b55] disabled:opacity-60"
            >
              {creating ? "Adding..." : "+ Add"}
            </button>
          </div>
        </div>
      </form>

      {/* Existing Delivery Zones */}
      <div className="overflow-hidden rounded-xl border border-[#dfe3e8] bg-white">
        <div className="border-b border-[#dfe3e8] px-5 py-4">
          <h2 className="text-[18px] font-bold text-[#212b36]">
            Delivery Charge Zones ({deliveryAreas.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14.5px]">
            <thead className="bg-[#f4f6f8] text-[13px] text-[#637381]">
              <tr>
                <th className="px-5 py-3 font-semibold">Zone Label</th>
                <th className="px-5 py-3 font-semibold">Charge (৳)</th>
                <th className="px-5 py-3 font-semibold">Est. Delivery</th>
                <th className="px-5 py-3 font-semibold">Order</th>
                <th className="px-5 py-3 font-semibold">Visibility</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dfe3e8]">
              {deliveryAreas.map((area) => {
                const isEditing = editingId === area.id;
                const isActive = area.isActive !== false;
                return (
                  <tr key={area.id} className="hover:bg-[#f9fafb]">
                    <td className="px-5 py-3.5 font-semibold text-[#212b36]">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          className="h-8 w-full rounded border border-[#dfe3e8] px-2 text-[13px]"
                        />
                      ) : (
                        area.label
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#159758]">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          value={editCharge}
                          onChange={(e) => setEditCharge(e.target.value)}
                          className="h-8 w-24 rounded border border-[#dfe3e8] px-2 text-[13px]"
                        />
                      ) : (
                        `৳${area.charge}`
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[#637381]">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDays}
                          onChange={(e) => setEditDays(e.target.value)}
                          className="h-8 w-28 rounded border border-[#dfe3e8] px-2 text-[13px]"
                        />
                      ) : (
                        area.estimatedDays || "1-3 Days"
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[#637381]">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editSort}
                          onChange={(e) => setEditSort(e.target.value)}
                          className="h-8 w-16 rounded border border-[#dfe3e8] px-2 text-[13px]"
                        />
                      ) : (
                        area.sortOrder ?? 1
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        disabled={busyId === area.id}
                        onClick={() => handleToggleActive(area)}
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isActive
                            ? "bg-[#00ab551f] text-[#007b55]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {isActive ? "Active" : "Hidden"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              disabled={busyId === area.id}
                              onClick={() => handleSaveEdit(area.id)}
                              className="h-8 cursor-pointer rounded-md bg-[#159758] px-3 text-[12px] font-semibold text-white hover:bg-[#007b55]"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="h-8 cursor-pointer rounded-md border border-[#dfe3e8] px-2.5 text-[12px] font-semibold text-[#637381]"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(area)}
                              className="h-8 cursor-pointer rounded-md border border-[#dfe3e8] px-2.5 text-[12px] font-semibold text-[#212b36] hover:bg-[#f4f6f8]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={busyId === area.id}
                              onClick={() => handleDelete(area)}
                              className="h-8 cursor-pointer rounded-md bg-rose-50 px-2.5 text-[12px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
