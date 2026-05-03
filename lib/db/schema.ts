import { sql } from "drizzle-orm";
import {
  integer,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const households = sqliteTable("households", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  defaultServings: integer("default_servings").notNull().default(2),
  cookShareToken: text("cook_share_token").notNull().unique(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const ingredients = sqliteTable("ingredients", {
  id: text("id").primaryKey(),
  householdId: text("household_id")
    .notNull()
    .references(() => households.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  defaultUnit: text("default_unit").notNull(),
  category: text("category").notNull(),
  isStaple: integer("is_staple", { mode: "boolean" }).notNull().default(false),
});

export const recipes = sqliteTable("recipes", {
  id: text("id").primaryKey(),
  householdId: text("household_id")
    .notNull()
    .references(() => households.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  mealTypes: text("meal_types", { mode: "json" })
    .$type<MealType[]>()
    .notNull(),
  baseServings: integer("base_servings").notNull().default(2),
  tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
  complexity: text("complexity").notNull().default("easy"),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
});

export const recipeIngredients = sqliteTable("recipe_ingredients", {
  id: text("id").primaryKey(),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  ingredientId: text("ingredient_id")
    .notNull()
    .references(() => ingredients.id, { onDelete: "cascade" }),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull(),
});

export const inventoryItems = sqliteTable("inventory_items", {
  ingredientId: text("ingredient_id")
    .primaryKey()
    .references(() => ingredients.id, { onDelete: "cascade" }),
  quantity: real("quantity"),
  unit: text("unit"),
  status: text("status").notNull().default("unknown"),
  expiresAt: text("expires_at"),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const mealPlans = sqliteTable("meal_plans", {
  id: text("id").primaryKey(),
  householdId: text("household_id")
    .notNull()
    .references(() => households.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  breakfastRecipeId: text("breakfast_recipe_id").references(() => recipes.id, {
    onDelete: "set null",
  }),
  lunchRecipeId: text("lunch_recipe_id").references(() => recipes.id, {
    onDelete: "set null",
  }),
  dinnerRecipeId: text("dinner_recipe_id").references(() => recipes.id, {
    onDelete: "set null",
  }),
  breakfastServings: integer("breakfast_servings"),
  lunchServings: integer("lunch_servings"),
  dinnerServings: integer("dinner_servings"),
  lockedSlots: text("locked_slots", { mode: "json" })
    .$type<Slot[]>()
    .notNull()
    .default([]),
  prepNote: text("prep_note"),
});

export const mealHistory = sqliteTable("meal_history", {
  id: text("id").primaryKey(),
  householdId: text("household_id")
    .notNull()
    .references(() => households.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  slot: text("slot").notNull(),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  cookedAt: text("cooked_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export type MealType = "breakfast" | "lunch" | "dinner";
export type Slot = MealType;
export type InventoryStatus = "enough" | "low" | "out" | "unknown";
export type Complexity = "easy" | "medium" | "complex";
export type Category =
  | "vegetable"
  | "grain"
  | "dairy"
  | "pulse"
  | "spice"
  | "oil"
  | "other";

export type Household = typeof households.$inferSelect;
export type Ingredient = typeof ingredients.$inferSelect;
export type Recipe = typeof recipes.$inferSelect;
export type RecipeIngredient = typeof recipeIngredients.$inferSelect;
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type MealPlan = typeof mealPlans.$inferSelect;
export type MealHistory = typeof mealHistory.$inferSelect;
