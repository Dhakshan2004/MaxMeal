import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { GroceryListPage } from './components/GroceryListPage';
import { OnboardingGoalsPage } from './components/OnboardingGoalsPage';
import { PantryRadarPage } from './components/PantryRadarPage';
import { PrepModalData, PrepModeModal } from './components/PrepModeModal';
import { SnapToMealPage } from './components/SnapToMealPage';
import { ToastContainer } from './components/ToastContainer';
import { WeeklyMealPlannerPage } from './components/WeeklyMealPlannerPage';
import {
  createInitialWeeklyPlan,
  DAYS_OF_WEEK,
  DEFAULT_PROFILE,
  INGREDIENT_CATEGORY_MAP,
  INITIAL_DETECTED_INGREDIENTS,
  INITIAL_GROCERY_ITEMS,
  INITIAL_PANTRY_ITEMS,
  INITIAL_RESCUE_MEALS,
  MEAL_OPTIONS,
  MEAL_SLOTS,
} from './data/seedData';
import { mongoApi } from './lib/mongoApi';
import {
  DayOfWeek,
  DayPlanState,
  DetectedIngredient,
  GroceryCategory,
  GroceryItem,
  PageId,
  PantryCategory,
  PantryItem,
  RescueMeal,
  ToastMessage,
  UserProfile,
} from './types';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('planner');
  const [activeDay, setActiveDay] = useState<DayOfWeek>('Thu');

  const [profile, setProfile] = useState<UserProfile>(() =>
    loadStored('nutrilens_profile', DEFAULT_PROFILE)
  );
  const [weeklyPlan, setWeeklyPlan] = useState<Record<DayOfWeek, DayPlanState>>(() =>
    loadStored('nutrilens_weekly_plan', createInitialWeeklyPlan())
  );
  const [pantryItems, setPantryItems] = useState<PantryItem[]>(() =>
    loadStored('nutrilens_pantry', INITIAL_PANTRY_ITEMS)
  );
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>(() =>
    loadStored('nutrilens_grocery', INITIAL_GROCERY_ITEMS)
  );
  const [detected, setDetected] = useState<DetectedIngredient[]>(INITIAL_DETECTED_INGREDIENTS);
  const [rescueMeals, setRescueMeals] = useState<RescueMeal[]>(INITIAL_RESCUE_MEALS);

  const [prepModal, setPrepModal] = useState<PrepModalData | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const mongoConnectedRef = useRef(false);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'default') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
    },
    []
  );

  // Sync with MongoDB on boot when MONGODB_URI is configured
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const status = await mongoApi.getStatus();
        if (cancelled || !status.connected) return;
        mongoConnectedRef.current = true;

        const remote = await mongoApi.getState();
        if (cancelled) return;

        if (!remote.seeded) {
          await mongoApi.seed({
            profile: DEFAULT_PROFILE,
            weeklyPlan: createInitialWeeklyPlan(),
            pantryItems: INITIAL_PANTRY_ITEMS,
            groceryItems: INITIAL_GROCERY_ITEMS,
          });
          if (!cancelled) {
            setProfile(DEFAULT_PROFILE);
            setWeeklyPlan(createInitialWeeklyPlan());
            setPantryItems(INITIAL_PANTRY_ITEMS);
            setGroceryItems(INITIAL_GROCERY_ITEMS);
          }
          return;
        }

        if (remote.profile) setProfile(remote.profile);
        if (remote.weeklyPlan && Object.keys(remote.weeklyPlan).length > 0) {
          setWeeklyPlan((prev) => ({
            ...prev,
            ...(remote.weeklyPlan as Partial<Record<DayOfWeek, DayPlanState>>),
          }));
        }
        setPantryItems(remote.pantryItems);
        setGroceryItems(remote.groceryItems);
      } catch {
        // Gracefully continue with local browser storage if MongoDB is unavailable
        mongoConnectedRef.current = false;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Mirror state to localStorage as local cache
  useEffect(() => {
    try {
      window.localStorage.setItem('nutrilens_profile', JSON.stringify(profile));
    } catch {
      // Ignore storage errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem('nutrilens_weekly_plan', JSON.stringify(weeklyPlan));
    } catch {
      // Ignore storage errors
    }
  }, [weeklyPlan]);

  useEffect(() => {
    try {
      window.localStorage.setItem('nutrilens_pantry', JSON.stringify(pantryItems));
    } catch {
      // Ignore storage errors
    }
  }, [pantryItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem('nutrilens_grocery', JSON.stringify(groceryItems));
    } catch {
      // Ignore storage errors
    }
  }, [groceryItems]);

  const expiringCount = pantryItems.filter((item) => item.daysLeft <= 2).length;

  const handleSaveProfile = useCallback(
    (next: UserProfile) => {
      setProfile(next);
      if (mongoConnectedRef.current) {
        mongoApi.saveProfile(next).catch((err) => {
          showToast(err instanceof Error ? err.message : 'Failed to save goals.', 'error');
        });
      }
      showToast(`Targets updated for ${next.goal} (${next.diet}).`, 'success');
    },
    [showToast]
  );

  const handleUpdateDay = useCallback(
    (day: DayOfWeek, updater: (prev: DayPlanState) => DayPlanState) => {
      setWeeklyPlan((prev) => {
        const nextDay = updater(prev[day]);
        if (mongoConnectedRef.current) {
          mongoApi.saveDayPlan(day, nextDay).catch((err) => {
            showToast(err instanceof Error ? err.message : 'Failed to save meal plan.', 'error');
          });
        }
        return {
          ...prev,
          [day]: nextDay,
        };
      });
    },
    [showToast]
  );

  const handleLogRescueMeal = useCallback(
    (meal: RescueMeal) => {
      handleUpdateDay(activeDay, (prev) => ({
        ...prev,
        customMeals: {
          ...prev.customMeals,
          [meal.slot]: {
            id: meal.id,
            name: meal.name,
            kcal: meal.kcal,
            p: meal.protein,
            c: meal.carbs,
            f: meal.fats,
            time: meal.time,
            batch: 'Snap-to-Meal Rescue',
            badge: 'Rescued',
            img: meal.img,
            tags: ['Rescue'],
            ingredients: detected.map((d) => d.name),
            tip: meal.tip,
            steps: meal.steps,
            timerSeconds: meal.timerSeconds || 180,
          },
        },
        adherence: {
          ...prev.adherence,
          [meal.slot]: 'Ate as planned',
        },
      }));
      showToast(`Logged "${meal.name}" to ${activeDay}'s ${meal.slot}!`, 'success');
    },
    [activeDay, detected, handleUpdateDay, showToast]
  );

  const handleRescueFromNames = useCallback(
    (names: string[]) => {
      const existingLower = new Set(detected.map((d) => d.name.toLowerCase()));
      const additions: DetectedIngredient[] = [];
      for (const n of names) {
        if (!existingLower.has(n.toLowerCase())) {
          additions.push({ name: n, conf: 'Pantry' });
        }
      }
      if (additions.length > 0) {
        setDetected((prev) => [...additions, ...prev]);
      }
      setActivePage('snap');
      showToast('Expiring items loaded into Snap-to-Meal Rescue.');
    },
    [detected, showToast]
  );

  const handleSyncGroceryFromPlan = useCallback(() => {
    const stocked = new Set(pantryItems.map((i) => i.name.toLowerCase()));
    const alreadyOnList = new Set(groceryItems.map((i) => i.name.toLowerCase()));
    const needed = new Set<string>();

    for (const d of DAYS_OF_WEEK) {
      const state = weeklyPlan[d];
      for (const slot of MEAL_SLOTS) {
        if (slot === 'Dinner' && state.outsideDinner) continue;
        const meal = state.customMeals[slot] || MEAL_OPTIONS[slot][state.indices[slot] % MEAL_OPTIONS[slot].length];
        for (const ing of meal.ingredients) {
          needed.add(ing);
        }
      }
    }

    const added: GroceryItem[] = [];
    for (const ing of needed) {
      const lower = ing.toLowerCase();
      const inPantry = Array.from(stocked).some((p) => p.includes(lower) || lower.includes(p));
      if (!inPantry && !alreadyOnList.has(lower)) {
        added.push({
          id: `g-sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: ing,
          category: INGREDIENT_CATEGORY_MAP[ing] || 'Fresh Produce',
          quantity: profile.servings > 2 ? '2 packs' : '1 pack',
          checked: false,
          source: 'plan',
        });
      }
    }

    if (added.length === 0) {
      showToast('Your Grocery List already covers every planned meal.');
    } else {
      setGroceryItems((prev) => [...added, ...prev]);
      if (mongoConnectedRef.current) {
        mongoApi.batchAddGroceryItems(added).catch((err) => {
          showToast(err instanceof Error ? err.message : 'Failed to sync groceries.', 'error');
        });
      }
      showToast(`Added ${added.length} missing ingredient(s) from your Weekly Plan.`, 'success');
    }
  }, [groceryItems, pantryItems, profile.servings, showToast, weeklyPlan]);

  const handleMoveCheckedToPantry = useCallback(() => {
    const checked = groceryItems.filter((i) => i.checked);
    if (checked.length === 0) return;

    const categoryMap: Record<GroceryCategory, PantryCategory> = {
      'Fresh Produce': 'Produce',
      'Protein & Dairy': 'Dairy & Protein',
      'Grains & Lentils': 'Grains & Lentils',
      'Spices & Basics': 'Snacks & Staples',
    };

    const newPantry: PantryItem[] = checked.map((item) => ({
      id: `p-restock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: item.name,
      category: categoryMap[item.category],
      quantity: item.quantity,
      daysLeft: item.category === 'Fresh Produce' ? 5 : item.category === 'Protein & Dairy' ? 7 : 90,
      notes: 'Restocked from Grocery List',
    }));

    setPantryItems((prev) => [...newPantry, ...prev]);
    setGroceryItems((prev) => prev.filter((i) => !i.checked));

    if (mongoConnectedRef.current) {
      mongoApi.stockCheckedGroceries().then((res) => {
        if (res.restocked.length > 0) {
          setPantryItems((prev) => {
            const withoutTemp = prev.filter((p) => !newPantry.some((t) => t.id === p.id));
            return [...res.restocked, ...withoutTemp];
          });
        }
      }).catch((err) => {
        showToast(err instanceof Error ? err.message : 'Failed to restock pantry.', 'error');
      });
    }

    showToast(`Restocked ${checked.length} item(s) into Pantry Radar.`, 'success');
  }, [groceryItems, showToast]);

  // Onboarding screen uses its own dedicated Stitch wizard chrome
  if (activePage === 'goals') {
    return (
      <>
        <OnboardingGoalsPage
          profile={profile}
          onSaveProfile={handleSaveProfile}
          onOpenPlanner={() => setActivePage('planner')}
        />
        <ToastContainer toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <AppShell
      activePage={activePage}
      onNavigate={setActivePage}
      expiringCount={expiringCount}
    >
      {activePage === 'planner' && (
        <WeeklyMealPlannerPage
          profile={profile}
          activeDay={activeDay}
          onSelectDay={setActiveDay}
          weeklyPlan={weeklyPlan}
          onUpdateDay={handleUpdateDay}
          pantryItems={pantryItems}
          onRescueExpiring={() =>
            handleRescueFromNames(pantryItems.filter((i) => i.daysLeft <= 2).map((i) => i.name))
          }
          onOpenPrep={setPrepModal}
          onToast={(text) => showToast(text)}
        />
      )}

      {activePage === 'snap' && (
        <SnapToMealPage
          profile={profile}
          detected={detected}
          onChangeDetected={setDetected}
          rescueMeals={rescueMeals}
          onChangeRescueMeals={setRescueMeals}
          onLogRescueMeal={handleLogRescueMeal}
          onOpenPrep={setPrepModal}
          onToast={showToast}
        />
      )}

      {activePage === 'pantry' && (
        <PantryRadarPage
          items={pantryItems}
          onAddItem={(item) => {
            const created: PantryItem = {
              ...item,
              id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            };
            setPantryItems((prev) => [created, ...prev]);
            if (mongoConnectedRef.current) {
              mongoApi.addPantryItem(created).catch((err) => {
                showToast(err instanceof Error ? err.message : 'Failed to save item.', 'error');
              });
            }
            showToast(`Added ${item.name} to Pantry Radar.`);
          }}
          onUpdateDays={(id, delta) => {
            setPantryItems((prev) =>
              prev.map((item) => {
                if (item.id !== id) return item;
                const nextDays = Math.max(0, item.daysLeft + delta);
                if (mongoConnectedRef.current) {
                  mongoApi.updatePantryItem(id, { daysLeft: nextDays }).catch(() => {});
                }
                return { ...item, daysLeft: nextDays };
              })
            );
          }}
          onRemoveItem={(id, reason) => {
            const target = pantryItems.find((i) => i.id === id);
            setPantryItems((prev) => prev.filter((i) => i.id !== id));
            if (mongoConnectedRef.current) {
              mongoApi.deletePantryItem(id).catch((err) => {
                showToast(err instanceof Error ? err.message : 'Failed to delete item.', 'error');
              });
            }
            if (target) {
              showToast(
                reason === 'used'
                  ? `Marked ${target.name} as used.`
                  : `Removed ${target.name} from Pantry Radar.`
              );
            }
          }}
          onRescueItems={handleRescueFromNames}
        />
      )}

      {activePage === 'grocery' && (
        <GroceryListPage
          profile={profile}
          items={groceryItems}
          onToggleItem={(id) =>
            setGroceryItems((prev) =>
              prev.map((item) => {
                if (item.id !== id) return item;
                const checked = !item.checked;
                if (mongoConnectedRef.current) {
                  mongoApi.updateGroceryItem(id, { checked }).catch(() => {});
                }
                return { ...item, checked };
              })
            )
          }
          onAddItem={(name, category, quantity) => {
            const created: GroceryItem = {
              id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name,
              category,
              quantity,
              checked: false,
              source: 'manual',
            };
            setGroceryItems((prev) => [created, ...prev]);
            if (mongoConnectedRef.current) {
              mongoApi.addGroceryItem(created).catch((err) => {
                showToast(err instanceof Error ? err.message : 'Failed to save grocery item.', 'error');
              });
            }
            showToast(`Added ${name} to Grocery List.`);
          }}
          onDeleteItem={(id) => {
            setGroceryItems((prev) => prev.filter((i) => i.id !== id));
            if (mongoConnectedRef.current) {
              mongoApi.deleteGroceryItem(id).catch(() => {});
            }
          }}
          onClearChecked={() => {
            setGroceryItems((prev) => prev.filter((i) => !i.checked));
            if (mongoConnectedRef.current) {
              mongoApi.clearCheckedGroceries().catch(() => {});
            }
            showToast('Cleared checked items.');
          }}
          onSyncFromPlan={handleSyncGroceryFromPlan}
          onMoveCheckedToPantry={handleMoveCheckedToPantry}
        />
      )}

      <PrepModeModal
        data={prepModal}
        onClose={() => setPrepModal(null)}
        onTimerComplete={(title) => showToast(`Flip or serve! Timer complete for ${title}.`, 'success')}
      />

      <ToastContainer toast={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}
