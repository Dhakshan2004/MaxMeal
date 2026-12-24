import React, { useRef, useState } from 'react';
import { ImagePlus, X, Sparkles, Loader2, ChefHat } from 'lucide-react';
import { STITCH_IMAGES } from '../data/seedData';
import { DetectedIngredient, RescueMeal, UserProfile } from '../types';
import { MealImage } from './MealImage';
import { PrepModalData } from './PrepModeModal';

interface UploadedPhoto {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
}

interface SnapToMealPageProps {
  profile: UserProfile;
  detected: DetectedIngredient[];
  onChangeDetected: (next: DetectedIngredient[]) => void;
  rescueMeals: RescueMeal[];
  onChangeRescueMeals: (next: RescueMeal[]) => void;
  onLogRescueMeal: (meal: RescueMeal) => void;
  onOpenPrep: (modal: PrepModalData) => void;
  onToast: (text: string, tone?: 'default' | 'success' | 'warning' | 'error') => void;
}

const KITCHEN_BASICS = ['Oil & Ghee', 'Salt & Spices', 'Curd / Yogurt', 'Water'];

export function SnapToMealPage({
  profile,
  detected,
  onChangeDetected,
  rescueMeals,
  onChangeRescueMeals,
  onLogRescueMeal,
  onOpenPrep,
  onToast,
}: SnapToMealPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [manualInput, setManualInput] = useState('');
  const [enabledBasics, setEnabledBasics] = useState<string[]>(KITCHEN_BASICS);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remaining = Math.max(0, 3 - photos.length);
    const chosen = Array.from(fileList).slice(0, remaining || 3);

    Promise.all(
      chosen.map(
        (file) =>
          new Promise<UploadedPhoto>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: file.name,
                mimeType: file.type || 'image/jpeg',
                dataUrl: String(reader.result || ''),
              });
            reader.onerror = () => reject(new Error('Failed to read image file.'));
            reader.readAsDataURL(file);
          })
      )
    )
      .then((loaded) => {
        setPhotos((prev) => {
          const merged = remaining === 0 ? loaded : [...prev, ...loaded];
          return merged.slice(0, 3);
        });
        setErrorMessage(null);
      })
      .catch(() => {
        onToast('Could not read one of the selected images.', 'error');
      });
  };

  const handleAddManual = (e?: React.FormEvent) => {
    e?.preventDefault();
    const val = manualInput.trim();
    if (!val) return;
    onChangeDetected([...detected, { name: val, conf: 'Manual' }]);
    setManualInput('');
  };

  const toggleBasic = (basic: string) => {
    setEnabledBasics((prev) =>
      prev.includes(basic) ? prev.filter((b) => b !== basic) : [...prev, basic]
    );
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setErrorMessage(null);
    try {
      const response = await fetch('/api/analyze-pantry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: photos.map((p) => ({ mimeType: p.mimeType, data: p.dataUrl })),
          manualItems: detected.map((d) => d.name),
          basics: enabledBasics,
          profile: {
            goal: profile.goal,
            diet: profile.diet,
            timeLimit: profile.timeLimit,
            allergies: profile.allergies,
            servings: profile.servings,
          },
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Analysis failed. Please try again.');
      }

      if (Array.isArray(payload.detectedIngredients) && payload.detectedIngredients.length > 0) {
        onChangeDetected(
          payload.detectedIngredients.map((item: { name: string; confidence: string }) => ({
            name: item.name,
            conf: item.confidence || 'AI',
          }))
        );
      }

      if (Array.isArray(payload.rescueMeals) && payload.rescueMeals.length > 0) {
        const fallbackImgs = [
          STITCH_IMAGES.ragiChilla,
          STITCH_IMAGES.milletKhichdi,
          STITCH_IMAGES.pantryCounter,
        ];
        onChangeRescueMeals(
          payload.rescueMeals.slice(0, 3).map((meal: RescueMeal, i: number) => ({
            ...meal,
            id: meal.id || `ai-meal-${Date.now()}-${i}`,
            img: fallbackImgs[i % fallbackImgs.length],
          }))
        );
      }

      onToast('Rescue meals updated from your current pantry!', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI Vision service.';
      setErrorMessage(msg);
      onToast(msg, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const photoCountLabel = `${Math.max(1, photos.length)}/3`;
  const mainPreviewUrl = photos[0]?.dataUrl || STITCH_IMAGES.pantryCounter;

  return (
    <div className="flex flex-col gap-8">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700">
            AI Vision · Strictly filtered for {profile.diet}
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-[38px] text-slate-900 leading-[1.08] mt-1">
            Snap-to-Meal Rescue
          </h1>
        </div>
        <button
          type="button"
          disabled={isAnalyzing}
          onClick={handleAnalyze}
          className="brand-gradient inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm shadow-emerald-700/20 hover:shadow-md hover:brightness-105 active:scale-[0.98] disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Analyzing…</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Analyze Pantry</span>
            </>
          )}
        </button>
      </div>

      {/* Top Split: Full-Bleed Camera Frame + Ingredient Workbench */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Camera Upload Frame */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilesSelected(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="surface-card relative flex-1 min-h-[260px] rounded-3xl overflow-hidden cursor-pointer group"
          >
            <MealImage
              src={mainPreviewUrl}
              alt="Detected kitchen ingredients on counter"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent"
            />
            <div className="absolute bottom-4 inset-x-5 flex items-center justify-between text-xs font-semibold text-white">
              <span className="inline-flex items-center gap-2">
                <ImagePlus className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                <span>Upload 1–3 fridge or pantry photos</span>
              </span>
              <span className="tabular-nums opacity-85">{photoCountLabel}</span>
            </div>
          </div>

          {photos.length > 1 && (
            <div className="flex items-center gap-2">
              {photos.map((photo) => (
                <div key={photo.id} className="relative w-14 h-14 rounded-xl overflow-hidden shadow-sm">
                  <img src={photo.dataUrl} alt={photo.name} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    aria-label={`Remove ${photo.name}`}
                    onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                    className="absolute top-1 right-1 w-4 h-4 rounded-full bg-slate-900/80 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => handleFilesSelected(e.target.files)}
            className="sr-only"
          />
        </div>

        {/* Right: Clean Ingredient Workbench */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="font-display font-bold text-xl text-slate-900">
                Detected Ingredients
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Review detected items or add unpictured staples before analyzing.
              </p>
            </div>

            {errorMessage && (
              <p className="text-xs text-red-700 bg-red-50 rounded-xl px-4 py-2.5">
                {errorMessage}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {detected.length === 0 ? (
                <span className="text-sm text-slate-500">
                  No ingredients listed yet. Upload a photo or add items below.
                </span>
              ) : (
                detected.map((item, idx) => (
                  <button
                    key={`${item.name}-${idx}`}
                    type="button"
                    onClick={() => onChangeDetected(detected.filter((_, i) => i !== idx))}
                    aria-label={`Remove ${item.name}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-red-50 text-emerald-900 hover:text-red-800 text-xs font-semibold transition-colors cursor-pointer group"
                  >
                    <span>{item.name}</span>
                    <span className="text-[11px] text-emerald-600/80 group-hover:text-red-500 font-medium tabular-nums">
                      {item.conf}
                    </span>
                    <X className="w-3 h-3 opacity-50 group-hover:opacity-100" aria-hidden="true" />
                  </button>
                ))
              )}
            </div>

            <form onSubmit={handleAddManual} className="flex items-center gap-2.5">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Add unpictured staple (e.g., Curd, Green Chili)..."
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
              <button
                type="submit"
                className="shrink-0 px-5 py-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Add
              </button>
            </form>
          </div>

          <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-500">
              Kitchen basics assumed
            </span>
            <div className="flex flex-wrap gap-1.5">
              {KITCHEN_BASICS.map((basic) => {
                const active = enabledBasics.includes(basic);
                return (
                  <button
                    key={basic}
                    type="button"
                    onClick={() => toggleBasic(basic)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-sky-50 text-sky-800'
                        : 'bg-slate-100 text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    {basic}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Ranked Recipe Suggestions */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display font-bold text-xl text-slate-900">
            Ranked Rescue Meals
          </h2>
          <span className="text-xs text-slate-500">
            Sorted by pantry match &amp; prep speed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {rescueMeals.map((meal) => {
            const accentClass =
              meal.badgeTone === 'tertiary'
                ? 'text-amber-700'
                : meal.badgeTone === 'secondary'
                  ? 'text-sky-700'
                  : 'text-emerald-700';

            return (
              <article
                key={meal.id}
                className="surface-card surface-card-interactive rounded-2xl overflow-hidden flex flex-col justify-between h-full"
              >
                <div>
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <MealImage
                      src={meal.img}
                      alt={meal.name}
                      className="w-full h-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-3 right-4 text-xs font-semibold text-white tabular-nums">
                      {meal.time}
                    </span>
                  </div>

                  <div className="p-5 flex flex-col gap-2">
                    <span className={`text-xs font-bold ${accentClass}`}>
                      {meal.badge}
                    </span>
                    <h3 className="font-display font-bold text-lg text-slate-900 leading-snug">
                      {meal.name}
                    </h3>
                    <p className="text-xs font-semibold text-slate-500 tabular-nums">
                      {meal.kcal} kcal · {meal.protein}g Protein · {meal.carbs}g Carbs
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed pt-1">
                      {meal.tip}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPrep({
                        title: meal.name,
                        subtitle: '1-Pan / Tawa Prep Mode',
                        steps: meal.steps,
                        timerSeconds: meal.timerSeconds || 180,
                        tip: meal.tip,
                        logLabel: "Log to Today's Plan",
                        onLog: () => onLogRescueMeal(meal),
                      })
                    }
                    className="brand-gradient flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm shadow-emerald-700/20 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                  >
                    <ChefHat className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>1-Pan Prep</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLogRescueMeal(meal)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Log Meal
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
