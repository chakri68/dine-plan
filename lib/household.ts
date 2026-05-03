import "server-only";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "./db/client";
import { households, type Household } from "./db/schema";

const SINGLETON_NAME = "Default Household";

export async function getOrCreateHousehold(): Promise<Household> {
  const existing = await db.select().from(households).limit(1);
  if (existing[0]) return existing[0];

  const inserted = await db
    .insert(households)
    .values({
      id: nanoid(),
      name: SINGLETON_NAME,
      defaultServings: 2,
      cookShareToken: nanoid(24),
    })
    .returning();
  return inserted[0]!;
}

export async function getHouseholdByToken(
  token: string,
): Promise<Household | null> {
  const rows = await db
    .select()
    .from(households)
    .where(eq(households.cookShareToken, token))
    .limit(1);
  return rows[0] ?? null;
}

export async function rotateCookToken(householdId: string): Promise<string> {
  const newToken = nanoid(24);
  await db
    .update(households)
    .set({ cookShareToken: newToken })
    .where(eq(households.id, householdId));
  return newToken;
}

export async function setDefaultServings(
  householdId: string,
  servings: number,
): Promise<void> {
  await db
    .update(households)
    .set({ defaultServings: servings })
    .where(eq(households.id, householdId));
}
