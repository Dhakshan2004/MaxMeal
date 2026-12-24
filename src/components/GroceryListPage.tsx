import React, { useMemo, useState } from 'react';
import {
  Plus,
  RefreshCw,
  CheckCircle2,
  Circle,
  Trash2,
  PackagePlus,
} from 'lucide-react';
import { GroceryCategory, GroceryItem, UserProfile } from '../types';

interface GroceryListPageProps {
  profile: UserProfile;
  items: GroceryItem[];
  onToggleItem: (id: string) => void;
  onAddItem: (name: string, category: GroceryCategory, quantity: string) => void;
  onDeleteItem: (id: string) => void;
  onClearChecked: () => void;
  onSyncFromPlan: () => void;
  onMoveCheckedToPantry: () => void;
}

const GROCERY_CATEGORIES: GroceryCategory[] = [
  'Fresh Produce',
  'Protein & Dairy',
  'Grains & Lentils',
  'Spices & Basics',
];

export function GroceryListPage({
  profile,
  items,
  onToggleItem,
  onAddItem,
  onDeleteItem,
  onClearChecked,
  onSyncFromPlan,
  onMoveCheckedToPantry,
}: GroceryListPageProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GroceryCategory>('Fresh Produce');
  const [quantity, setQuantity] = useState('1 pack');

  const checkedCount = items.filter((i) => i.checked).length;
  const pct = items.length > 0 ? Math.round((checkedCount / items.length) * 100) : 0;

  const grouped = useMemo(() => {
    const map: Record<GroceryCategory, GroceryItem[]> = {
      'Fresh Produce': [],
      'Protein & Dairy': [],
      'Grains & Lentils': [],
      'Spices & Basics': [],
    };
    for (const item of items) {
      map[item.category].push(item);
    }
    return map;
  }, [items]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddItem(trimmed, category, quantity.trim() || '1 unit');
    setName('');
    setQuantity('1 pack');
  };

  return (
    <div className="flex flex-col gap-7">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700">
            Scaled for {profile.servings} {profile.servings === 1 ? 'serving' : 'servings'} · Auto-subtracts pantry stock
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-[38px] text-slate-900 leading-[1.08] mt-1">
            Smart Grocery List
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSyncFromPlan}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-slate-800 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sync from Plan</span>
          </button>
          <button
            type="button"
            disabled={checkedCount === 0}
            onClick={onMoveCheckedToPantry}
            className="brand-gradient inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm shadow-emerald-700/20 hover:brightness-105 disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
          >
            <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Stock Checked</span>
          </button>
        </div>
      </div>

      {/* Top Row: Emerald Shopping Progress Hero + Add Custom Item */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 hero-emerald rounded-3xl p-6 sm:p-8 text-white flex flex-col justify-between gap-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-emerald-100/85 block">
                Picked up this trip
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-display font-extrabold text-5xl tabular-nums leading-none">
                  {checkedCount}
                </span>
                <span className="text-lg font-medium text-emerald-100/75 tabular-nums">
                  / {items.length} items
                </span>
              </div>
            </div>
            <span className="font-display font-extrabold text-2xl text-emerald-200 tabular-nums">
              {pct}%
            </span>
          </div>

          <div className="flex flex-col gap-3">
            <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-300 transition-all duration-300 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>

            {checkedCount > 0 && (
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-emerald-100/80">
                  Checked items are ready to move into Pantry Radar.
                </span>
                <button
                  type="button"
                  onClick={onClearChecked}
                  className="text-xs font-semibold text-white/90 hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Clear checked
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Add Custom Grocery Item */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 surface-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-4"
        >
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Add Custom Item
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Drop market essentials straight into the right aisle.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Fresh Methi, Ghee"
              className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GroceryCategory)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
            >
              {GROCERY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Quantity"
              className="rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
            />
          </div>
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="brand-gradient inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm shadow-emerald-700/20 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add to List</span>
            </button>
          </div>
        </form>
      </section>

      {/* Categorized Aisles */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        {GROCERY_CATEGORIES.map((cat) => {
          const catItems = grouped[cat];
          const remaining = catItems.filter((i) => !i.checked).length;

          return (
            <div
              key={cat}
              className="surface-card rounded-3xl p-6 sm:p-7 flex flex-col gap-3"
            >
              <div className="flex items-baseline justify-between border-b border-slate-100 pb-3.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  {cat}
                </h2>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {remaining} remaining
                </span>
              </div>

              {catItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Everything stocked in this aisle.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {catItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-2.5 px-2 -mx-2 rounded-xl hover:bg-emerald-50/40 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleItem(item.id)}
                        className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        {item.checked ? (
                          <CheckCircle2
                            className="w-[18px] h-[18px] text-emerald-600 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="w-[18px] h-[18px] text-slate-300 hover:text-emerald-400 shrink-0 transition-colors"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`text-sm truncate transition-colors ${
                            item.checked
                              ? 'line-through text-slate-400'
                              : 'text-slate-800 font-semibold'
                          }`}
                        >
                          {item.name}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-medium text-slate-500 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => onDeleteItem(item.id)}
                          className="w-7 h-7 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
