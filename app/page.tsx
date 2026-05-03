import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { ingredients, mealPlans, recipes } from "@/lib/db/schema";
import { todayIso, weekStart, formatDate } from "@/lib/dates";
import { getOrCreateHousehold } from "@/lib/household";

export const dynamic = "force-dynamic";

export default async function Home() {
  const household = await getOrCreateHousehold();
  const today = todayIso();
  const start = weekStart(today);

  const [ingCount, recCount, todaysPlan] = await Promise.all([
    db
      .select()
      .from(ingredients)
      .where(eq(ingredients.householdId, household.id)),
    db.select().from(recipes).where(eq(recipes.householdId, household.id)),
    db.select().from(mealPlans).where(eq(mealPlans.date, today)).limit(1),
  ]);

  const recipeMap = new Map(recCount.map((r) => [r.id, r.name]));
  const todays = todaysPlan[0];

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight">
          {household.name}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Today is {formatDate(today)} · Default servings:{" "}
          {household.defaultServings}
        </p>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-2 font-medium">Today&apos;s menu</h2>
        {todays ? (
          <ul className="space-y-1 text-sm">
            <li>
              <span className="text-zinc-500">Breakfast:</span>{" "}
              {todays.breakfastRecipeId
                ? recipeMap.get(todays.breakfastRecipeId)
                : "—"}
            </li>
            <li>
              <span className="text-zinc-500">Lunch:</span>{" "}
              {todays.lunchRecipeId
                ? recipeMap.get(todays.lunchRecipeId)
                : "—"}
            </li>
            <li>
              <span className="text-zinc-500">Dinner:</span>{" "}
              {todays.dinnerRecipeId
                ? recipeMap.get(todays.dinnerRecipeId)
                : "—"}
            </li>
          </ul>
        ) : (
          <p className="text-sm text-zinc-500">
            No plan for today.{" "}
            <Link className="underline" href={`/plan?week=${start}`}>
              Open the planner →
            </Link>
          </p>
        )}
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/plan"
          className="rounded-lg border border-zinc-200 bg-white p-4 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
        >
          <div className="text-sm text-zinc-500">Weekly plan</div>
          <div className="text-lg font-medium">Open planner</div>
        </Link>
        <Link
          href="/grocery"
          className="rounded-lg border border-zinc-200 bg-white p-4 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
        >
          <div className="text-sm text-zinc-500">Shopping</div>
          <div className="text-lg font-medium">Grocery list</div>
        </Link>
        <Link
          href="/recipes"
          className="rounded-lg border border-zinc-200 bg-white p-4 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
        >
          <div className="text-sm text-zinc-500">Recipes</div>
          <div className="text-lg font-medium">{recCount.length} saved</div>
        </Link>
        <Link
          href="/inventory"
          className="rounded-lg border border-zinc-200 bg-white p-4 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
        >
          <div className="text-sm text-zinc-500">Pantry</div>
          <div className="text-lg font-medium">{ingCount.length} items</div>
        </Link>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-1 font-medium">Cook view</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Share this read-only link with your cook.
        </p>
        <Link
          href={`/cook/${household.cookShareToken}`}
          className="mt-2 inline-block break-all rounded bg-zinc-900 px-3 py-1.5 font-mono text-xs text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          /cook/{household.cookShareToken}
        </Link>
      </section>
    </div>
  );
}
