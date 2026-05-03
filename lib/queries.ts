import "server-only";
import { and, eq, gte, inArray, lt } from "drizzle-orm";
import { db } from "./db/client";
import {
  ingredients,
  inventoryItems,
  mealHistory,
  mealPlans,
  recipeIngredients,
  recipes,
  type InventoryStatus,
} from "./db/schema";
import type { PlannerInventory, PlannerRecipe } from "./planner";
import { addDays } from "./dates";

export async function getRecipesWithIngredients(
  householdId: string,
): Promise<PlannerRecipe[]> {
  const rs = await db
    .select()
    .from(recipes)
    .where(eq(recipes.householdId, householdId));
  if (rs.length === 0) return [];

  const ris = await db
    .select()
    .from(recipeIngredients)
    .where(
      inArray(
        recipeIngredients.recipeId,
        rs.map((r) => r.id),
      ),
    );

  const byRecipe = new Map<string, typeof ris>();
  for (const ri of ris) {
    const arr = byRecipe.get(ri.recipeId) ?? [];
    arr.push(ri);
    byRecipe.set(ri.recipeId, arr);
  }

  return rs.map((r) => ({
    id: r.id,
    name: r.name,
    mealTypes: r.mealTypes,
    baseServings: r.baseServings,
    complexity: r.complexity as PlannerRecipe["complexity"],
    isActive: r.isActive,
    ingredients: (byRecipe.get(r.id) ?? []).map((ri) => ({
      ingredientId: ri.ingredientId,
      quantity: ri.quantity,
      unit: ri.unit,
    })),
  }));
}

export async function getInventoryMap(
  householdId: string,
): Promise<PlannerInventory> {
  const rows = await db
    .select({
      ingredientId: inventoryItems.ingredientId,
      quantity: inventoryItems.quantity,
      unit: inventoryItems.unit,
      status: inventoryItems.status,
      expiresAt: inventoryItems.expiresAt,
    })
    .from(inventoryItems)
    .innerJoin(ingredients, eq(ingredients.id, inventoryItems.ingredientId))
    .where(eq(ingredients.householdId, householdId));

  const map: PlannerInventory = new Map();
  for (const r of rows) {
    map.set(r.ingredientId, {
      quantity: r.quantity,
      unit: r.unit,
      status: r.status as InventoryStatus,
      expiresAt: r.expiresAt,
    });
  }
  return map;
}

export async function getRecentHistory(
  householdId: string,
  beforeDate: string,
  days = 21,
) {
  const since = addDays(beforeDate, -days);
  return db
    .select({
      date: mealHistory.date,
      recipeId: mealHistory.recipeId,
    })
    .from(mealHistory)
    .where(
      and(
        eq(mealHistory.householdId, householdId),
        gte(mealHistory.date, since),
        lt(mealHistory.date, beforeDate),
      ),
    );
}

export async function getPlansForRange(
  householdId: string,
  startDate: string,
  endDateExclusive: string,
) {
  return db
    .select()
    .from(mealPlans)
    .where(
      and(
        eq(mealPlans.householdId, householdId),
        gte(mealPlans.date, startDate),
        lt(mealPlans.date, endDateExclusive),
      ),
    );
}
