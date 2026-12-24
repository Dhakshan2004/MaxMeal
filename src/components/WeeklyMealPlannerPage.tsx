import {
  Clock,
  ArrowRight,
  Layers,
  ArrowLeftRight,
  ThumbsUp,
  ThumbsDown,
  ChefHat,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  MACRO_PRESETS,
  MEAL_OPTIONS,
  MEAL_SLOTS,
} from '../data/seedData';
import {
  AdherenceStatus,
  DayOfWeek,
  DayPlanState,
  FlavorRating,
  MealOption,
  MealSlot,
  MoodMode,
  PantryItem,
  UserProfile,
} from '../types';
import { MealImage } from './MealImage';
import { PrepModalData } from './PrepModeModal';

interface WeeklyMealPlannerPageProps {
  profile: UserProfile;
  activeDay: DayOfWeek;
  onSelectDay: (day: DayOfWeek) => void;
  weeklyPlan: Record<DayOfWeek, DayPlanState>;
  onUpdateDay: (day: DayOfWeek, updater: (prev: DayPlanState) => DayPlanState) => void;
  pantryItems: PantryItem[];
  onRescueExpiring: () => void;
  onOpenPrep: (modal: PrepModalData) => void;
  onToast: (text: string) => void;
}

const MOOD_MODES: Array<{ mode: MoodMode; label: string }> = [
  { mode: 'Normal', label: 'Normal' },
  { mode: 'Low Energy', label: 'Low Energy (10m)' },
  { mode: 'Study Sprint', label: 'Study Sprint' },
  { mode: 'Post-Workout', label: 'Post-Workout' },
  { mode: 'Busy / Travel', label: 'Busy / Travel' },
];

export function WeeklyMealPlannerPage({
  profile,
  activeDay,
  onSelectDay,
  weeklyPlan,
  onUpdateDay,
  pantryItems,
  onRescueExpiring,
  onOpenPrep,
  onToast,
}: WeeklyMealPlannerPageProps) {
  const dayState = weeklyPlan[activeDay];
  const target = MACRO_PRESETS[profile.goal] || MACRO_PRESETS['Steady Energy'];
  const expiringItems = pantryItems.filter((item) => item.daysLeft <= 2);

  const getMealForSlot = (slot: MealSlot): MealOption => {
    const custom = dayState.customMeals[slot];
    if (custom) return custom;
    const options = MEAL_OPTIONS[slot];
    return options[dayState.indices[slot] % options.length];
  };

  let totalKcal = 0;
  let totalP = 0;
  let totalC = 0;
  let totalF = 0;

  const slotEntries = MEAL_SLOTS.map((slot) => {
    const isOutside = slot === 'Dinner' && dayState.outsideDinner;
    const meal = getMealForSlot(slot);
    const kcal = isOutside ? dayState.outsideKcal : meal.kcal;
    const p = isOutside ? 22 : meal.p;
    const c = isOutside ? 75 : meal.c;
    const f = isOutside ? 24 : meal.f;

    totalKcal += kcal;
    totalP += p;
    totalC += c;
    totalF += f;

    return { slot, isOutside, meal, kcal, p, c, f };
  });

  const pct = Math.min(100, Math.round((totalKcal / target.kcal) * 100));
  const rawPct = Math.round((totalKcal / target.kcal) * 100);
  const ringCircumference = 276;
  const ringOffset = Math.round(ringCircumference * (1 - pct / 100));

  const pPct = Math.min(100, Math.round((totalP / target.p) * 100));
  const cPct = Math.min(100, Math.round((totalC / target.c) * 100));
  const fPct = Math.min(100, Math.round((totalF / target.f) * 100));

  const statusMeta =
    rawPct >= 85 && rawPct <= 110
      ? { label: 'On Track', className: 'text-emerald-200' }
      : rawPct < 85
        ? { label: 'Under Target', className: 'text-sky-200' }
        : { label: 'Over Target', className: 'text-amber-200' };

  let loggedCount = 0;
  let steadyCount = 0;
  for (const d of DAYS_OF_WEEK) {
    for (const s of MEAL_SLOTS) {
      const status = weeklyPlan[d].adherence[s];
      if (status) {
        loggedCount += 1;
        if (status === 'Ate as planned' || status === 'Modified') steadyCount += 1;
      }
    }
  }

  const handleMoodClick = (mood: MoodMode) => {
    onUpdateDay(activeDay, (prev) => {
      const nextIndices = { ...prev.indices };
      const nextCustom = { ...prev.customMeals };
      if (mood === 'Low Energy') {
        nextIndices.Breakfast = 1;
        nextIndices.Dinner = 1;
        delete nextCustom.Breakfast;
        delete nextCustom.Dinner;
      } else if (mood === 'Post-Workout') {
        nextIndices.Snack = 1;
        nextIndices.Dinner = 0;
        delete nextCustom.Snack;
        delete nextCustom.Dinner;
      } else if (mood === 'Study Sprint') {
        nextIndices.Lunch = 1;
        delete nextCustom.Lunch;
      }
      return { ...prev, mood, indices: nextIndices, customMeals: nextCustom };
    });
    onToast(`Planner tuned for ${mood} mode.`);
  };

  const handleSwap = (slot: MealSlot) => {
    onUpdateDay(activeDay, (prev) => {
      const nextCustom = { ...prev.customMeals };
      delete nextCustom[slot];
      return {
        ...prev,
        customMeals: nextCustom,
        indices: {
          ...prev.indices,
          [slot]: prev.indices[slot] + 1,
        },
      };
    });
    onToast(`Swapped ${slot} to a macro-matched alternative.`);
  };

  const handleAdherence = (slot: MealSlot, status: AdherenceStatus) => {
    onUpdateDay(activeDay, (prev) => ({
      ...prev,
      adherence: {
        ...prev.adherence,
        [slot]: prev.adherence[slot] === status ? '' : status,
      },
    }));
    onToast(`${slot} logged as "${status}".`);
  };

  const handleFlavor = (slot: MealSlot, dir: FlavorRating) => {
    onUpdateDay(activeDay, (prev) => ({
      ...prev,
      flavor: {
        ...prev.flavor,
        [slot]: prev.flavor[slot] === dir ? '' : dir,
      },
    }));
    onToast(
      dir === 'up'
        ? 'Saved to Flavor Memory: more like this.'
        : 'Noted! Future swaps will adjust.'
    );
  };

  return (
    <div className="flex flex-col gap-7">
      {/* Hero Split: Controls Left + Rich Emerald-Teal Macro Snapshot Right */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-6 py-1">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-emerald-700">
                  {profile.goal} · {profile.diet} · {profile.servings}{' '}
                  {profile.servings === 1 ? 'serving' : 'servings'}
                </p>
                <h1 className="font-display font-extrabold text-3xl sm:text-[38px] text-slate-900 leading-[1.08] mt-1">
                  Weekly Meal Planner
                </h1>
              </div>
            </div>

            {/* Clean Day Selector */}
            <div
              role="tablist"
              aria-label="Days of the week"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/80 shadow-sm border border-slate-900/[0.05] overflow-x-auto max-w-full w-fit"
            >
              {DAYS_OF_WEEK.map((day) => {
                const selected = day === activeDay;
                return (
                  <button
                    key={day}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => onSelectDay(day)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'brand-gradient text-white shadow-sm shadow-emerald-700/20'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-xs font-semibold text-slate-500">
              Energy &amp; mood mode
            </span>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Energy and mood mode">
              {MOOD_MODES.map(({ mode, label }) => {
                const selected = dayState.mood === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleMoodClick(mode)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-emerald-900 text-white shadow-sm'
                        : 'bg-white text-slate-600 border border-slate-900/[0.06] hover:border-emerald-300 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Minimal Hairline Footer Row: Outside Dinner + Expiring Rescue */}
          <div className="pt-4 border-t border-emerald-950/[0.08] flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={dayState.outsideDinner}
                  onChange={(e) =>
                    onUpdateDay(activeDay, (prev) => ({ ...prev, outsideDinner: e.target.checked }))
                  }
                  className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Eating dinner outside (canteen / tiffin)
                </span>
              </label>

              {dayState.outsideDinner && (
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={350}
                    max={900}
                    step={50}
                    value={dayState.outsideKcal}
                    onChange={(e) =>
                      onUpdateDay(activeDay, (prev) => ({
                        ...prev,
                        outsideKcal: Number(e.target.value),
                      }))
                    }
                    className="w-28 sm:w-32 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-emerald-700 tabular-nums w-16 text-right">
                    {dayState.outsideKcal} kcal
                  </span>
                </div>
              )}
            </div>

            {expiringItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-emerald-950/[0.06]">
                <div className="flex items-center gap-2 text-xs text-amber-900 min-w-0">
                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    <span className="font-semibold">Use today:</span>{' '}
                    {expiringItems.map((i) => i.name).slice(0, 3).join(', ')} expiring soon
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onRescueExpiring}
                  className="inline-flex items-center gap-1 text-xs font-bold text-amber-800 hover:text-amber-950 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                >
                  <span>Rescue now</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Signature Rich Emerald-Teal-Ocean Macro Hero */}
        <div className="lg:col-span-5 hero-emerald rounded-3xl p-6 sm:p-7 text-white flex flex-col justify-between gap-6">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-emerald-100/90 block">
                {activeDay} snapshot
              </span>
              <h2 className="font-display font-bold text-xl text-white mt-0.5">
                Daily Macro Target
              </h2>
            </div>
            <span className={`text-xs font-bold ${statusMeta.className}`}>
              {statusMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative w-26 h-26 shrink-0 flex items-center justify-center">
              <svg className="w-26 h-26 -rotate-90" viewBox="0 0 104 104" aria-hidden="true">
                <circle
                  cx="52"
                  cy="52"
                  r="44"
                  fill="none"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="8"
                />
                <circle
                  cx="52"
                  cy="52"
                  r="44"
                  fill="none"
                  stroke="url(#heroRingGrad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: 'stroke-dashoffset 400ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
                <defs>
                  <linearGradient id="heroRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6EE7B7" />
                    <stop offset="100%" stopColor="#7DD3FC" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="absolute font-display text-xl font-extrabold text-white tabular-nums">
                {rawPct}%
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <span className="text-xs text-emerald-100/80 block">Calories planned</span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="font-display font-extrabold text-3xl sm:text-4xl text-white tabular-nums leading-none">
                  {totalKcal.toLocaleString()}
                </span>
                <span className="text-xs text-emerald-100/75 tabular-nums">
                  / {target.kcal.toLocaleString()}
                </span>
              </div>
              <p className="text-xs text-emerald-200/90 mt-2 tabular-nums">
                Weekly steady: {steadyCount} / {Math.max(loggedCount, 28)} meals
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/15">
            <div>
              <div className="flex items-baseline justify-between text-xs mb-1.5">
                <span className="text-sky-200 font-medium">Protein</span>
                <span className="font-bold text-white tabular-nums">{totalP}g</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-300 transition-all duration-300"
                  style={{ width: `${pPct}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between text-xs mb-1.5">
                <span className="text-emerald-200 font-medium">Carbs</span>
                <span className="font-bold text-white tabular-nums">{totalC}g</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-300 transition-all duration-300"
                  style={{ width: `${cPct}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between text-xs mb-1.5">
                <span className="text-amber-200 font-medium">Fats</span>
                <span className="font-bold text-white tabular-nums">{totalF}g</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all duration-300"
                  style={{ width: `${fPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Meal Cards Grid */}
      <section aria-label="Daily meal cards" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display font-bold text-xl text-slate-900">
            {activeDay}&apos;s Menu
          </h2>
          <span className="text-xs text-slate-500">
            Shared Foxtail Millet &amp; Moong Dal base · Tap a photo for Prep Mode
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
          {slotEntries.map(({ slot, isOutside, meal, kcal, p, c, f }) => {
            const adh = dayState.adherence[slot];
            const flavor = dayState.flavor[slot];
            const isExpiring = !isOutside && meal.badge.includes('Expiring');

            return (
              <article
                key={slot}
                className="surface-card surface-card-interactive rounded-2xl overflow-hidden flex flex-col justify-between h-full"
              >
                <div>
                  {!isOutside ? (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPrep({
                          title: meal.name,
                          subtitle: `${slot} · ${meal.time} · 1-Pan Prep Guide`,
                          steps: meal.steps,
                          timerSeconds: meal.timerSeconds,
                          tip: meal.tip,
                          logLabel: `Mark ${slot} as Ate`,
                          onLog: () => handleAdherence(slot, 'Ate as planned'),
                        })
                      }
                      className="relative block w-full aspect-[4/3] overflow-hidden cursor-pointer group focus-visible:outline-none"
                    >
                      <MealImage
                        src={meal.img}
                        alt={meal.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent"
                      />
                      <div className="absolute bottom-3 inset-x-4 flex items-center justify-between text-xs font-semibold text-white">
                        <span className="tabular-nums">{meal.time}</span>
                        <span className="inline-flex items-center gap-1 opacity-95 group-hover:translate-x-0.5 transition-transform">
                          <ChefHat className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Prep Mode</span>
                        </span>
                      </div>
                    </button>
                  ) : (
                    <div className="hero-emerald aspect-[4/3] flex flex-col items-center justify-center p-4 text-center text-white">
                      <span className="font-display text-4xl font-extrabold tabular-nums">{kcal}</span>
                      <span className="text-xs text-emerald-100 font-medium mt-1">kcal outside meal</span>
                    </div>
                  )}

                  <div className="p-5 flex flex-col gap-3">
                    <div className="text-xs font-semibold flex items-center gap-1.5 text-slate-500">
                      <span className="text-emerald-700">{slot}</span>
                      <span aria-hidden="true">·</span>
                      <span className={isExpiring ? 'text-amber-600' : 'text-slate-500'}>
                        {isOutside ? 'Mess / Canteen' : meal.badge}
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-[17px] text-slate-900 leading-snug">
                      {isOutside ? 'Outside Canteen / Tiffin Meal' : meal.name}
                    </h3>

                    <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 text-xs tabular-nums">
                      <div>
                        <span className="text-[11px] text-slate-400 block">Kcal</span>
                        <span className="font-bold text-slate-900">{kcal}</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-sky-600 block">Prot</span>
                        <span className="font-bold text-slate-900">{p}g</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-emerald-600 block">Carb</span>
                        <span className="font-bold text-slate-900">{c}g</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-amber-600 block">Fat</span>
                        <span className="font-bold text-slate-900">{f}g</span>
                      </div>
                    </div>

                    {!isOutside && meal.batch !== 'None' && (
                      <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                        <Layers className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                        <span>Batch: {meal.batch}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={isOutside}
                      onClick={() => handleSwap(slot)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Swap</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Thumbs up"
                        onClick={() => handleFlavor(slot, 'up')}
                        className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                          flavor === 'up'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Thumbs down"
                        onClick={() => handleFlavor(slot, 'down')}
                        className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${
                          flavor === 'down'
                            ? 'bg-amber-50 text-amber-700'
                            : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                        }`}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100/80">
                    {(['Ate as planned', 'Modified', 'Skipped'] as AdherenceStatus[]).map((st) => {
                      const active = adh === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleAdherence(slot, st)}
                          className={`py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-emerald-700 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {st === 'Ate as planned' ? 'Ate' : st}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
