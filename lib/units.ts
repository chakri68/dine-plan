import type { InventoryStatus } from "./db/schema";

export const STATUS_LABEL: Record<InventoryStatus, string> = {
  enough: "Enough",
  low: "Low",
  out: "Out",
  unknown: "Unknown",
};

export const STATUS_ORDER: InventoryStatus[] = [
  "enough",
  "low",
  "out",
  "unknown",
];

export function statusToInventoryScore(status: InventoryStatus): number {
  switch (status) {
    case "enough":
      return 1;
    case "low":
      return 0.5;
    case "unknown":
      return 0.5;
    case "out":
      return 0;
  }
}

export type AvailabilityCheck = {
  required: number;
  unit: string;
  available: number | null;
  availableUnit: string | null;
  status: InventoryStatus;
};

export function fractionAvailable(check: AvailabilityCheck): number {
  if (check.available != null && check.availableUnit === check.unit) {
    if (check.required <= 0) return 1;
    return Math.min(1, check.available / check.required);
  }
  return statusToInventoryScore(check.status);
}

export function quantityToBuy(
  required: number,
  available: number | null,
  unitsMatch: boolean,
): number {
  if (!unitsMatch || available == null) return required;
  const need = required - available;
  return need > 0 ? Math.ceil(need * 100) / 100 : 0;
}

export function formatQty(qty: number, unit: string): string {
  const rounded = Math.round(qty * 100) / 100;
  return `${rounded}${unit === "piece" ? " pcs" : unit}`;
}
