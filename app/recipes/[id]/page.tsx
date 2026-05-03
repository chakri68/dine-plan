import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  ingredients,
  recipeIngredients,
  recipes,
} from "@/lib/db/schema";
import { getOrCreateHousehold } from "@/lib/household";
import {
  addRecipeIngredient,
  deleteRecipe,
  removeRecipeIngredient,
  updateRecipe,
} from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function RecipeDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const household = await getOrCreateHousehold();

  const recipeRows = await db
    .select()
    .from(recipes)
    .where(and(eq(recipes.id, id), eq(recipes.householdId, household.id)))
    .limit(1);
  const recipe = recipeRows[0];
  if (!recipe) notFound();

  const ris = await db
    .select()
    .from(recipeIngredients)
    .where(eq(recipeIngredients.recipeId, recipe.id));

  const allIngredients = await db
    .select()
    .from(ingredients)
    .where(eq(ingredients.householdId, household.id))
    .orderBy(ingredients.name);

  const ingMap = new Map(allIngredients.map((i) => [i.id, i]));

  const usedIds = new Set(ris.map((r) => r.ingredientId));
  const available = allIngredients.filter((i) => !usedIds.has(i.id));

  return (
    <div className="space-y-6">
      <Link
        href="/recipes"
        className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
      >
        ← All recipes
      </Link>

      <form
        action={updateRecipe}
        className="space-y-3 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <input type="hidden" name="id" value={recipe.id} />
        <div>
          <label className="text-xs uppercase tracking-wide text-zinc-500">
            Name
          </label>
          <input
            name="name"
            defaultValue={recipe.name}
            className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 text-base dark:border-zinc-700 dark:bg-zinc-800"
          />
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              name="mealType_breakfast"
              defaultChecked={recipe.mealTypes.includes("breakfast")}
            />
            Breakfast
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              name="mealType_lunch"
              defaultChecked={recipe.mealTypes.includes("lunch")}
            />
            Lunch
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              name="mealType_dinner"
              defaultChecked={recipe.mealTypes.includes("dinner")}
            />
            Dinner
          </label>
          <label className="flex items-center gap-2">
            Base servings
            <input
              type="number"
              name="baseServings"
              min={1}
              defaultValue={recipe.baseServings}
              className="w-16 rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-800"
            />
          </label>
          <select
            name="complexity"
            defaultValue={recipe.complexity}
            className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-800"
          >
            <option value="easy">easy</option>
            <option value="medium">medium</option>
            <option value="complex">complex</option>
          </select>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={recipe.isActive}
            />
            Active
          </label>
        </div>
        <div className="flex justify-between gap-2">
          <button
            type="submit"
            className="rounded bg-zinc-900 px-3 py-1.5 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            Save
          </button>
        </div>
      </form>

      <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 font-medium">Ingredients</h2>
        <ul className="space-y-2">
          {ris.map((ri) => {
            const ing = ingMap.get(ri.ingredientId);
            return (
              <li
                key={ri.id}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span>
                  <span className="font-medium">{ing?.name ?? "?"}</span>
                  <span className="ml-2 text-zinc-500">
                    {ri.quantity} {ri.unit}
                  </span>
                </span>
                <form action={removeRecipeIngredient}>
                  <input type="hidden" name="id" value={ri.id} />
                  <input type="hidden" name="recipeId" value={recipe.id} />
                  <button
                    type="submit"
                    className="text-xs text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </form>
              </li>
            );
          })}
          {ris.length === 0 && (
            <li className="text-sm text-zinc-500">No ingredients yet.</li>
          )}
        </ul>

        {available.length > 0 ? (
          <form
            action={addRecipeIngredient}
            className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_80px_80px_auto]"
          >
            <input type="hidden" name="recipeId" value={recipe.id} />
            <select
              name="ingredientId"
              required
              defaultValue={available[0]?.id ?? ""}
              className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              onChange={undefined}
            >
              {available.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.defaultUnit})
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.1"
              name="quantity"
              required
              placeholder="Qty"
              className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            />
            <input
              name="unit"
              required
              placeholder="Unit"
              defaultValue="g"
              className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
            />
            <button
              type="submit"
              className="rounded bg-zinc-900 px-3 py-1 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Add
            </button>
          </form>
        ) : allIngredients.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500">
            <Link href="/ingredients" className="underline">
              Add ingredients
            </Link>{" "}
            first to attach them.
          </p>
        ) : null}
      </div>

      <form action={deleteRecipe}>
        <input type="hidden" name="id" value={recipe.id} />
        <button
          type="submit"
          className="rounded border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950"
        >
          Delete recipe
        </button>
      </form>
    </div>
  );
}
