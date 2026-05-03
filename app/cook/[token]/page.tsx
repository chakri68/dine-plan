import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { mealHistory, mealPlans, recipes, type Slot } from "@/lib/db/schema";
import { addDays, formatDate, formatDay, todayIso, weekStart } from "@/lib/dates";
import { getHouseholdByToken } from "@/lib/household";
import { markCookedByToken } from "@/app/actions";

export const dynamic = "force-dynamic";

const SLOTS: { key: Slot; label: string }[] = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
];

export default async function CookView({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const found = await getHouseholdByToken(token);
  if (!found) notFound();
  const household = found;

  const today = todayIso();
  const tomorrow = addDays(today, 1);
  const start = weekStart(today);
  const end = addDays(start, 7);

  const [allRecipes, plans, history] = await Promise.all([
    db.select().from(recipes).where(eq(recipes.householdId, household.id)),
    db
      .select()
      .from(mealPlans)
      .where(eq(mealPlans.householdId, household.id)),
    db
      .select()
      .from(mealHistory)
      .where(
        and(
          eq(mealHistory.householdId, household.id),
          eq(mealHistory.date, today),
        ),
      ),
  ]);

  const recipeMap = new Map(allRecipes.map((r) => [r.id, r]));
  const planByDate = new Map(plans.map((p) => [p.date, p]));
  const cookedSlots = new Set(history.map((h) => h.slot));

  const todaysPlan = planByDate.get(today);
  const tomorrowsPlan = planByDate.get(tomorrow);

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  function slotInfo(plan: typeof todaysPlan, slot: Slot) {
    if (!plan) return { recipeId: null, servings: null };
    const recipeId =
      slot === "breakfast"
        ? plan.breakfastRecipeId
        : slot === "lunch"
          ? plan.lunchRecipeId
          : plan.dinnerRecipeId;
    const servings =
      slot === "breakfast"
        ? plan.breakfastServings
        : slot === "lunch"
          ? plan.lunchServings
          : plan.dinnerServings;
    return { recipeId, servings: servings ?? household.defaultServings };
  }

  return (
    <div className="space-y-8">
      <section>
        <div className="text-sm uppercase tracking-wide text-zinc-500">
          {formatDay(today)}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Today&apos;s menu
        </h1>
        <div className="text-sm text-zinc-500">{formatDate(today)}</div>
      </section>

      <section className="space-y-3">
        {SLOTS.map(({ key, label }) => {
          const { recipeId, servings } = slotInfo(todaysPlan, key);
          const recipe = recipeId ? recipeMap.get(recipeId) : null;
          const cooked = cookedSlots.has(key);
          return (
            <div
              key={key}
              className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-wide text-zinc-500">
                    {label}
                  </div>
                  <div className="text-xl font-medium">
                    {recipe ? recipe.name : "— not planned —"}
                  </div>
                  {recipe && (
                    <div className="text-xs text-zinc-500">
                      for {servings} · {recipe.complexity}
                    </div>
                  )}
                </div>
                {recipe && (
                  <form action={markCookedByToken}>
                    <input type="hidden" name="token" value={token} />
                    <input type="hidden" name="date" value={today} />
                    <input type="hidden" name="slot" value={key} />
                    <input type="hidden" name="recipeId" value={recipe.id} />
                    <button
                      type="submit"
                      disabled={cooked}
                      className={`rounded px-3 py-1 text-sm ${
                        cooked
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      }`}
                    >
                      {cooked ? "✓ cooked" : "Mark cooked"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {todaysPlan?.prepNote && (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="text-xs font-semibold uppercase tracking-wide">
            Prep note for today
          </div>
          <p>{todaysPlan.prepNote}</p>
        </section>
      )}

      {tomorrowsPlan?.prepNote && (
        <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Prep tonight for tomorrow
          </div>
          <p className="mt-1 text-sm">{tomorrowsPlan.prepNote}</p>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-medium">This week</h2>
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white text-sm dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full">
            <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-800/50">
              <tr>
                <th className="px-3 py-2">Day</th>
                <th className="px-3 py-2">Breakfast</th>
                <th className="px-3 py-2">Lunch</th>
                <th className="px-3 py-2">Dinner</th>
              </tr>
            </thead>
            <tbody>
              {weekDays.map((d) => {
                const p = planByDate.get(d);
                const b = p?.breakfastRecipeId
                  ? recipeMap.get(p.breakfastRecipeId)?.name
                  : null;
                const l = p?.lunchRecipeId
                  ? recipeMap.get(p.lunchRecipeId)?.name
                  : null;
                const dn = p?.dinnerRecipeId
                  ? recipeMap.get(p.dinnerRecipeId)?.name
                  : null;
                const isToday = d === today;
                return (
                  <tr
                    key={d}
                    className={`border-t border-zinc-100 dark:border-zinc-800 ${
                      isToday ? "bg-amber-50 dark:bg-amber-950/30" : ""
                    }`}
                  >
                    <td className="px-3 py-2">
                      <div className="font-medium">{formatDay(d)}</div>
                      <div className="text-xs text-zinc-500">
                        {formatDate(d)}
                      </div>
                    </td>
                    <td className="px-3 py-2">{b ?? "—"}</td>
                    <td className="px-3 py-2">{l ?? "—"}</td>
                    <td className="px-3 py-2">{dn ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
