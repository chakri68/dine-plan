import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { recipes, type Slot } from "@/lib/db/schema";
import { addDays, formatDate, todayIso, weekStart } from "@/lib/dates";
import { getOrCreateHousehold } from "@/lib/household";
import { getPlansForRange } from "@/lib/queries";
import {
  clearWeekPlan,
  generateWeekPlan,
  markCooked,
  setMealSlot,
  setPrepNote,
  setSlotServings,
  toggleLockSlot,
} from "@/app/actions";

export const dynamic = "force-dynamic";

const SLOTS: { key: Slot; label: string }[] = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
];

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const sp = await searchParams;
  const start = sp.week ? sp.week : weekStart(todayIso());
  const end = addDays(start, 7);
  const household = await getOrCreateHousehold();

  const [allRecipes, plans] = await Promise.all([
    db
      .select()
      .from(recipes)
      .where(eq(recipes.householdId, household.id))
      .orderBy(recipes.name),
    getPlansForRange(household.id, start, end),
  ]);

  const recipeMap = new Map(allRecipes.map((r) => [r.id, r]));
  const planByDate = new Map(plans.map((p) => [p.date, p]));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  const prevWeek = addDays(start, -7);
  const nextWeek = addDays(start, 7);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Weekly plan</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <a
            href={`/plan?week=${prevWeek}`}
            className="rounded border border-zinc-300 px-2 py-1 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            ←
          </a>
          <span className="font-mono text-xs">
            {formatDate(start)} – {formatDate(addDays(start, 6))}
          </span>
          <a
            href={`/plan?week=${nextWeek}`}
            className="rounded border border-zinc-300 px-2 py-1 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            →
          </a>
          <form action={generateWeekPlan} className="inline">
            <input type="hidden" name="startDate" value={start} />
            <button
              type="submit"
              className="rounded bg-zinc-900 px-3 py-1 text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Generate
            </button>
          </form>
          <form action={clearWeekPlan} className="inline">
            <input type="hidden" name="startDate" value={start} />
            <button
              type="submit"
              className="rounded border border-zinc-300 px-3 py-1 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Clear unlocked
            </button>
          </form>
        </div>
      </div>

      <p className="text-xs text-zinc-500">
        Lock a slot to keep it when you re-generate. Servings default to{" "}
        {household.defaultServings}.
      </p>

      <div className="space-y-3">
        {days.map((date) => {
          const plan = planByDate.get(date);
          return (
            <div
              key={date}
              className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="font-medium">{formatDate(date)}</div>
                <form
                  action={setPrepNote}
                  className="flex items-center gap-2 text-xs"
                >
                  <input type="hidden" name="date" value={date} />
                  <input
                    name="prepNote"
                    defaultValue={plan?.prepNote ?? ""}
                    placeholder="prep note (e.g. soak rajma)"
                    className="w-56 rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-zinc-800"
                  />
                  <button
                    type="submit"
                    className="rounded bg-zinc-200 px-2 py-1 hover:bg-zinc-300 dark:bg-zinc-700 dark:hover:bg-zinc-600"
                  >
                    Save
                  </button>
                </form>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {SLOTS.map(({ key, label }) => {
                  const recipeId =
                    key === "breakfast"
                      ? plan?.breakfastRecipeId
                      : key === "lunch"
                        ? plan?.lunchRecipeId
                        : plan?.dinnerRecipeId;
                  const servings =
                    (key === "breakfast"
                      ? plan?.breakfastServings
                      : key === "lunch"
                        ? plan?.lunchServings
                        : plan?.dinnerServings) ?? household.defaultServings;
                  const locked = plan?.lockedSlots.includes(key) ?? false;
                  const eligible = allRecipes.filter(
                    (r) => r.isActive && r.mealTypes.includes(key),
                  );
                  return (
                    <div
                      key={key}
                      className="rounded border border-zinc-200 p-2 dark:border-zinc-800"
                    >
                      <div className="mb-1 flex items-center justify-between text-xs uppercase tracking-wide text-zinc-500">
                        <span>{label}</span>
                        <form action={toggleLockSlot}>
                          <input type="hidden" name="date" value={date} />
                          <input type="hidden" name="slot" value={key} />
                          <button
                            type="submit"
                            className={`rounded px-2 py-0.5 ${
                              locked
                                ? "bg-amber-200 text-amber-900"
                                : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800"
                            }`}
                          >
                            {locked ? "🔒 locked" : "unlock"}
                          </button>
                        </form>
                      </div>
                      <form
                        action={setMealSlot}
                        className="flex items-center gap-1"
                      >
                        <input type="hidden" name="date" value={date} />
                        <input type="hidden" name="slot" value={key} />
                        <select
                          name="recipeId"
                          defaultValue={recipeId ?? ""}
                          className="flex-1 rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                        >
                          <option value="">— none —</option>
                          {eligible.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="submit"
                          className="rounded bg-zinc-200 px-2 py-1 text-xs hover:bg-zinc-300 dark:bg-zinc-700 dark:hover:bg-zinc-600"
                        >
                          Set
                        </button>
                      </form>
                      <form
                        action={setSlotServings}
                        className="mt-1 flex items-center gap-1 text-xs"
                      >
                        <input type="hidden" name="date" value={date} />
                        <input type="hidden" name="slot" value={key} />
                        <label className="flex items-center gap-1">
                          Servings
                          <input
                            type="number"
                            name="servings"
                            min={1}
                            defaultValue={servings}
                            className="w-14 rounded border border-zinc-300 px-1 py-0.5 dark:border-zinc-700 dark:bg-zinc-800"
                          />
                        </label>
                        <button
                          type="submit"
                          className="rounded bg-zinc-100 px-2 py-0.5 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                        >
                          Save
                        </button>
                      </form>
                      {recipeId && (
                        <form
                          action={markCooked}
                          className="mt-1 text-right text-xs"
                        >
                          <input type="hidden" name="date" value={date} />
                          <input type="hidden" name="slot" value={key} />
                          <input
                            type="hidden"
                            name="recipeId"
                            value={recipeId}
                          />
                          <button
                            type="submit"
                            className="text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            ✓ mark cooked
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
