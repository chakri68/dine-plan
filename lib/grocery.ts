import type { Category, InventoryStatus } from "./db/schema";
import type { PlannedSlot, PlannerRecipe } from "./planner";
import { quantityToBuy } from "./units";

export type GroceryInput = {
  plan: PlannedSlot[];
  recipes: PlannerRecipe[];
  ingredients: Array<{
    id: string;
    name: string;
    category: Category;
    isStaple: boolean;
    defaultUnit: string;
  }>;
  inventory: Map<
    string,
    {
      quantity: number | null;
      unit: string | null;
      status: InventoryStatus;
    }
  >;
};

export type GroceryItem = {
  ingredientId: string;
  name: string;
  category: Category;
  isStaple: boolean;
  requiredQuantity: number;
  availableQuantity: number | null;
  unit: string;
  unitsMatch: boolean;
  quantityToBuy: number;
  status: InventoryStatus;
};

export function buildGroceryList(input: GroceryInput): GroceryItem[] {
  const recipesById = new Map(input.recipes.map((r) => [r.id, r]));
  const required = new Map<string, { qty: number; unit: string }>();

  for (const slot of input.plan) {
    if (!slot.recipeId) continue;
    const recipe = recipesById.get(slot.recipeId);
    if (!recipe) continue;
    const scale = slot.servings / Math.max(1, recipe.baseServings);
    for (const ri of recipe.ingredients) {
      const existing = required.get(ri.ingredientId);
      if (existing && existing.unit === ri.unit) {
        existing.qty += ri.quantity * scale;
      } else if (!existing) {
        required.set(ri.ingredientId, {
          qty: ri.quantity * scale,
          unit: ri.unit,
        });
      }
    }
  }

  const items: GroceryItem[] = [];
  for (const ing of input.ingredients) {
    const need = required.get(ing.id);
    if (!need) continue;
    const inv = input.inventory.get(ing.id);
    const unitsMatch = !!inv?.unit && inv.unit === need.unit;
    const available =
      inv?.quantity != null && unitsMatch ? inv.quantity : null;
    const status: InventoryStatus = inv?.status ?? "unknown";

    let toBuy = quantityToBuy(need.qty, available, unitsMatch);
    if (ing.isStaple && (status === "enough" || status === "unknown")) {
      toBuy = 0;
    }
    if (toBuy <= 0) continue;

    items.push({
      ingredientId: ing.id,
      name: ing.name,
      category: ing.category,
      isStaple: ing.isStaple,
      requiredQuantity: Math.round(need.qty * 100) / 100,
      availableQuantity: available,
      unit: need.unit,
      unitsMatch,
      quantityToBuy: toBuy,
      status,
    });
  }

  items.sort((a, b) => {
    if (a.category !== b.category) return a.category.localeCompare(b.category);
    return a.name.localeCompare(b.name);
  });
  return items;
}

export function groupByCategory(
  items: GroceryItem[],
): Array<{ category: Category; items: GroceryItem[] }> {
  const map = new Map<Category, GroceryItem[]>();
  for (const item of items) {
    const arr = map.get(item.category) ?? [];
    arr.push(item);
    map.set(item.category, arr);
  }
  return Array.from(map.entries()).map(([category, items]) => ({
    category,
    items,
  }));
}
