import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { ingredients, type Category } from "@/lib/db/schema";
import { getOrCreateHousehold } from "@/lib/household";
import {
  createIngredient,
  deleteIngredient,
  updateIngredient,
} from "../actions";

export const dynamic = "force-dynamic";

const CATEGORIES: Category[] = [
  "vegetable",
  "grain",
  "dairy",
  "pulse",
  "spice",
  "oil",
  "other",
];

export default async function IngredientsPage() {
  const household = await getOrCreateHousehold();
  const rows = await db
    .select()
    .from(ingredients)
    .where(eq(ingredients.householdId, household.id))
    .orderBy(ingredients.category, ingredients.name);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Ingredients</h1>

      <form
        action={createIngredient}
        className="grid grid-cols-1 gap-2 rounded-lg border border-zinc-200 bg-white p-4 sm:grid-cols-5 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <input
          name="name"
          required
          placeholder="Tomato"
          className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
        />
        <input
          name="defaultUnit"
          required
          placeholder="g / kg / piece"
          defaultValue="g"
          className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
        />
        <select
          name="category"
          defaultValue="vegetable"
          className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isStaple" /> Staple
        </label>
        <button
          type="submit"
          className="rounded bg-zinc-900 px-3 py-1 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Add
        </button>
      </form>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-800/50">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Unit</th>
              <th className="px-3 py-2">Category</th>
              <th className="px-3 py-2">Staple</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                className="border-t border-zinc-100 dark:border-zinc-800"
              >
                <td className="px-3 py-2">
                  <form
                    action={updateIngredient}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_80px_120px_auto_auto]"
                  >
                    <input type="hidden" name="id" value={r.id} />
                    <input
                      name="name"
                      defaultValue={r.name}
                      className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                    />
                    <input
                      name="defaultUnit"
                      defaultValue={r.defaultUnit}
                      className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                    />
                    <select
                      name="category"
                      defaultValue={r.category}
                      className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        name="isStaple"
                        defaultChecked={r.isStaple}
                      />
                      Staple
                    </label>
                    <button
                      type="submit"
                      className="rounded bg-zinc-200 px-2 py-1 text-xs hover:bg-zinc-300 dark:bg-zinc-700 dark:hover:bg-zinc-600"
                    >
                      Save
                    </button>
                  </form>
                </td>
                <td colSpan={3}></td>
                <td className="px-3 py-2 text-right">
                  <form action={deleteIngredient}>
                    <input type="hidden" name="id" value={r.id} />
                    <button
                      type="submit"
                      className="rounded border border-red-300 px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950"
                    >
                      Delete
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-6 text-center text-zinc-500"
                >
                  No ingredients yet. Add some above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
