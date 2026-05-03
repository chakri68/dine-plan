import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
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

const sqlite = new Database(process.env.DATABASE_PATH ?? "./data.db");
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite);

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
  const existing = db.select().from(households).all();
  let household = existing[0];
  if (!household) {
    household = db
      .insert(households)
      .values({
        id: nanoid(),
        name: "Default Household",
        defaultServings: 3,
        cookShareToken: nanoid(24),
      })
      .returning()
      .get();
    console.log(`Created household with cook token: ${household.cookShareToken}`);
  } else {
    console.log(
      `Reusing existing household. Cook token: ${household.cookShareToken}`,
    );
  }

  const ingByKey = new Map<string, string>();
  for (const seed of SEED_INGREDIENTS) {
    const found = db
      .select()
      .from(ingredients)
      .where(eq(ingredients.name, seed.name))
      .all()
      .find((r) => r.householdId === household!.id);
    if (found) {
      ingByKey.set(seed.key, found.id);
      continue;
    }
    const id = nanoid();
    db.insert(ingredients)
      .values({
        id,
        householdId: household.id,
        name: seed.name,
        defaultUnit: seed.defaultUnit,
        category: seed.category,
        isStaple: seed.isStaple ?? false,
      })
      .run();
    ingByKey.set(seed.key, id);
  }
  console.log(`Ingredients: ${SEED_INGREDIENTS.length}`);

  for (const r of SEED_RECIPES) {
    const dup = db
      .select()
      .from(recipes)
      .where(eq(recipes.name, r.name))
      .all()
      .find((row) => row.householdId === household!.id);
    if (dup) continue;
    const recipeId = nanoid();
    db.insert(recipes)
      .values({
        id: recipeId,
        householdId: household.id,
        name: r.name,
        mealTypes: r.mealTypes,
        baseServings: r.baseServings,
        tags: [],
        complexity: r.complexity,
        isActive: true,
      })
      .run();
    for (const ri of r.ingredients) {
      const ingId = ingByKey.get(ri.key);
      if (!ingId) {
        console.warn(`Skipping unknown ingredient key ${ri.key} in ${r.name}`);
        continue;
      }
      db.insert(recipeIngredients)
        .values({
          id: nanoid(),
          recipeId,
          ingredientId: ingId,
          quantity: ri.quantity,
          unit: ri.unit,
        })
        .run();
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
    const existing = db
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.ingredientId, ingId))
      .all()[0];
    if (existing) continue;
    db.insert(inventoryItems)
      .values({
        ingredientId: ingId,
        quantity: inv.quantity ?? null,
        unit: inv.unit ?? null,
        status: inv.status,
      })
      .run();
  }
  console.log(`Inventory rows seeded.`);
  console.log("Done.");
}

main();
