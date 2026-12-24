import { useState } from 'react';
import {
  Leaf,
  ArrowRight,
  TrendingDown,
  Dumbbell,
  Scale,
  Zap,
  Check,
} from 'lucide-react';
import { ALL_STAPLES, MACRO_PRESETS } from '../data/seedData';
import { BudgetTier, DietType, GoalType, TimeLimitType, UserProfile } from '../types';

interface OnboardingGoalsPageProps {
  profile: UserProfile;
  onSaveProfile: (next: UserProfile) => void;
  onOpenPlanner: () => void;
}

const GOAL_CARDS: Array<{
  goal: GoalType;
  tag: string;
  desc: string;
  icon: typeof TrendingDown;
}> = [
  {
    goal: 'Fat Loss',
    tag: '-350 kcal',
    desc: 'High satiety fiber & lean protein deficit.',
    icon: TrendingDown,
  },
  {
    goal: 'Muscle Gain',
    tag: 'High Protein',
    desc: '+250 kcal lean surplus with 1.8g/kg protein.',
    icon: Dumbbell,
  },
  {
    goal: 'Maintenance',
    tag: 'Balanced',
    desc: 'Weight stability with flexible weekend meals.',
    icon: Scale,
  },
  {
    goal: 'Steady Energy',
    tag: 'Low GI',
    desc: 'Slow-release millets & lentils for focus.',
    icon: Zap,
  },
];

const DIET_OPTIONS: Array<{ value: DietType; label: string }> = [
  { value: 'Vegetarian', label: 'Vegetarian' },
  { value: 'Eggetarian', label: 'Eggetarian' },
  { value: 'Non-Vegetarian', label: 'Non-Veg' },
  { value: 'Vegan', label: 'Vegan' },
];

const TIME_OPTIONS: Array<{ value: TimeLimitType; label: string; sub: string }> = [
  { value: '15 min', label: '15 min Quick', sub: 'Fast skillet meals' },
  { value: '30 min', label: '30 min Standard', sub: 'Balanced home prep' },
  { value: 'Batch Prep', label: 'Batch Prep', sub: 'Shared weekly bases' },
];

export function OnboardingGoalsPage({
  profile,
  onSaveProfile,
  onOpenPlanner,
}: OnboardingGoalsPageProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [draft, setDraft] = useState<UserProfile>(profile);

  const macro = MACRO_PRESETS[draft.goal] || MACRO_PRESETS['Muscle Gain'];

  const kickers: Record<1 | 2 | 3, string> = {
    1: 'Step 1 of 3 · Primary Goal',
    2: 'Step 2 of 3 · Diet & Staples',
    3: 'Step 3 of 3 · Time & Household',
  };

  const titles: Record<1 | 2 | 3, string> = {
    1: 'What are we optimizing for?',
    2: 'Set your kitchen preferences',
    3: 'Match your daily schedule',
  };

  const toggleStaple = (staple: string) => {
    setDraft((prev) => {
      const exists = prev.staples.includes(staple);
      return {
        ...prev,
        staples: exists ? prev.staples.filter((s) => s !== staple) : [...prev.staples, staple],
      };
    });
  };

  const handleNext = () => {
    if (step < 3) {
      setStep((s) => (s + 1) as 1 | 2 | 3);
    } else {
      onSaveProfile({ ...draft, onboarded: true });
      onOpenPlanner();
    }
  };

  const timeSummaryLabel =
    draft.timeLimit === '15 min'
      ? '15 min Quick'
      : draft.timeLimit === '30 min'
        ? '30 min Standard'
        : 'Batch Prep';

  return (
    <div className="app-canvas min-h-screen flex flex-col overflow-x-hidden">
      {/* Sleek Top Bar matching AppShell */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-emerald-950/[0.06]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onOpenPlanner}
            className="flex items-center gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg whitespace-nowrap"
          >
            <span className="w-8 h-8 rounded-lg brand-gradient flex items-center justify-center text-white shadow-sm shadow-emerald-700/25">
              <Leaf className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-display font-bold text-lg tracking-tight text-slate-900">
              NutriLens <span className="brand-gradient-text">AI</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPlanner}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Skip to Planner</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Split Wizard */}
      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch animate-view-in">
        {/* Left: Crisp Elevated Wizard Card */}
        <section className="lg:col-span-7 surface-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-7">
          <div className="flex flex-col gap-6">
            <div className="flex items-start sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-emerald-700 block">{kickers[step]}</span>
                <h1 className="font-display font-extrabold text-2xl sm:text-[32px] text-slate-900 leading-tight mt-1">
                  {titles[step]}
                </h1>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 pt-1.5" aria-label="Wizard progress">
                {[1, 2, 3].map((dot) => (
                  <button
                    key={dot}
                    type="button"
                    onClick={() => setStep(dot as 1 | 2 | 3)}
                    aria-label={`Go to step ${dot}`}
                    className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                      dot === step
                        ? 'w-8 brand-gradient'
                        : dot < step
                          ? 'w-4 bg-emerald-400'
                          : 'w-4 bg-slate-200 hover:bg-slate-300'
                    }`}
                  />
                ))}
              </div>
            </div>

            {step === 1 && (
              <div className="flex flex-col gap-5">
                <p className="text-sm text-slate-600 leading-relaxed">
                  Your goal sets the deterministic calorie and macro split before any AI recipe selection runs.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Primary nutrition goal">
                  {GOAL_CARDS.map(({ goal, tag, desc, icon: Icon }) => {
                    const selected = draft.goal === goal;
                    return (
                      <button
                        key={goal}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setDraft((prev) => ({ ...prev, goal }))}
                        className={`text-left p-5 rounded-2xl border transition-all duration-150 flex flex-col gap-2 cursor-pointer active:scale-[0.99] ${
                          selected
                            ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30'
                            : 'border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-emerald-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                              selected
                                ? 'brand-gradient text-white shadow-sm'
                                : 'bg-white text-emerald-700 border border-slate-200/60'
                            }`}
                          >
                            <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                          </span>
                          {selected ? (
                            <span className="w-5 h-5 rounded-full bg-emerald-600 text-white inline-flex items-center justify-center">
                              <Check className="w-3 h-3" aria-hidden="true" />
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-slate-500">{tag}</span>
                          )}
                        </div>
                        <span className="font-display font-bold text-base text-slate-900 mt-1">
                          {goal}
                        </span>
                        <span className="text-xs text-slate-600 leading-relaxed">
                          {desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-6">
                <div>
                  <span className="text-xs font-bold text-slate-900 block mb-2.5">
                    Dietary Preference
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-100">
                    {DIET_OPTIONS.map(({ value, label }) => {
                      const selected = draft.diet === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, diet: value }))}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                            selected
                              ? 'bg-white text-emerald-800 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold text-slate-900 block mb-2.5">
                    Preferred Kitchen Staples
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ALL_STAPLES.map((staple) => {
                      const active = draft.staples.includes(staple);
                      return (
                        <button
                          key={staple}
                          type="button"
                          onClick={() => toggleStaple(staple)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            active
                              ? 'bg-emerald-800 border-emerald-800 text-white'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-300'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" aria-hidden="true" />}
                          <span>{staple}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="allergy-input"
                    className="text-xs font-bold text-slate-900 block mb-1.5"
                  >
                    Allergies or Dislikes
                  </label>
                  <input
                    id="allergy-input"
                    type="text"
                    value={draft.allergies}
                    onChange={(e) => setDraft((prev) => ({ ...prev, allergies: e.target.value }))}
                    placeholder="e.g., Peanuts, mushrooms, shellfish"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="flex flex-col gap-6">
                <div>
                  <span className="text-xs font-bold text-slate-900 block mb-2.5">
                    Daily Cooking Time Limit
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {TIME_OPTIONS.map(({ value, label, sub }) => {
                      const selected = draft.timeLimit === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, timeLimit: value }))}
                          className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                            selected
                              ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30'
                              : 'border-slate-200/80 bg-slate-50/40 hover:bg-white hover:border-emerald-300'
                          }`}
                        >
                          <span className="text-xs font-bold text-slate-900 block">{label}</span>
                          <span className="text-[11px] text-slate-500 block mt-0.5">{sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="household-select"
                      className="text-xs font-bold text-slate-900 block mb-1.5"
                    >
                      Household Size
                    </label>
                    <select
                      id="household-select"
                      value={draft.servings}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, servings: Number(e.target.value) || 2 }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value={1}>1 Serving (Solo / Hostel)</option>
                      <option value={2}>2 Servings (Couple / Roommates)</option>
                      <option value={3}>3 Servings</option>
                      <option value={4}>4 Servings (Family)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="budget-select"
                      className="text-xs font-bold text-slate-900 block mb-1.5"
                    >
                      Weekly Budget Tier
                    </label>
                    <select
                      id="budget-select"
                      value={draft.budget}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, budget: e.target.value as BudgetTier }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="Student / Saver">Student / Saver (Local staples)</option>
                      <option value="Balanced">Balanced (Everyday fresh)</option>
                      <option value="Premium">Premium (Specialty &amp; organic)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          <footer className="flex items-center justify-between gap-4 pt-5 border-t border-slate-100">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3)}
              className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="brand-gradient inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white shadow-sm shadow-emerald-700/20 hover:shadow-md hover:brightness-105 active:scale-[0.98] transition-all text-xs font-bold cursor-pointer"
            >
              <span>{step === 3 ? 'Build My Weekly Plan' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </footer>
        </section>

        {/* Right: Signature Rich Emerald-Teal-Ocean Summary Panel (Zero Nested Boxes) */}
        <aside className="lg:col-span-5 hero-emerald rounded-3xl p-6 sm:p-8 text-white flex flex-col justify-between gap-7">
          <div className="flex flex-col gap-6">
            <header className="flex items-baseline justify-between gap-2">
              <h2 className="font-display font-bold text-xl text-white">
                Daily Summary
              </h2>
              <span className="text-xs font-semibold text-emerald-200">
                {draft.goal}
              </span>
            </header>

            <div>
              <span className="text-xs font-medium text-emerald-100/80 block">
                Daily energy budget
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-display font-extrabold text-5xl tabular-nums tracking-tight">
                  {macro.kcal.toLocaleString()}
                </span>
                <span className="text-sm font-medium text-emerald-100/80">kcal / day</span>
              </div>
            </div>

            {/* Clean macro ratio bar */}
            <div className="flex flex-col gap-4">
              <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-1 bg-white/15">
                <div
                  className="h-full bg-sky-300 rounded-l-full transition-all duration-300"
                  style={{ width: `${macro.pPct}%` }}
                />
                <div
                  className="h-full bg-emerald-300 transition-all duration-300"
                  style={{ width: `${macro.cPct}%` }}
                />
                <div
                  className="h-full bg-amber-300 rounded-r-full transition-all duration-300"
                  style={{ width: `${macro.fPct}%` }}
                />
              </div>

              <div className="grid grid-cols-3 divide-x divide-white/15 pt-2">
                <div className="pr-3">
                  <span className="text-xs font-medium text-sky-200 block">Protein</span>
                  <span className="font-display font-extrabold text-2xl tabular-nums block mt-0.5">
                    {macro.p}g
                  </span>
                  <span className="text-xs text-white/65 tabular-nums">{macro.pPct}%</span>
                </div>
                <div className="px-4">
                  <span className="text-xs font-medium text-emerald-200 block">Carbs</span>
                  <span className="font-display font-extrabold text-2xl tabular-nums block mt-0.5">
                    {macro.c}g
                  </span>
                  <span className="text-xs text-white/65 tabular-nums">{macro.cPct}%</span>
                </div>
                <div className="pl-4">
                  <span className="text-xs font-medium text-amber-200 block">Fats</span>
                  <span className="font-display font-extrabold text-2xl tabular-nums block mt-0.5">
                    {macro.f}g
                  </span>
                  <span className="text-xs text-white/65 tabular-nums">{macro.fPct}%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col divide-y divide-white/12 pt-4 border-t border-white/15 text-xs">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-emerald-100/75">Diet filter</span>
              <span className="font-semibold text-white">{draft.diet}</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-emerald-100/75">Prep window</span>
              <span className="font-semibold text-white">{timeSummaryLabel}</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-emerald-100/75">Portion multiplier</span>
              <span className="font-semibold text-white tabular-nums">
                {draft.servings} {draft.servings === 1 ? 'Serving' : 'Servings'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-emerald-100/75">Budget tier</span>
              <span className="font-semibold text-white">{draft.budget}</span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
