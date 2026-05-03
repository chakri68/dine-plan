import "dotenv/config";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import {
  households,
  ingredients,
  inventoryItems,
  recipeIngredients,
  recipes,
  type Category,
  type Complexity,
  type MealType,
} from "../lib/db/schema";

const url = process.env.DATABASE_URL ?? "file:./data.db";
const authToken = process.env.DATABASE_AUTH_TOKEN;
const client = createClient({ url, authToken });
const db = drizzle(client);

console.log(
  `Seeding ${url.startsWith("file:") ? "local file" : "remote db"}: ${url}`,
);

type SeedIngredient = {
  key: string;
  name: string;
  defaultUnit: string;
  category: Category;
  isStaple?: boolean;
};

type SeedRecipe = {
  name: string;
  mealTypes: MealType[];
  baseServings: number;
  complexity: Complexity;
  ingredients: Array<{ key: string; quantity: number; unit: string }>;
};

const SEED_INGREDIENTS: SeedIngredient[] = [
  { key: "onion", name: "Onion", defaultUnit: "g", category: "vegetable" },
  { key: "tomato", name: "Tomato", defaultUnit: "g", category: "vegetable" },
  { key: "potato", name: "Potato", defaultUnit: "g", category: "vegetable" },
  {
    key: "green_chilli",
    name: "Green Chilli",
    defaultUnit: "piece",
    category: "vegetable",
  },
  { key: "bhindi", name: "Bhindi", defaultUnit: "g", category: "vegetable" },
  { key: "ginger", name: "Ginger", defaultUnit: "g", category: "spice" },
  {
    key: "rice",
    name: "Rice",
    defaultUnit: "g",
    category: "grain",
    isStaple: true,
  },
  {
    key: "atta",
    name: "Atta",
    defaultUnit: "g",
    category: "grain",
    isStaple: true,
  },
  { key: "poha", name: "Poha", defaultUnit: "g", category: "grain" },
  { key: "rava", name: "Rava", defaultUnit: "g", category: "grain" },
  { key: "dal_toor", name: "Toor Dal", defaultUnit: "g", category: "pulse" },
  { key: "rajma", name: "Rajma", defaultUnit: "g", category: "pulse" },
  { key: "paneer", name: "Paneer", defaultUnit: "g", category: "dairy" },
  { key: "curd", name: "Curd", defaultUnit: "g", category: "dairy" },
  { key: "milk", name: "Milk", defaultUnit: "ml", category: "dairy" },
  {
    key: "oil",
    name: "Oil",
    defaultUnit: "ml",
    category: "oil",
    isStaple: true,
  },
  {
    key: "salt",
    name: "Salt",
    defaultUnit: "g",
    category: "spice",
    isStaple: true,
  },
  {
    key: "turmeric",
    name: "Turmeric",
    defaultUnit: "g",
    category: "spice",
    isStaple: true,
  },
  {
    key: "jeera",
    name: "Jeera",
    defaultUnit: "g",
    category: "spice",
    isStaple: true,
  },
  {
    key: "chilli_powder",
    name: "Chilli Powder",
    defaultUnit: "g",
    category: "spice",
    isStaple: true,
  },
  { key: "peanuts", name: "Peanuts", defaultUnit: "g", category: "other" },
];

const SEED_RECIPES: SeedRecipe[] = [
  {
    name: "Poha",
    mealTypes: ["breakfast"],
    baseServings: 2,
    complexity: "easy",
    ingredients: [
      { key: "poha", quantity: 200, unit: "g" },
      { key: "onion", quantity: 100, unit: "g" },
      { key: "green_chilli", quantity: 2, unit: "piece" },
      { key: "peanuts", quantity: 30, unit: "g" },
      { key: "oil", quantity: 15, unit: "ml" },
      { key: "turmeric", quantity: 2, unit: "g" },
    ],
  },
  {
    name: "Upma",
    mealTypes: ["breakfast"],
    baseServings: 2,
    complexity: "easy",
    ingredients: [
      { key: "rava", quantity: 200, unit: "g" },
      { key: "onion", quantity: 80, unit: "g" },
      { key: "green_chilli", quantity: 1, unit: "piece" },
      { key: "oil", quantity: 15, unit: "ml" },
    ],
  },
  {
    name: "Aloo Paratha",
    mealTypes: ["breakfast"],
    baseServings: 2,
    complexity: "medium",
    ingredients: [
      { key: "atta", quantity: 200, unit: "g" },
      { key: "potato", quantity: 300, unit: "g" },
      { key: "green_chilli", quantity: 1, unit: "piece" },
      { key: "oil", quantity: 30, unit: "ml" },
      { key: "salt", quantity: 5, unit: "g" },
    ],
  },
  {
    name: "Dal Rice",
    mealTypes: ["lunch", "dinner"],
    baseServings: 2,
    complexity: "easy",
    ingredients: [
      { key: "rice", quantity: 200, unit: "g" },
      { key: "dal_toor", quantity: 100, unit: "g" },
      { key: "tomato", quantity: 150, unit: "g" },
      { key: "turmeric", quantity: 2, unit: "g" },
      { key: "jeera", quantity: 3, unit: "g" },
      { key: "oil", quantity: 15, unit: "ml" },
    ],
  },
  {
    name: "Bhindi Fry",
    mealTypes: ["lunch", "dinner"],
    baseServings: 2,
    complexity: "easy",
    ingredients: [
      { key: "bhindi", quantity: 300, unit: "g" },
      { key: "onion", quantity: 80, unit: "g" },
      { key: "oil", quantity: 20, unit: "ml" },
      { key: "chilli_powder", quantity: 3, unit: "g" },
    ],
  },
  {
    name: "Rajma Chawal",
    mealTypes: ["lunch", "dinner"],
    baseServings: 2,
    complexity: "complex",
    ingredients: [
      { key: "rajma", quantity: 200, unit: "g" },
      { key: "rice", quantity: 200, unit: "g" },
      { key: "onion", quantity: 150, unit: "g" },
      { key: "tomato", quantity: 200, unit: "g" },
      { key: "ginger", quantity: 10, unit: "g" },
      { key: "oil", quantity: 25, unit: "ml" },
    ],
  },
  {
    name: "Roti + Paneer Bhurji",
    mealTypes: ["lunch", "dinner"],
    baseServings: 2,
    complexity: "medium",
    ingredients: [
      { key: "atta", quantity: 200, unit: "g" },
      { key: "paneer", quantity: 200, unit: "g" },
      { key: "onion", quantity: 100, unit: "g" },
      { key: "tomato", quantity: 100, unit: "g" },
      { key: "oil", quantity: 25, unit: "ml" },
      { key: "turmeric", quantity: 2, unit: "g" },
    ],
  },
  {
    name: "Curd Rice",
    mealTypes: ["lunch", "dinner"],
    baseServings: 2,
    complexity: "easy",
    ingredients: [
      { key: "rice", quantity: 200, unit: "g" },
      { key: "curd", quantity: 300, unit: "g" },
      { key: "green_chilli", quantity: 1, unit: "piece" },
      { key: "oil", quantity: 10, unit: "ml" },
    ],
  },
];

async function main() {
  const existing = await db.select().from(households).limit(1);
  let household = existing[0];
  if (!household) {
    const inserted = await db
      .insert(households)
      .values({
        id: nanoid(),
        name: "Default Household",
        defaultServings: 3,
        cookShareToken: nanoid(24),
      })
      .returning();
    household = inserted[0]!;
    console.log(`Created household. Cook token: ${household.cookShareToken}`);
  } else {
    console.log(`Reusing household. Cook token: ${household.cookShareToken}`);
  }

  const ingByKey = new Map<string, string>();
  const existingIngs = await db
    .select()
    .from(ingredients)
    .where(eq(ingredients.householdId, household.id));
  const existingByName = new Map(existingIngs.map((i) => [i.name, i]));

  for (const seed of SEED_INGREDIENTS) {
    const found = existingByName.get(seed.name);
    if (found) {
      ingByKey.set(seed.key, found.id);
      continue;
    }
    const id = nanoid();
    await db.insert(ingredients).values({
      id,
      householdId: household.id,
      name: seed.name,
      defaultUnit: seed.defaultUnit,
      category: seed.category,
      isStaple: seed.isStaple ?? false,
    });
    ingByKey.set(seed.key, id);
  }
  console.log(`Ingredients: ${SEED_INGREDIENTS.length}`);

  const existingRecipes = await db
    .select()
    .from(recipes)
    .where(eq(recipes.householdId, household.id));
  const existingRecipeNames = new Set(existingRecipes.map((r) => r.name));

  for (const r of SEED_RECIPES) {
    if (existingRecipeNames.has(r.name)) continue;
    const recipeId = nanoid();
    await db.insert(recipes).values({
      id: recipeId,
      householdId: household.id,
      name: r.name,
      mealTypes: r.mealTypes,
      baseServings: r.baseServings,
      tags: [],
      complexity: r.complexity,
      isActive: true,
    });
    for (const ri of r.ingredients) {
      const ingId = ingByKey.get(ri.key);
      if (!ingId) {
        console.warn(`Skipping unknown ingredient ${ri.key} in ${r.name}`);
        continue;
      }
      await db.insert(recipeIngredients).values({
        id: nanoid(),
        recipeId,
        ingredientId: ingId,
        quantity: ri.quantity,
        unit: ri.unit,
      });
    }
  }
  console.log(`Recipes: ${SEED_RECIPES.length}`);

  const initialInventory: Array<{
    key: string;
    quantity?: number;
    unit?: string;
    status: "enough" | "low" | "out" | "unknown";
  }> = [
    { key: "rice", quantity: 1000, unit: "g", status: "enough" },
    { key: "atta", quantity: 800, unit: "g", status: "enough" },
    { key: "dal_toor", quantity: 400, unit: "g", status: "enough" },
    { key: "onion", quantity: 600, unit: "g", status: "enough" },
    { key: "tomato", quantity: 200, unit: "g", status: "low" },
    { key: "potato", status: "enough" },
    { key: "oil", quantity: 500, unit: "ml", status: "enough" },
    { key: "salt", status: "enough" },
    { key: "turmeric", status: "enough" },
    { key: "jeera", status: "enough" },
    { key: "chilli_powder", status: "enough" },
    { key: "curd", status: "low" },
    { key: "paneer", status: "out" },
    { key: "rajma", quantity: 250, unit: "g", status: "enough" },
    { key: "poha", quantity: 300, unit: "g", status: "enough" },
    { key: "rava", status: "low" },
    { key: "milk", status: "enough" },
    { key: "green_chilli", status: "enough" },
    { key: "ginger", status: "enough" },
    { key: "bhindi", status: "out" },
    { key: "peanuts", status: "low" },
  ];

  for (const inv of initialInventory) {
    const ingId = ingByKey.get(inv.key);
    if (!ingId) continue;
    const existing = await db
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.ingredientId, ingId))
      .limit(1);
    if (existing[0]) continue;
    await db.insert(inventoryItems).values({
      ingredientId: ingId,
      quantity: inv.quantity ?? null,
      unit: inv.unit ?? null,
      status: inv.status,
    });
  }
  console.log(`Inventory rows seeded.`);
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
