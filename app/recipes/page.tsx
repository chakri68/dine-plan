import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { recipes } from "@/lib/db/schema";
import { getOrCreateHousehold } from "@/lib/household";
import { createRecipe } from "../actions";

export const dynamic = "force-dynamic";

export default async function RecipesPage() {
  const household = await getOrCreateHousehold();
  const rows = await db
    .select()
    .from(recipes)
    .where(eq(recipes.householdId, household.id))
    .orderBy(recipes.name);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Recipes</h1>

      <form
        action={createRecipe}
        className="grid grid-cols-1 gap-3 rounded-lg border border-zinc-200 bg-white p-4 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <input
          name="name"
          required
          placeholder="Poha"
          className="col-span-1 rounded border border-zinc-300 px-2 py-1 text-sm sm:col-span-2 dark:border-zinc-700 dark:bg-zinc-800"
        />
        <div className="flex flex-wrap gap-3 text-sm">
          <label className="flex items-center gap-1">
            <input type="checkbox" name="mealType_breakfast" /> Breakfast
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              name="mealType_lunch"
              defaultChecked
            />{" "}
            Lunch
          </label>
          <label className="flex items-center gap-1">
            <input type="checkbox" name="mealType_dinner" /> Dinner
          </label>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            Servings
            <input
              type="number"
              name="baseServings"
              defaultValue={2}
              min={1}
              className="w-16 rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-800"
            />
          </label>
          <select
            name="complexity"
            defaultValue="easy"
            className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-800"
          >
            <option value="easy">easy</option>
            <option value="medium">medium</option>
            <option value="complex">complex</option>
          </select>
        </div>
        <button
          type="submit"
          className="col-span-1 rounded bg-zinc-900 px-3 py-1.5 text-sm text-white sm:col-span-2 dark:bg-zinc-100 dark:text-zinc-900"
        >
          Add recipe
        </button>
      </form>

      <ul className="divide-y divide-zinc-200 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
        {rows.map((r) => (
          <li key={r.id}>
            <Link
              href={`/recipes/${r.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <div>
                <div className="font-medium">{r.name}</div>
                <div className="text-xs text-zinc-500">
                  {r.mealTypes.join(", ")} · serves {r.baseServings} ·{" "}
                  {r.complexity}
                  {!r.isActive && " · inactive"}
                </div>
              </div>
              <span className="text-zinc-400">→</span>
            </Link>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-zinc-500">
            No recipes yet.
          </li>
        )}
      </ul>
    </div>
  );
}
