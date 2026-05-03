import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  ingredients,
  inventoryItems,
  type InventoryStatus,
} from "@/lib/db/schema";
import { getOrCreateHousehold } from "@/lib/household";
import { quickInventoryStatus, setInventory } from "@/app/actions";

export const dynamic = "force-dynamic";

const STATUS_BADGE: Record<InventoryStatus, string> = {
  enough:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  low: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  out: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  unknown: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

export default async function InventoryPage() {
  const household = await getOrCreateHousehold();
  const rows = await db
    .select({
      ingredient: ingredients,
      inv: inventoryItems,
    })
    .from(ingredients)
    .leftJoin(
      inventoryItems,
      eq(inventoryItems.ingredientId, ingredients.id),
    )
    .where(eq(ingredients.householdId, household.id))
    .orderBy(ingredients.category, ingredients.name);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Inventory</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Use the quick buttons for approximate state. Set exact quantity if you
        want better grocery math.
      </p>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-800/50">
            <tr>
              <th className="px-3 py-2">Item</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Quick set</th>
              <th className="px-3 py-2">Exact</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ ingredient: ing, inv }) => {
              const status: InventoryStatus =
                (inv?.status as InventoryStatus) ?? "unknown";
              return (
                <tr
                  key={ing.id}
                  className="border-t border-zinc-100 align-top dark:border-zinc-800"
                >
                  <td className="px-3 py-3">
                    <div className="font-medium">{ing.name}</div>
                    <div className="text-xs text-zinc-500">
                      {ing.category} · default {ing.defaultUnit}
                      {ing.isStaple && " · staple"}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}
                    >
                      {status}
                    </span>
                    {inv?.expiresAt && (
                      <div className="mt-1 text-xs text-zinc-500">
                        expires {inv.expiresAt}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(["enough", "low", "out", "unknown"] as const).map(
                        (s) => (
                          <form
                            key={s}
                            action={quickInventoryStatus}
                            className="inline"
                          >
                            <input
                              type="hidden"
                              name="ingredientId"
                              value={ing.id}
                            />
                            <input type="hidden" name="status" value={s} />
                            <button
                              type="submit"
                              className={`rounded px-2 py-0.5 text-xs ${
                                status === s
                                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                              }`}
                            >
                              {s}
                            </button>
                          </form>
                        ),
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <form
                      action={setInventory}
                      className="grid grid-cols-[80px_60px_120px_auto] gap-1"
                    >
                      <input
                        type="hidden"
                        name="ingredientId"
                        value={ing.id}
                      />
                      <input type="hidden" name="status" value={status} />
                      <input
                        type="number"
                        step="0.01"
                        name="quantity"
                        defaultValue={inv?.quantity ?? ""}
                        placeholder="qty"
                        className="rounded border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-800"
                      />
                      <input
                        name="unit"
                        defaultValue={inv?.unit ?? ing.defaultUnit}
                        placeholder="unit"
                        className="rounded border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-800"
                      />
                      <input
                        type="date"
                        name="expiresAt"
                        defaultValue={inv?.expiresAt ?? ""}
                        className="rounded border border-zinc-300 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-800"
                      />
                      <button
                        type="submit"
                        className="rounded bg-zinc-200 px-2 py-1 text-xs hover:bg-zinc-300 dark:bg-zinc-700 dark:hover:bg-zinc-600"
                      >
                        Save
                      </button>
                    </form>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-3 py-6 text-center text-zinc-500"
                >
                  No ingredients added yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
