import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { ingredients, type Slot } from "@/lib/db/schema";
import { addDays, formatDate, todayIso, weekStart } from "@/lib/dates";
import { getOrCreateHousehold } from "@/lib/household";
import {
  getInventoryMap,
  getPlansForRange,
  getRecipesWithIngredients,
} from "@/lib/queries";
import { buildGroceryList, groupByCategory } from "@/lib/grocery";
import { formatQty } from "@/lib/units";

export const dynamic = "force-dynamic";

export default async function GroceryPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const sp = await searchParams;
  const start = sp.week ? sp.week : weekStart(todayIso());
  const end = addDays(start, 7);
  const household = await getOrCreateHousehold();

  const [recipesData, plans, inventory, ingRows] = await Promise.all([
    getRecipesWithIngredients(household.id),
    getPlansForRange(household.id, start, end),
    getInventoryMap(household.id),
    db
      .select()
      .from(ingredients)
      .where(eq(ingredients.householdId, household.id)),
  ]);

  const planSlots = plans.flatMap((p) => {
    const out: Array<{
      date: string;
      slot: Slot;
      recipeId: string | null;
      servings: number;
    }> = [];
    out.push({
      date: p.date,
      slot: "breakfast",
      recipeId: p.breakfastRecipeId,
      servings: p.breakfastServings ?? household.defaultServings,
    });
    out.push({
      date: p.date,
      slot: "lunch",
      recipeId: p.lunchRecipeId,
      servings: p.lunchServings ?? household.defaultServings,
    });
    out.push({
      date: p.date,
      slot: "dinner",
      recipeId: p.dinnerRecipeId,
      servings: p.dinnerServings ?? household.defaultServings,
    });
    return out;
  });

  const items = buildGroceryList({
    plan: planSlots,
    recipes: recipesData,
    ingredients: ingRows.map((i) => ({
      id: i.id,
      name: i.name,
      category: i.category as never,
      isStaple: i.isStaple,
      defaultUnit: i.defaultUnit,
    })),
    inventory,
  });

  const grouped = groupByCategory(items);
  const totalToBuy = items.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Grocery list</h1>
        <span className="text-xs text-zinc-500">
          {formatDate(start)} – {formatDate(addDays(start, 6))} ·{" "}
          {totalToBuy} items
        </span>
      </div>

      {totalToBuy === 0 ? (
        <p className="rounded-lg border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
          Nothing to buy. Either there&apos;s no plan, or inventory already
          covers it.
        </p>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <div
              key={group.category}
              className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="border-b border-zinc-200 px-4 py-2 text-sm font-medium uppercase tracking-wide text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
                {group.category}
              </div>
              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {group.items.map((item) => (
                  <li
                    key={item.ingredientId}
                    className="flex items-center justify-between gap-3 px-4 py-2 text-sm"
                  >
                    <span>
                      <span className="font-medium">{item.name}</span>
                      {item.isStaple && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                          staple
                        </span>
                      )}
                      {!item.unitsMatch && (
                        <span className="ml-2 text-xs text-zinc-500">
                          (unit mismatch — assumed full need)
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-sm">
                      {formatQty(item.quantityToBuy, item.unit)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
