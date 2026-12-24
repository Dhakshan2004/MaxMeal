export type PageId = 'goals' | 'planner' | 'snap' | 'pantry' | 'grocery';

export type GoalType = 'Fat Loss' | 'Muscle Gain' | 'Maintenance' | 'Steady Energy';
export type DietType = 'Vegetarian' | 'Eggetarian' | 'Non-Vegetarian' | 'Vegan';
export type TimeLimitType = '15 min' | '30 min' | 'Batch Prep';
export type BudgetTier = 'Student / Saver' | 'Balanced' | 'Premium';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type MealSlot = 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';
export type MoodMode = 'Normal' | 'Low Energy' | 'Study Sprint' | 'Post-Workout' | 'Busy / Travel';
export type AdherenceStatus = '' | 'Ate as planned' | 'Modified' | 'Skipped';
export type FlavorRating = '' | 'up' | 'down';

export interface MacroPreset {
  kcal: number;
  p: number;
  c: number;
  f: number;
  pPct: number;
  cPct: number;
  fPct: number;
}

export interface UserProfile {
  goal: GoalType;
  diet: DietType;
  staples: string[];
  allergies: string;
  timeLimit: TimeLimitType;
  servings: number;
  budget: BudgetTier;
  onboarded: boolean;
}

export interface MealOption {
  id: string;
  name: string;
  kcal: number;
  p: number;
  c: number;
  f: number;
  time: string;
  batch: string;
  badge: string;
  img?: string;
  tags: string[];
  ingredients: string[];
  tip: string;
  steps: string[];
  timerSeconds: number;
}

export interface DayPlanState {
  mood: MoodMode;
  outsideDinner: boolean;
  outsideKcal: number;
  indices: Record<MealSlot, number>;
  customMeals: Partial<Record<MealSlot, MealOption>>;
  adherence: Record<MealSlot, AdherenceStatus>;
  flavor: Partial<Record<MealSlot, FlavorRating>>;
}

export interface DetectedIngredient {
  name: string;
  conf: string;
}

export interface RescueMeal {
  id: string;
  name: string;
  badge: string;
  badgeTone: 'primary' | 'tertiary' | 'secondary';
  time: string;
  kcal: number;
  protein: number;
  carbs: number;
  fats: number;
  tip: string;
  img?: string;
  slot: MealSlot;
  timerSeconds: number;
  steps: string[];
}

export type PantryCategory = 'Produce' | 'Dairy & Protein' | 'Grains & Lentils' | 'Snacks & Staples';

export interface PantryItem {
  id: string;
  name: string;
  category: PantryCategory;
  quantity: string;
  daysLeft: number;
  notes?: string;
}

export type GroceryCategory = 'Fresh Produce' | 'Protein & Dairy' | 'Grains & Lentils' | 'Spices & Basics';

export interface GroceryItem {
  id: string;
  name: string;
  category: GroceryCategory;
  quantity: string;
  checked: boolean;
  source: 'plan' | 'manual';
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'default' | 'success' | 'warning' | 'error';
}
