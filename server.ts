import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { closeDb, getDb, getMongoDbName, isMongoConfigured } from './server/db.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const PROFILE_DOC_ID = 'default-user';

const VALID_GOALS = new Set(['Fat Loss', 'Muscle Gain', 'Maintenance', 'Steady Energy']);
const VALID_DIETS = new Set(['Vegetarian', 'Eggetarian', 'Non-Vegetarian', 'Vegan']);
const VALID_TIME_LIMITS = new Set(['15 min', '30 min', 'Batch Prep']);
const VALID_BUDGETS = new Set(['Student / Saver', 'Balanced', 'Premium']);
const VALID_DAYS = new Set(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
const VALID_SLOTS = new Set(['Breakfast', 'Lunch', 'Snack', 'Dinner']);
const VALID_MOODS = new Set(['Normal', 'Low Energy', 'Study Sprint', 'Post-Workout', 'Busy / Travel']);
const VALID_ADHERENCE = new Set(['', 'Ate as planned', 'Modified', 'Skipped']);
const VALID_FLAVOR = new Set(['', 'up', 'down']);
const VALID_PANTRY_CATEGORIES = new Set(['Produce', 'Dairy & Protein', 'Grains & Lentils', 'Snacks & Staples']);
const VALID_GROCERY_CATEGORIES = new Set(['Fresh Produce', 'Protein & Dairy', 'Grains & Lentils', 'Spices & Basics']);

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,80}$/;

function cleanString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function cleanInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeProfile(raw: Record<string, unknown>) {
  const goal = typeof raw.goal === 'string' && VALID_GOALS.has(raw.goal) ? raw.goal : 'Steady Energy';
  const diet = typeof raw.diet === 'string' && VALID_DIETS.has(raw.diet) ? raw.diet : 'Vegetarian';
  const timeLimit = typeof raw.timeLimit === 'string' && VALID_TIME_LIMITS.has(raw.timeLimit) ? raw.timeLimit : '30 min';
  const budget = typeof raw.budget === 'string' && VALID_BUDGETS.has(raw.budget) ? raw.budget : 'Balanced';
  const staples = Array.isArray(raw.staples)
    ? raw.staples.filter((s): s is string => typeof s === 'string').map((s) => s.trim().slice(0, 60)).filter(Boolean).slice(0, 12)
    : [];
  const allergies = cleanString(raw.allergies, 200);
  const servings = cleanInt(raw.servings, 1, 12, 2);
  const onboarded = Boolean(raw.onboarded);
  return { goal, diet, staples, allergies, timeLimit, servings, budget, onboarded };
}

function sanitizeCustomMeal(raw: unknown) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const m = raw as Record<string, unknown>;
  const name = cleanString(m.name, 120);
  if (!name) return null;
  const steps = Array.isArray(m.steps)
    ? m.steps.filter((s): s is string => typeof s === 'string').map((s) => s.trim().slice(0, 280)).filter(Boolean).slice(0, 10)
    : [];
  const ingredients = Array.isArray(m.ingredients)
    ? m.ingredients.filter((s): s is string => typeof s === 'string').map((s) => s.trim().slice(0, 80)).filter(Boolean).slice(0, 20)
    : [];
  const tags = Array.isArray(m.tags)
    ? m.tags.filter((s): s is string => typeof s === 'string').map((s) => s.trim().slice(0, 40)).filter(Boolean).slice(0, 8)
    : [];
  const rawImg = typeof m.img === 'string' ? m.img.trim() : '';
  const safeImg = rawImg && (rawImg.startsWith('https://') || rawImg.startsWith('http://')) ? rawImg.slice(0, 600) : undefined;
  return {
    id: cleanString(m.id, 80, `meal-${Date.now()}`),
    name,
    kcal: cleanInt(m.kcal, 0, 3000, 400),
    p: cleanInt(m.p, 0, 250, 20),
    c: cleanInt(m.c, 0, 400, 50),
    f: cleanInt(m.f, 0, 200, 12),
    time: cleanString(m.time, 30, '15 min'),
    batch: cleanString(m.batch, 80, 'Snap-to-Meal Rescue'),
    badge: cleanString(m.badge, 50, 'Rescued'),
    ...(safeImg ? { img: safeImg } : {}),
    tags,
    ingredients,
    tip: cleanString(m.tip, 280),
    steps,
    timerSeconds: cleanInt(m.timerSeconds, 10, 7200, 180),
  };
}

function sanitizeDayPlan(raw: Record<string, unknown>) {
  const mood = typeof raw.mood === 'string' && VALID_MOODS.has(raw.mood) ? raw.mood : 'Normal';
  const outsideDinner = Boolean(raw.outsideDinner);
  const outsideKcal = cleanInt(raw.outsideKcal, 350, 900, 650);

  const rawIndices = raw.indices && typeof raw.indices === 'object' ? (raw.indices as Record<string, unknown>) : {};
  const indices: Record<string, number> = {};
  for (const slot of VALID_SLOTS) {
    indices[slot] = cleanInt(rawIndices[slot], 0, 100, 0);
  }

  const rawAdh = raw.adherence && typeof raw.adherence === 'object' ? (raw.adherence as Record<string, unknown>) : {};
  const adherence: Record<string, string> = {};
  for (const slot of VALID_SLOTS) {
    const val = rawAdh[slot];
    adherence[slot] = typeof val === 'string' && VALID_ADHERENCE.has(val) ? val : '';
  }

  const rawFlavor = raw.flavor && typeof raw.flavor === 'object' ? (raw.flavor as Record<string, unknown>) : {};
  const flavor: Record<string, string> = {};
  for (const slot of VALID_SLOTS) {
    const val = rawFlavor[slot];
    if (typeof val === 'string' && VALID_FLAVOR.has(val) && val !== '') {
      flavor[slot] = val;
    }
  }

  const rawCustom = raw.customMeals && typeof raw.customMeals === 'object' ? (raw.customMeals as Record<string, unknown>) : {};
  const customMeals: Record<string, ReturnType<typeof sanitizeCustomMeal>> = {};
  for (const slot of VALID_SLOTS) {
    const cleaned = sanitizeCustomMeal(rawCustom[slot]);
    if (cleaned) customMeals[slot] = cleaned;
  }

  return { mood, outsideDinner, outsideKcal, indices, adherence, flavor, customMeals };
}

interface IncomingImage {
  mimeType: string;
  data: string;
}

interface AnalyzeRequestBody {
  images?: IncomingImage[];
  manualItems?: string[];
  basics?: string[];
  profile?: {
    goal?: string;
    diet?: string;
    timeLimit?: string;
    allergies?: string;
    servings?: number;
  };
}

const PANTRY_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    detectedIngredients: {
      type: 'array',
      description: 'Visible kitchen ingredients identified from the photos.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Short ingredient name, e.g. Baby Spinach' },
          confidence: { type: 'string', description: 'Confidence percentage string like 94%' },
        },
        required: ['name', 'confidence'],
      },
    },
    rescueMeals: {
      type: 'array',
      description: 'Exactly 3 ranked rescue recipes sorted by pantry match and cook speed.',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          badge: {
            type: 'string',
            description: 'Short label like 100% Pantry Match, Missing 1 Staple: Moong, or Fastest: 8 Min',
          },
          badgeTone: {
            type: 'string',
            description: 'One of: primary, tertiary, secondary',
          },
          time: { type: 'string', description: 'Cook time like 15 min' },
          kcal: { type: 'integer' },
          protein: { type: 'integer' },
          carbs: { type: 'integer' },
          fats: { type: 'integer' },
          tip: { type: 'string', description: 'One concise cooking or substitution tip.' },
          slot: {
            type: 'string',
            description: 'One of: Breakfast, Lunch, Snack, Dinner',
          },
          timerSeconds: {
            type: 'integer',
            description: 'Recommended active cook timer in seconds (e.g. 180 or 300).',
          },
          steps: {
            type: 'array',
            items: { type: 'string' },
            description: '3 concise, practical 1-pan/tawa prep steps.',
          },
        },
        required: [
          'id',
          'name',
          'badge',
          'badgeTone',
          'time',
          'kcal',
          'protein',
          'carbs',
          'fats',
          'tip',
          'slot',
          'timerSeconds',
          'steps',
        ],
      },
    },
  },
  required: ['detectedIngredients', 'rescueMeals'],
};

function sanitizeBase64(raw: string): string {
  const commaIdx = raw.indexOf(',');
  return commaIdx >= 0 ? raw.slice(commaIdx + 1) : raw;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // --- MongoDB Health Status ---
  app.get('/api/db-status', async (_req, res) => {
    if (!isMongoConfigured()) {
      res.json({
        configured: false,
        connected: false,
        message: 'MONGODB_URI is not set. Add your MongoDB connection string in Settings > Secrets.',
      });
      return;
    }

    try {
      const db = await getDb();
      await db.command({ ping: 1 });
      res.json({
        configured: true,
        connected: true,
        dbName: getMongoDbName(),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach MongoDB.';
      console.error('MongoDB status check failed:', msg);
      res.status(503).json({
        configured: true,
        connected: false,
        message: 'Could not connect to MongoDB. Check your MONGODB_URI and network allowlist.',
      });
    }
  });

  // Helper middleware for MongoDB routes
  const requireMongo: express.RequestHandler = (_req, res, next) => {
    if (!isMongoConfigured()) {
      res.status(503).json({
        error: 'MONGODB_URI is not configured. Add it in Settings > Secrets to enable MongoDB persistence.',
      });
      return;
    }
    next();
  };

  // --- Load Full App State from MongoDB ---
  app.get('/api/state', requireMongo, async (_req, res) => {
    try {
      const db = await getDb();
      const [profileDoc, dayDocs, pantryDocs, groceryDocs] = await Promise.all([
        db.collection('profiles').findOne({ _id: PROFILE_DOC_ID as unknown as never }),
        db.collection('weeklyPlans').find({}).toArray(),
        db.collection('pantryItems').find({}).sort({ daysLeft: 1 }).limit(200).toArray(),
        db.collection('groceryItems').find({}).limit(200).toArray(),
      ]);

      const weeklyPlan: Record<string, unknown> = {};
      for (const doc of dayDocs) {
        const dayKey = String(doc._id);
        if (VALID_DAYS.has(dayKey)) {
          const { _id: _omit, updatedAt: _u, ...rest } = doc;
          weeklyPlan[dayKey] = rest;
        }
      }

      const profile = profileDoc
        ? (() => {
            const { _id: _omit, updatedAt: _u, ...rest } = profileDoc;
            return rest;
          })()
        : null;

      const pantryItems = pantryDocs.map(({ _id, ...rest }) => ({
        id: String(_id),
        ...rest,
      }));

      const groceryItems = groceryDocs.map(({ _id, ...rest }) => ({
        id: String(_id),
        ...rest,
      }));

      res.json({
        seeded: Boolean(profileDoc || dayDocs.length > 0 || pantryDocs.length > 0 || groceryDocs.length > 0),
        profile,
        weeklyPlan,
        pantryItems,
        groceryItems,
      });
    } catch (err: unknown) {
      console.error('GET /api/state failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to load data from MongoDB.' });
    }
  });

  // --- Idempotent Initial Seed ---
  app.post('/api/seed', requireMongo, async (req, res) => {
    try {
      const db = await getDb();
      const body = (req.body || {}) as Record<string, unknown>;

      const existingProfile = await db.collection('profiles').findOne({ _id: PROFILE_DOC_ID as unknown as never });
      if (!existingProfile && body.profile && typeof body.profile === 'object') {
        await db.collection('profiles').insertOne({
          _id: PROFILE_DOC_ID as unknown as never,
          ...sanitizeProfile(body.profile as Record<string, unknown>),
          updatedAt: new Date(),
        });
      }

      const planCount = await db.collection('weeklyPlans').countDocuments();
      if (planCount === 0 && body.weeklyPlan && typeof body.weeklyPlan === 'object') {
        const rawPlan = body.weeklyPlan as Record<string, unknown>;
        const docs = Object.entries(rawPlan)
          .filter(([day, val]) => VALID_DAYS.has(day) && val && typeof val === 'object')
          .map(([day, val]) => ({
            _id: day as unknown as never,
            ...sanitizeDayPlan(val as Record<string, unknown>),
            updatedAt: new Date(),
          }));
        if (docs.length > 0) {
          await db.collection('weeklyPlans').insertMany(docs);
        }
      }

      const pantryCount = await db.collection('pantryItems').countDocuments();
      if (pantryCount === 0 && Array.isArray(body.pantryItems)) {
        const docs = body.pantryItems
          .slice(0, 50)
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item) => {
            const id = cleanString(item.id, 80);
            const name = cleanString(item.name, 100);
            if (!id || !SAFE_ID_REGEX.test(id) || !name) return null;
            const category =
              typeof item.category === 'string' && VALID_PANTRY_CATEGORIES.has(item.category)
                ? item.category
                : 'Produce';
            return {
              _id: id as unknown as never,
              name,
              category,
              quantity: cleanString(item.quantity, 60, '1 unit'),
              daysLeft: cleanInt(item.daysLeft, 0, 365, 5),
              ...(typeof item.notes === 'string' && item.notes.trim()
                ? { notes: cleanString(item.notes, 160) }
                : {}),
              updatedAt: new Date(),
            };
          })
          .filter((d): d is NonNullable<typeof d> => d !== null);
        if (docs.length > 0) {
          await db.collection('pantryItems').insertMany(docs);
        }
      }

      const groceryCount = await db.collection('groceryItems').countDocuments();
      if (groceryCount === 0 && Array.isArray(body.groceryItems)) {
        const docs = body.groceryItems
          .slice(0, 50)
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item) => {
            const id = cleanString(item.id, 80);
            const name = cleanString(item.name, 100);
            if (!id || !SAFE_ID_REGEX.test(id) || !name) return null;
            const category =
              typeof item.category === 'string' && VALID_GROCERY_CATEGORIES.has(item.category)
                ? item.category
                : 'Fresh Produce';
            return {
              _id: id as unknown as never,
              name,
              category,
              quantity: cleanString(item.quantity, 60, '1 pack'),
              checked: Boolean(item.checked),
              source: item.source === 'manual' ? 'manual' : 'plan',
              updatedAt: new Date(),
            };
          })
          .filter((d): d is NonNullable<typeof d> => d !== null);
        if (docs.length > 0) {
          await db.collection('groceryItems').insertMany(docs);
        }
      }

      res.json({ ok: true });
    } catch (err: unknown) {
      console.error('POST /api/seed failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to seed initial MongoDB collections.' });
    }
  });

  // --- Profile CRUD ---
  app.put('/api/profile', requireMongo, async (req, res) => {
    try {
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        res.status(400).json({ error: 'Invalid profile payload.' });
        return;
      }
      const cleaned = sanitizeProfile(req.body as Record<string, unknown>);
      const db = await getDb();
      await db.collection('profiles').updateOne(
        { _id: PROFILE_DOC_ID as unknown as never },
        { $set: { ...cleaned, updatedAt: new Date() } },
        { upsert: true }
      );
      res.json(cleaned);
    } catch (err: unknown) {
      console.error('PUT /api/profile failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to save profile to MongoDB.' });
    }
  });

  // --- Weekly Plan Day CRUD ---
  app.put('/api/weekly-plan/:day', requireMongo, async (req, res) => {
    const day = req.params.day;
    if (!VALID_DAYS.has(day)) {
      res.status(400).json({ error: 'Invalid day parameter.' });
      return;
    }
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Invalid day plan payload.' });
      return;
    }
    try {
      const cleaned = sanitizeDayPlan(req.body as Record<string, unknown>);
      const db = await getDb();
      await db.collection('weeklyPlans').updateOne(
        { _id: day as unknown as never },
        { $set: { ...cleaned, updatedAt: new Date() } },
        { upsert: true }
      );
      res.json({ day, plan: cleaned });
    } catch (err: unknown) {
      console.error('PUT /api/weekly-plan failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to update weekly plan in MongoDB.' });
    }
  });

  // --- Pantry Items CRUD ---
  app.post('/api/pantry', requireMongo, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = cleanString(body.id, 80, `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      const name = cleanString(body.name, 100);
      if (!SAFE_ID_REGEX.test(id) || !name) {
        res.status(400).json({ error: 'Valid item id and name are required.' });
        return;
      }
      const category =
        typeof body.category === 'string' && VALID_PANTRY_CATEGORIES.has(body.category)
          ? body.category
          : 'Produce';
      const item = {
        name,
        category,
        quantity: cleanString(body.quantity, 60, '1 unit'),
        daysLeft: cleanInt(body.daysLeft, 0, 365, 4),
        ...(typeof body.notes === 'string' && body.notes.trim()
          ? { notes: cleanString(body.notes, 160) }
          : {}),
      };
      const db = await getDb();
      await db.collection('pantryItems').updateOne(
        { _id: id as unknown as never },
        { $set: { ...item, updatedAt: new Date() } },
        { upsert: true }
      );
      res.status(201).json({ id, ...item });
    } catch (err: unknown) {
      console.error('POST /api/pantry failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to add pantry item in MongoDB.' });
    }
  });

  app.patch('/api/pantry/:id', requireMongo, async (req, res) => {
    const id = req.params.id;
    if (!SAFE_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'Invalid pantry item ID.' });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (body.daysLeft !== undefined) updates.daysLeft = cleanInt(body.daysLeft, 0, 365, 0);
      if (body.name !== undefined) updates.name = cleanString(body.name, 100);
      if (body.quantity !== undefined) updates.quantity = cleanString(body.quantity, 60);
      if (typeof body.category === 'string' && VALID_PANTRY_CATEGORIES.has(body.category)) {
        updates.category = body.category;
      }

      const db = await getDb();
      const result = await db.collection('pantryItems').updateOne(
        { _id: id as unknown as never },
        { $set: updates }
      );
      if (result.matchedCount === 0) {
        res.status(404).json({ error: 'Pantry item not found.' });
        return;
      }
      res.json({ ok: true, id, updates });
    } catch (err: unknown) {
      console.error('PATCH /api/pantry failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to update pantry item in MongoDB.' });
    }
  });

  app.delete('/api/pantry/:id', requireMongo, async (req, res) => {
    const id = req.params.id;
    if (!SAFE_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'Invalid pantry item ID.' });
      return;
    }
    try {
      const db = await getDb();
      await db.collection('pantryItems').deleteOne({ _id: id as unknown as never });
      res.json({ ok: true, id });
    } catch (err: unknown) {
      console.error('DELETE /api/pantry failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to delete pantry item from MongoDB.' });
    }
  });

  // --- Grocery Items CRUD ---
  app.post('/api/grocery', requireMongo, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const id = cleanString(body.id, 80, `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
      const name = cleanString(body.name, 100);
      if (!SAFE_ID_REGEX.test(id) || !name) {
        res.status(400).json({ error: 'Valid item id and name are required.' });
        return;
      }
      const category =
        typeof body.category === 'string' && VALID_GROCERY_CATEGORIES.has(body.category)
          ? body.category
          : 'Fresh Produce';
      const item = {
        name,
        category,
        quantity: cleanString(body.quantity, 60, '1 pack'),
        checked: Boolean(body.checked),
        source: body.source === 'manual' ? 'manual' : 'plan',
      };
      const db = await getDb();
      await db.collection('groceryItems').updateOne(
        { _id: id as unknown as never },
        { $set: { ...item, updatedAt: new Date() } },
        { upsert: true }
      );
      res.status(201).json({ id, ...item });
    } catch (err: unknown) {
      console.error('POST /api/grocery failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to add grocery item in MongoDB.' });
    }
  });

  app.post('/api/grocery/batch', requireMongo, async (req, res) => {
    try {
      const rawItems = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];
      const docs = rawItems
        .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item: Record<string, unknown>) => {
          const id = cleanString(item.id, 80, `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
          const name = cleanString(item.name, 100);
          if (!SAFE_ID_REGEX.test(id) || !name) return null;
          const category =
            typeof item.category === 'string' && VALID_GROCERY_CATEGORIES.has(item.category)
              ? item.category
              : 'Fresh Produce';
          return {
            _id: id as unknown as never,
            name,
            category,
            quantity: cleanString(item.quantity, 60, '1 pack'),
            checked: Boolean(item.checked),
            source: item.source === 'manual' ? 'manual' : 'plan',
            updatedAt: new Date(),
          };
        })
        .filter((d: unknown): d is NonNullable<typeof d> => d !== null);

      if (docs.length > 0) {
        const db = await getDb();
        await db.collection('groceryItems').insertMany(docs, { ordered: false }).catch(() => {});
      }
      res.status(201).json({ ok: true, count: docs.length });
    } catch (err: unknown) {
      console.error('POST /api/grocery/batch failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to batch insert grocery items in MongoDB.' });
    }
  });

  app.patch('/api/grocery/:id', requireMongo, async (req, res) => {
    const id = req.params.id;
    if (!SAFE_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'Invalid grocery item ID.' });
      return;
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (body.checked !== undefined) updates.checked = Boolean(body.checked);
      if (body.name !== undefined) updates.name = cleanString(body.name, 100);
      if (body.quantity !== undefined) updates.quantity = cleanString(body.quantity, 60);

      const db = await getDb();
      const result = await db.collection('groceryItems').updateOne(
        { _id: id as unknown as never },
        { $set: updates }
      );
      if (result.matchedCount === 0) {
        res.status(404).json({ error: 'Grocery item not found.' });
        return;
      }
      res.json({ ok: true, id, updates });
    } catch (err: unknown) {
      console.error('PATCH /api/grocery failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to update grocery item in MongoDB.' });
    }
  });

  app.delete('/api/grocery/:id', requireMongo, async (req, res) => {
    const id = req.params.id;
    if (!SAFE_ID_REGEX.test(id)) {
      res.status(400).json({ error: 'Invalid grocery item ID.' });
      return;
    }
    try {
      const db = await getDb();
      await db.collection('groceryItems').deleteOne({ _id: id as unknown as never });
      res.json({ ok: true, id });
    } catch (err: unknown) {
      console.error('DELETE /api/grocery failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to delete grocery item from MongoDB.' });
    }
  });

  app.post('/api/grocery/clear-checked', requireMongo, async (_req, res) => {
    try {
      const db = await getDb();
      const result = await db.collection('groceryItems').deleteMany({ checked: true });
      res.json({ ok: true, deletedCount: result.deletedCount });
    } catch (err: unknown) {
      console.error('POST /api/grocery/clear-checked failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to clear checked grocery items in MongoDB.' });
    }
  });

  app.post('/api/grocery/stock-checked', requireMongo, async (_req, res) => {
    try {
      const db = await getDb();
      const checkedDocs = await db.collection('groceryItems').find({ checked: true }).toArray();
      if (checkedDocs.length === 0) {
        res.json({ ok: true, restocked: [] });
        return;
      }

      const categoryMap: Record<string, string> = {
        'Fresh Produce': 'Produce',
        'Protein & Dairy': 'Dairy & Protein',
        'Grains & Lentils': 'Grains & Lentils',
        'Spices & Basics': 'Snacks & Staples',
      };

      const pantryDocs = checkedDocs.map((doc) => ({
        _id: `p-restock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` as unknown as never,
        name: cleanString(doc.name, 100),
        category: categoryMap[String(doc.category)] || 'Produce',
        quantity: cleanString(doc.quantity, 60, '1 pack'),
        daysLeft: doc.category === 'Fresh Produce' ? 5 : doc.category === 'Protein & Dairy' ? 7 : 90,
        notes: 'Restocked from Grocery List',
        updatedAt: new Date(),
      }));

      await db.collection('pantryItems').insertMany(pantryDocs);
      await db.collection('groceryItems').deleteMany({ checked: true });

      res.json({
        ok: true,
        restocked: pantryDocs.map(({ _id, updatedAt: _u, ...rest }) => ({
          id: String(_id),
          ...rest,
        })),
      });
    } catch (err: unknown) {
      console.error('POST /api/grocery/stock-checked failed:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Failed to move checked groceries into pantry.' });
    }
  });

  // --- Gemini AI Pantry Vision Route ---
  app.post('/api/analyze-pantry', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets to analyze photos with AI Vision.',
      });
      return;
    }

    const body = (req.body || {}) as AnalyzeRequestBody;
    const images = Array.isArray(body.images) ? body.images.slice(0, 3) : [];
    const manualItems = Array.isArray(body.manualItems)
      ? body.manualItems.map((s) => String(s).trim()).filter(Boolean)
      : [];
    const basics = Array.isArray(body.basics)
      ? body.basics.map((s) => String(s).trim()).filter(Boolean)
      : [];
    const profile = body.profile || {};

    if (images.length === 0 && manualItems.length === 0) {
      res.status(400).json({
        error: 'Upload at least one photo or add ingredients before running rescue analysis.',
      });
      return;
    }

    const contentBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    for (const img of images) {
      if (!img || typeof img.data !== 'string' || typeof img.mimeType !== 'string') continue;
      if (!ALLOWED_MIME_TYPES.has(img.mimeType)) continue;
      contentBlocks.push({
        type: 'image',
        mime_type: img.mimeType,
        data: sanitizeBase64(img.data),
      });
    }

    const promptText = [
      'Analyze the provided kitchen/fridge photos (if any) and available ingredients.',
      manualItems.length > 0
        ? `Manually confirmed ingredients already on hand: ${manualItems.join(', ')}.`
        : '',
      basics.length > 0
        ? `Basic pantry staples included: ${basics.join(', ')}.`
        : '',
      `User profile: Goal=${profile.goal || 'Steady Energy'}, Diet=${profile.diet || 'Vegetarian'}, Prep limit=${profile.timeLimit || '30 min'}, Allergies/dislikes=${profile.allergies || 'None'}, Servings=${profile.servings || 2}.`,
      'Return detectedIngredients (distinct items visible in the photos, up to 8 items; if no images provided, echo the manual items with "Manual" confidence) and exactly 3 practical rescueMeals strictly respecting the user diet and allergies.',
      'Order rescueMeals as: (1) highest pantry match with badgeTone "primary", (2) missing at most 1 common staple with badgeTone "tertiary", (3) fastest cook time under 12 min with badgeTone "secondary".',
      'Use realistic per-serving calories and macro grams (protein, carbs, fats). Keep tips and 3 prep steps crisp and practical for a 1-pan or tawa workflow.',
    ]
      .filter(Boolean)
      .join('\n');

    contentBlocks.push({ type: 'text', text: promptText });

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: contentBlocks,
        system_instruction:
          'You are NutriLens AI, a practical culinary nutritionist. Return strictly valid JSON matching the requested schema. Avoid allergens strictly.',
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: PANTRY_ANALYSIS_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Vision model returned an empty response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      console.error('Gemini pantry analysis failed:', message);
      res.status(502).json({
        error: `Could not analyze pantry right now: ${message}`,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`NutriLens AI server listening on http://localhost:${PORT}`);
  });

  const shutdown = () => {
    closeDb().finally(() => server.close(() => process.exit(0)));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer();
