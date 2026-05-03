import Link from "next/link";
import { getOrCreateHousehold } from "@/lib/household";
import { rotateToken, updateHouseholdServings } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const household = await getOrCreateHousehold();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <form
        action={updateHouseholdServings}
        className="space-y-2 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <h2 className="font-medium">Default servings</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Number of people the planner cooks for by default. Override per-meal
          on the planner.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            name="defaultServings"
            min={1}
            defaultValue={household.defaultServings}
            className="w-20 rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800"
          />
          <button
            type="submit"
            className="rounded bg-zinc-900 px-3 py-1 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            Save
          </button>
        </div>
      </form>

      <div className="space-y-3 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="font-medium">Cook share link</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Read-only daily menu for your cook. Rotate it if it leaks.
        </p>
        <Link
          href={`/cook/${household.cookShareToken}`}
          className="block break-all rounded bg-zinc-100 px-3 py-2 font-mono text-xs dark:bg-zinc-800"
        >
          /cook/{household.cookShareToken}
        </Link>
        <form action={rotateToken}>
          <button
            type="submit"
            className="rounded border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Rotate token
          </button>
        </form>
      </div>
    </div>
  );
}
