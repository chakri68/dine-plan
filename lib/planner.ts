import type {
  Complexity,
  InventoryStatus,
  MealType,
  Slot,
} from "./db/schema";
import { fractionAvailable } from "./units";

export type PlannerRecipe = {
  id: string;
  name: string;
  mealTypes: MealType[];
  baseServings: number;
  complexity: Complexity;
  isActive: boolean;
  ingredients: Array<{
    ingredientId: string;
    quantity: number;
    unit: string;
  }>;
};

export type PlannerInventory = Map<
  string,
  {
    quantity: number | null;
    unit: string | null;
    status: InventoryStatus;
    expiresAt: string | null;
  }
>;

export type PlannerHistoryEntry = {
  date: string;
  recipeId: string;
};

export type PlannedSlot = {
  date: string;
  slot: Slot;
  recipeId: string | null;
  servings: number;
};

export type PlannerInput = {
  startDate: string;
  days: number;
  defaultServings: number;
  recipes: PlannerRecipe[];
  inventory: PlannerInventory;
  history: PlannerHistoryEntry[];
  existing?: PlannedSlot[];
};

const SLOTS: Slot[] = ["breakfast", "lunch", "dinner"];
const COMPLEXITY_PENALTY: Record<Complexity, number> = {
  easy: 0,
  medium: 0.2,
  complex: 0.5,
};

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  const da = new Date(`${a}T00:00:00Z`).getTime();
  const db = new Date(`${b}T00:00:00Z`).getTime();
  return Math.round((db - da) / (1000 * 60 * 60 * 24));
}

function inventoryScore(
  recipe: PlannerRecipe,
  servings: number,
  inventory: PlannerInventory,
): number {
  if (recipe.ingredients.length === 0) return 0.5;
  const scale = servings / Math.max(1, recipe.baseServings);
  let total = 0;
  for (const ri of recipe.ingredients) {
    const inv = inventory.get(ri.ingredientId);
    total += fractionAvailable({
      required: ri.quantity * scale,
      unit: ri.unit,
      available: inv?.quantity ?? null,
      availableUnit: inv?.unit ?? null,
      status: inv?.status ?? "unknown",
    });
  }
  return total / recipe.ingredients.length;
}

function varietyScore(
  recipe: PlannerRecipe,
  date: string,
  history: PlannerHistoryEntry[],
  pickedSoFar: PlannedSlot[],
): number {
  const all = [
    ...history,
    ...pickedSoFar
      .filter((s) => s.recipeId)
      .map((s) => ({ date: s.date, recipeId: s.recipeId as string })),
  ];
  let nearestDelta = Infinity;
  for (const h of all) {
    if (h.recipeId !== recipe.id) continue;
    const delta = daysBetween(h.date, date);
    if (delta < 0) continue;
    nearestDelta = Math.min(nearestDelta, delta);
  }
  if (nearestDelta === Infinity) return 1;
  if (nearestDelta < 3) return -2 + nearestDelta * 0.3;
  return Math.min(1, nearestDelta / 14);
}

function freshnessScore(
  recipe: PlannerRecipe,
  date: string,
  inventory: PlannerInventory,
): number {
  let bonus = 0;
  for (const ri of recipe.ingredients) {
    const inv = inventory.get(ri.ingredientId);
    if (!inv?.expiresAt) continue;
    const days = daysBetween(date, inv.expiresAt);
    if (days >= 0 && days <= 5) bonus += 0.2;
  }
  return Math.min(1, bonus);
}

function complexityPenalty(
  recipe: PlannerRecipe,
  date: string,
  pickedSoFar: PlannedSlot[],
  recipesById: Map<string, PlannerRecipe>,
): number {
  const sameDayHasComplex = pickedSoFar.some((p) => {
    if (p.date !== date || !p.recipeId) return false;
    const r = recipesById.get(p.recipeId);
    return r?.complexity === "complex";
  });
  let penalty = COMPLEXITY_PENALTY[recipe.complexity];
  if (sameDayHasComplex && recipe.complexity !== "easy") penalty += 0.5;
  return penalty;
}

function consumeInventory(
  recipe: PlannerRecipe,
  servings: number,
  inventory: PlannerInventory,
): void {
  const scale = servings / Math.max(1, recipe.baseServings);
  for (const ri of recipe.ingredients) {
    const inv = inventory.get(ri.ingredientId);
    if (!inv) continue;
    if (inv.quantity != null && inv.unit === ri.unit) {
      const next = inv.quantity - ri.quantity * scale;
      inventory.set(ri.ingredientId, {
        ...inv,
        quantity: Math.max(0, next),
        status: next <= 0 ? "out" : next < ri.quantity ? "low" : inv.status,
      });
    } else if (inv.status === "enough") {
      inventory.set(ri.ingredientId, { ...inv, status: "low" });
    } else if (inv.status === "low") {
      inventory.set(ri.ingredientId, { ...inv, status: "out" });
    }
  }
}

export function generatePlan(input: PlannerInput): PlannedSlot[] {
  const recipesById = new Map(input.recipes.map((r) => [r.id, r]));
  const virtualInv: PlannerInventory = new Map();
  for (const [k, v] of input.inventory) virtualInv.set(k, { ...v });

  const existingByKey = new Map(
    (input.existing ?? []).map((s) => [`${s.date}|${s.slot}`, s]),
  );
  const result: PlannedSlot[] = [];

  for (let i = 0; i < input.days; i++) {
    const date = addDays(input.startDate, i);
    for (const slot of SLOTS) {
      const key = `${date}|${slot}`;
      const existing = existingByKey.get(key);
      if (existing && existing.recipeId) {
        result.push(existing);
        const r = recipesById.get(existing.recipeId);
        if (r) consumeInventory(r, existing.servings, virtualInv);
        continue;
      }

      const servings = existing?.servings ?? input.defaultServings;
      const eligible = input.recipes.filter(
        (r) => r.isActive && r.mealTypes.includes(slot),
      );

      let bestScore = -Infinity;
      let bestRecipe: PlannerRecipe | null = null;
      for (const recipe of eligible) {
        const variety = varietyScore(recipe, date, input.history, result);
        const inv = inventoryScore(recipe, servings, virtualInv);
        const fresh = freshnessScore(recipe, date, virtualInv);
        const penalty = complexityPenalty(recipe, date, result, recipesById);
        const jitter = Math.random() * 0.05;
        const score = inv + variety + fresh - penalty + jitter;
        if (score > bestScore) {
          bestScore = score;
          bestRecipe = recipe;
        }
      }

      result.push({
        date,
        slot,
        recipeId: bestRecipe?.id ?? null,
        servings,
      });
      if (bestRecipe) consumeInventory(bestRecipe, servings, virtualInv);
    }
  }
  return result;
}
