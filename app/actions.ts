"use server";

import { and, eq, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db/client";
import {
  ingredients,
  inventoryItems,
  mealHistory,
  mealPlans,
  recipeIngredients,
  recipes,
  type Category,
  type Complexity,
  type InventoryStatus,
  type MealType,
  type Slot,
} from "@/lib/db/schema";
import { addDays } from "@/lib/dates";
import { getOrCreateHousehold, rotateCookToken, setDefaultServings } from "@/lib/household";
import { generatePlan } from "@/lib/planner";
import {
  getInventoryMap,
  getPlansForRange,
  getRecentHistory,
  getRecipesWithIngredients,
} from "@/lib/queries";

const CATEGORIES: Category[] = [
  "vegetable",
  "grain",
  "dairy",
  "pulse",
  "spice",
  "oil",
  "other",
];
const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "dinner"];
const COMPLEXITIES: Complexity[] = ["easy", "medium", "complex"];
const STATUSES: InventoryStatus[] = ["enough", "low", "out", "unknown"];

function asCategory(v: FormDataEntryValue | null): Category {
  const s = String(v ?? "other");
  return (CATEGORIES as string[]).includes(s) ? (s as Category) : "other";
}

function asComplexity(v: FormDataEntryValue | null): Complexity {
  const s = String(v ?? "easy");
  return (COMPLEXITIES as string[]).includes(s) ? (s as Complexity) : "easy";
}

function asStatus(v: FormDataEntryValue | null): InventoryStatus {
  const s = String(v ?? "unknown");
  return (STATUSES as string[]).includes(s) ? (s as InventoryStatus) : "unknown";
}

function parseMealTypes(formData: FormData): MealType[] {
  return MEAL_TYPES.filter((m) => formData.get(`mealType_${m}`) === "on");
}

export async function createIngredient(formData: FormData) {
  const household = await getOrCreateHousehold();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  await db.insert(ingredients).values({
    id: nanoid(),
    householdId: household.id,
    name,
    defaultUnit: String(formData.get("defaultUnit") ?? "g").trim() || "g",
    category: asCategory(formData.get("category")),
    isStaple: formData.get("isStaple") === "on",
  });
  revalidatePath("/ingredients");
  revalidatePath("/recipes");
  revalidatePath("/inventory");
}

export async function updateIngredient(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db
    .update(ingredients)
    .set({
      name: String(formData.get("name") ?? "").trim(),
      defaultUnit: String(formData.get("defaultUnit") ?? "g").trim() || "g",
      category: asCategory(formData.get("category")),
      isStaple: formData.get("isStaple") === "on",
    })
    .where(eq(ingredients.id, id));
  revalidatePath("/ingredients");
  revalidatePath("/inventory");
  revalidatePath("/grocery");
}

export async function deleteIngredient(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.delete(ingredients).where(eq(ingredients.id, id));
  revalidatePath("/ingredients");
  revalidatePath("/recipes");
  revalidatePath("/inventory");
}

export async function createRecipe(formData: FormData) {
  const household = await getOrCreateHousehold();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  const mealTypes = parseMealTypes(formData);
  if (mealTypes.length === 0) mealTypes.push("lunch");
  const baseServings = Math.max(
    1,
    Number(formData.get("baseServings") ?? 2) || 2,
  );

  const inserted = await db
    .insert(recipes)
    .values({
      id: nanoid(),
      householdId: household.id,
      name,
      mealTypes,
      baseServings,
      tags: [],
      complexity: asComplexity(formData.get("complexity")),
      isActive: true,
    })
    .returning();
  redirect(`/recipes/${inserted[0]!.id}`);
}

export async function updateRecipe(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const mealTypes = parseMealTypes(formData);
  await db
    .update(recipes)
    .set({
      name: String(formData.get("name") ?? "").trim(),
      mealTypes: mealTypes.length ? mealTypes : ["lunch"],
      baseServings: Math.max(
        1,
        Number(formData.get("baseServings") ?? 2) || 2,
      ),
      complexity: asComplexity(formData.get("complexity")),
      isActive: formData.get("isActive") === "on",
    })
    .where(eq(recipes.id, id));
  revalidatePath(`/recipes/${id}`);
  revalidatePath("/recipes");
  revalidatePath("/plan");
}

export async function deleteRecipe(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.delete(recipes).where(eq(recipes.id, id));
  redirect("/recipes");
}

export async function addRecipeIngredient(formData: FormData) {
  const recipeId = String(formData.get("recipeId") ?? "");
  const ingredientId = String(formData.get("ingredientId") ?? "");
  const quantity = Number(formData.get("quantity") ?? 0);
  const unit = String(formData.get("unit") ?? "g").trim() || "g";
  if (!recipeId || !ingredientId || !(quantity > 0)) return;

  await db.insert(recipeIngredients).values({
    id: nanoid(),
    recipeId,
    ingredientId,
    quantity,
    unit,
  });
  revalidatePath(`/recipes/${recipeId}`);
  revalidatePath("/grocery");
}

export async function removeRecipeIngredient(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const recipeId = String(formData.get("recipeId") ?? "");
  if (!id) return;
  await db.delete(recipeIngredients).where(eq(recipeIngredients.id, id));
  revalidatePath(`/recipes/${recipeId}`);
  revalidatePath("/grocery");
}

export async function setInventory(formData: FormData) {
  const ingredientId = String(formData.get("ingredientId") ?? "");
  if (!ingredientId) return;
  const status = asStatus(formData.get("status"));
  const qtyRaw = formData.get("quantity");
  const quantity =
    qtyRaw == null || qtyRaw === "" ? null : Number(qtyRaw);
  const unitRaw = formData.get("unit");
  const unit = unitRaw == null || unitRaw === "" ? null : String(unitRaw);
  const expiresRaw = formData.get("expiresAt");
  const expiresAt =
    expiresRaw == null || expiresRaw === "" ? null : String(expiresRaw);

  const existing = await db
    .select()
    .from(inventoryItems)
    .where(eq(inventoryItems.ingredientId, ingredientId))
    .limit(1);

  if (existing[0]) {
    await db
      .update(inventoryItems)
      .set({
        status,
        quantity,
        unit,
        expiresAt,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(inventoryItems.ingredientId, ingredientId));
  } else {
    await db.insert(inventoryItems).values({
      ingredientId,
      status,
      quantity,
      unit,
      expiresAt,
    });
  }
  revalidatePath("/inventory");
  revalidatePath("/grocery");
}

export async function quickInventoryStatus(formData: FormData) {
  const ingredientId = String(formData.get("ingredientId") ?? "");
  const status = asStatus(formData.get("status"));
  if (!ingredientId) return;
  const existing = await db
    .select()
    .from(inventoryItems)
    .where(eq(inventoryItems.ingredientId, ingredientId))
    .limit(1);
  if (existing[0]) {
    await db
      .update(inventoryItems)
      .set({ status, updatedAt: new Date().toISOString() })
      .where(eq(inventoryItems.ingredientId, ingredientId));
  } else {
    await db.insert(inventoryItems).values({ ingredientId, status });
  }
  revalidatePath("/inventory");
  revalidatePath("/grocery");
}

async function upsertPlanRow(
  householdId: string,
  date: string,
  patch: Partial<{
    breakfastRecipeId: string | null;
    lunchRecipeId: string | null;
    dinnerRecipeId: string | null;
    breakfastServings: number | null;
    lunchServings: number | null;
    dinnerServings: number | null;
    lockedSlots: Slot[];
    prepNote: string | null;
  }>,
) {
  const existing = await db
    .select()
    .from(mealPlans)
    .where(and(eq(mealPlans.householdId, householdId), eq(mealPlans.date, date)))
    .limit(1);
  if (existing[0]) {
    await db
      .update(mealPlans)
      .set(patch)
      .where(eq(mealPlans.id, existing[0].id));
  } else {
    await db.insert(mealPlans).values({
      id: nanoid(),
      householdId,
      date,
      lockedSlots: [],
      ...patch,
    });
  }
}

export async function setMealSlot(formData: FormData) {
  const household = await getOrCreateHousehold();
  const date = String(formData.get("date") ?? "");
  const slot = String(formData.get("slot") ?? "") as Slot;
  if (!date || !MEAL_TYPES.includes(slot)) return;
  const recipeIdRaw = String(formData.get("recipeId") ?? "");
  const recipeId = recipeIdRaw === "" ? null : recipeIdRaw;
  const patch =
    slot === "breakfast"
      ? { breakfastRecipeId: recipeId }
      : slot === "lunch"
        ? { lunchRecipeId: recipeId }
        : { dinnerRecipeId: recipeId };
  await upsertPlanRow(household.id, date, patch);
  revalidatePath("/plan");
  revalidatePath("/grocery");
  revalidatePath("/cook", "layout");
}

export async function setSlotServings(formData: FormData) {
  const household = await getOrCreateHousehold();
  const date = String(formData.get("date") ?? "");
  const slot = String(formData.get("slot") ?? "") as Slot;
  const servingsRaw = formData.get("servings");
  const servings =
    servingsRaw == null || servingsRaw === "" ? null : Number(servingsRaw);
  if (!date || !MEAL_TYPES.includes(slot)) return;
  const patch =
    slot === "breakfast"
      ? { breakfastServings: servings }
      : slot === "lunch"
        ? { lunchServings: servings }
        : { dinnerServings: servings };
  await upsertPlanRow(household.id, date, patch);
  revalidatePath("/plan");
  revalidatePath("/grocery");
  revalidatePath("/cook", "layout");
}

export async function toggleLockSlot(formData: FormData) {
  const household = await getOrCreateHousehold();
  const date = String(formData.get("date") ?? "");
  const slot = String(formData.get("slot") ?? "") as Slot;
  if (!date || !MEAL_TYPES.includes(slot)) return;

  const existing = await db
    .select()
    .from(mealPlans)
    .where(and(eq(mealPlans.householdId, household.id), eq(mealPlans.date, date)))
    .limit(1);
  const cur = existing[0]?.lockedSlots ?? [];
  const next = cur.includes(slot)
    ? cur.filter((s) => s !== slot)
    : [...cur, slot];
  await upsertPlanRow(household.id, date, { lockedSlots: next });
  revalidatePath("/plan");
}

export async function setPrepNote(formData: FormData) {
  const household = await getOrCreateHousehold();
  const date = String(formData.get("date") ?? "");
  if (!date) return;
  const note = String(formData.get("prepNote") ?? "").trim();
  await upsertPlanRow(household.id, date, {
    prepNote: note === "" ? null : note,
  });
  revalidatePath("/plan");
  revalidatePath("/cook", "layout");
}

export async function generateWeekPlan(formData: FormData) {
  const household = await getOrCreateHousehold();
  const startDate = String(formData.get("startDate") ?? "");
  if (!startDate) return;
  const endDate = addDays(startDate, 7);

  const [recipesData, inventory, history, existingPlans] = await Promise.all([
    getRecipesWithIngredients(household.id),
    getInventoryMap(household.id),
    getRecentHistory(household.id, startDate),
    getPlansForRange(household.id, startDate, endDate),
  ]);

  const existingSlots = existingPlans.flatMap((p) => {
    const out: Array<{
      date: string;
      slot: Slot;
      recipeId: string | null;
      servings: number;
      locked: boolean;
    }> = [];
    const lock = (s: Slot) => p.lockedSlots.includes(s);
    out.push({
      date: p.date,
      slot: "breakfast",
      recipeId: p.breakfastRecipeId,
      servings: p.breakfastServings ?? household.defaultServings,
      locked: lock("breakfast"),
    });
    out.push({
      date: p.date,
      slot: "lunch",
      recipeId: p.lunchRecipeId,
      servings: p.lunchServings ?? household.defaultServings,
      locked: lock("lunch"),
    });
    out.push({
      date: p.date,
      slot: "dinner",
      recipeId: p.dinnerRecipeId,
      servings: p.dinnerServings ?? household.defaultServings,
      locked: lock("dinner"),
    });
    return out;
  });

  const lockedExisting = existingSlots
    .filter((s) => s.locked && s.recipeId)
    .map((s) => ({
      date: s.date,
      slot: s.slot,
      recipeId: s.recipeId,
      servings: s.servings,
    }));

  const generated = generatePlan({
    startDate,
    days: 7,
    defaultServings: household.defaultServings,
    recipes: recipesData,
    inventory,
    history,
    existing: lockedExisting,
  });

  const byDate = new Map<
    string,
    {
      breakfastRecipeId: string | null;
      lunchRecipeId: string | null;
      dinnerRecipeId: string | null;
      breakfastServings: number | null;
      lunchServings: number | null;
      dinnerServings: number | null;
    }
  >();
  for (const s of generated) {
    const cur = byDate.get(s.date) ?? {
      breakfastRecipeId: null,
      lunchRecipeId: null,
      dinnerRecipeId: null,
      breakfastServings: null,
      lunchServings: null,
      dinnerServings: null,
    };
    if (s.slot === "breakfast") {
      cur.breakfastRecipeId = s.recipeId;
      cur.breakfastServings = s.servings;
    }
    if (s.slot === "lunch") {
      cur.lunchRecipeId = s.recipeId;
      cur.lunchServings = s.servings;
    }
    if (s.slot === "dinner") {
      cur.dinnerRecipeId = s.recipeId;
      cur.dinnerServings = s.servings;
    }
    byDate.set(s.date, cur);
  }

  for (const [date, patch] of byDate.entries()) {
    await upsertPlanRow(household.id, date, patch);
  }
  revalidatePath("/plan");
  revalidatePath("/grocery");
  revalidatePath("/cook", "layout");
}

export async function clearWeekPlan(formData: FormData) {
  const household = await getOrCreateHousehold();
  const startDate = String(formData.get("startDate") ?? "");
  if (!startDate) return;
  const endDate = addDays(startDate, 7);
  const plansInRange = await getPlansForRange(household.id, startDate, endDate);
  const idsToClear = plansInRange
    .filter((p) => p.lockedSlots.length === 0)
    .map((p) => p.id);
  if (idsToClear.length > 0) {
    await db.delete(mealPlans).where(inArray(mealPlans.id, idsToClear));
  }
  for (const p of plansInRange) {
    if (p.lockedSlots.length === 0) continue;
    await db
      .update(mealPlans)
      .set({
        breakfastRecipeId: p.lockedSlots.includes("breakfast")
          ? p.breakfastRecipeId
          : null,
        lunchRecipeId: p.lockedSlots.includes("lunch")
          ? p.lunchRecipeId
          : null,
        dinnerRecipeId: p.lockedSlots.includes("dinner")
          ? p.dinnerRecipeId
          : null,
      })
      .where(eq(mealPlans.id, p.id));
  }
  revalidatePath("/plan");
  revalidatePath("/grocery");
  revalidatePath("/cook", "layout");
}

export async function markCooked(formData: FormData) {
  const household = await getOrCreateHousehold();
  const date = String(formData.get("date") ?? "");
  const slot = String(formData.get("slot") ?? "") as Slot;
  const recipeId = String(formData.get("recipeId") ?? "");
  if (!date || !MEAL_TYPES.includes(slot) || !recipeId) return;

  const existing = await db
    .select()
    .from(mealHistory)
    .where(
      and(
        eq(mealHistory.householdId, household.id),
        eq(mealHistory.date, date),
        eq(mealHistory.slot, slot),
      ),
    )
    .limit(1);
  if (existing[0]) {
    await db
      .update(mealHistory)
      .set({ recipeId, cookedAt: new Date().toISOString() })
      .where(eq(mealHistory.id, existing[0].id));
  } else {
    await db.insert(mealHistory).values({
      id: nanoid(),
      householdId: household.id,
      date,
      slot,
      recipeId,
    });
  }
  revalidatePath("/plan");
  revalidatePath("/cook", "layout");
}

export async function markCookedByToken(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!token) return;
  const { getHouseholdByToken } = await import("@/lib/household");
  const household = await getHouseholdByToken(token);
  if (!household) return;
  const date = String(formData.get("date") ?? "");
  const slot = String(formData.get("slot") ?? "") as Slot;
  const recipeId = String(formData.get("recipeId") ?? "");
  if (!date || !MEAL_TYPES.includes(slot) || !recipeId) return;

  const existing = await db
    .select()
    .from(mealHistory)
    .where(
      and(
        eq(mealHistory.householdId, household.id),
        eq(mealHistory.date, date),
        eq(mealHistory.slot, slot),
      ),
    )
    .limit(1);
  if (existing[0]) {
    await db
      .update(mealHistory)
      .set({ recipeId, cookedAt: new Date().toISOString() })
      .where(eq(mealHistory.id, existing[0].id));
  } else {
    await db.insert(mealHistory).values({
      id: nanoid(),
      householdId: household.id,
      date,
      slot,
      recipeId,
    });
  }
  revalidatePath(`/cook/${token}`);
}

export async function updateHouseholdServings(formData: FormData) {
  const household = await getOrCreateHousehold();
  const servings = Math.max(1, Number(formData.get("defaultServings") ?? 2));
  await setDefaultServings(household.id, servings);
  revalidatePath("/settings");
}

export async function rotateToken() {
  const household = await getOrCreateHousehold();
  await rotateCookToken(household.id);
  revalidatePath("/settings");
}
