import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Sparkles,
  Check,
  Trash2,
  Minus,
} from 'lucide-react';
import { PantryCategory, PantryItem } from '../types';

interface PantryRadarPageProps {
  items: PantryItem[];
  onAddItem: (item: Omit<PantryItem, 'id'>) => void;
  onUpdateDays: (id: string, delta: number) => void;
  onRemoveItem: (id: string, reason: 'used' | 'deleted') => void;
  onRescueItems: (names: string[]) => void;
}

type ExpiryFilter = 'all' | 'urgent' | 'soon' | 'staples';

const CATEGORIES: PantryCategory[] = [
  'Produce',
  'Dairy & Protein',
  'Grains & Lentils',
  'Snacks & Staples',
];

export function PantryRadarPage({
  items,
  onAddItem,
  onUpdateDays,
  onRemoveItem,
  onRescueItems,
}: PantryRadarPageProps) {
  const [filter, setFilter] = useState<ExpiryFilter>('all');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PantryCategory>('Produce');
  const [quantity, setQuantity] = useState('1 pack');
  const [daysLeft, setDaysLeft] = useState(4);

  const urgentItems = useMemo(() => items.filter((i) => i.daysLeft <= 2), [items]);
  const soonItems = useMemo(() => items.filter((i) => i.daysLeft > 2 && i.daysLeft <= 5), [items]);
  const stapleItems = useMemo(() => items.filter((i) => i.daysLeft > 5), [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...items]
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .filter((item) => {
        if (filter === 'urgent' && item.daysLeft > 2) return false;
        if (filter === 'soon' && (item.daysLeft <= 2 || item.daysLeft > 5)) return false;
        if (filter === 'staples' && item.daysLeft <= 5) return false;
        if (q && !item.name.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });
  }, [items, filter, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddItem({
      name: trimmed,
      category,
      quantity: quantity.trim() || '1 unit',
      daysLeft: Math.max(0, Number(daysLeft) || 1),
    });
    setName('');
    setQuantity('1 pack');
    setDaysLeft(4);
  };

  return (
    <div className="flex flex-col gap-7">
      {/* Page Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-700">
            Freshness tracking · {items.length} items monitored
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-[38px] text-slate-900 leading-[1.08] mt-1">
            Pantry Expiry Radar
          </h1>
        </div>
        {urgentItems.length > 0 && (
          <button
            type="button"
            onClick={() => onRescueItems(urgentItems.map((i) => i.name))}
            className="brand-gradient inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm shadow-emerald-700/20 hover:shadow-md hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Rescue Expiring ({urgentItems.length})</span>
          </button>
        )}
      </div>

      {/* Top Row: Emerald KPI Snapshot + Quick Log Form */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 hero-emerald rounded-3xl p-6 sm:p-8 text-white flex flex-col justify-between gap-6">
          <div>
            <span className="text-xs font-medium text-emerald-100/85 block">
              Kitchen health overview
            </span>
            <p className="font-display font-bold text-xl sm:text-2xl text-white mt-1 leading-snug">
              {urgentItems.length > 0
                ? `${urgentItems.length} fresh ${urgentItems.length === 1 ? 'item needs' : 'items need'} cooking soon`
                : 'Everything in your pantry looks fresh'}
            </p>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/15 pt-5 border-t border-white/15">
            <div className="pr-4">
              <span className="text-xs font-medium text-amber-200 block">Use today</span>
              <span className="font-display font-extrabold text-4xl tabular-nums block mt-1">
                {urgentItems.length}
              </span>
              <span className="text-[11px] text-white/65">≤ 2 days left</span>
            </div>
            <div className="px-5">
              <span className="text-xs font-medium text-sky-200 block">Expiring soon</span>
              <span className="font-display font-extrabold text-4xl tabular-nums block mt-1">
                {soonItems.length}
              </span>
              <span className="text-[11px] text-white/65">3–5 days left</span>
            </div>
            <div className="pl-5">
              <span className="text-xs font-medium text-emerald-200 block">Staples</span>
              <span className="font-display font-extrabold text-4xl tabular-nums block mt-1">
                {stapleItems.length}
              </span>
              <span className="text-[11px] text-white/65">6+ days left</span>
            </div>
          </div>
        </div>

        {/* Add Pantry Item Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 surface-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-4"
        >
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Log Pantry Item
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Add groceries or leftovers to track freshness.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Item name (e.g., Coriander)"
              className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PantryCategory)}
              className="rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Qty (e.g., 250g)"
              className="rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
            />
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <span>Days left:</span>
              <input
                type="number"
                min={0}
                max={365}
                value={daysLeft}
                onChange={(e) => setDaysLeft(Number(e.target.value))}
                className="w-20 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white px-3 py-2 text-xs font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
              />
            </label>
            <button
              type="submit"
              className="brand-gradient inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-xs font-bold shadow-sm shadow-emerald-700/20 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Item</span>
            </button>
          </div>
        </form>
      </section>

      {/* Filter Toolbar & Clean Borderless Table */}
      <section className="surface-card rounded-3xl p-6 sm:p-7 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100">
            {(
              [
                ['all', 'All'],
                ['urgent', 'Use Today'],
                ['soon', 'Expiring Soon'],
                ['staples', 'Staples'],
              ] as Array<[ExpiryFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  filter === key
                    ? 'bg-white text-emerald-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pantry..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white pl-9 pr-3.5 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
            />
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No pantry items match this filter. Try switching tabs or log a new item above.
          </div>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">Ingredient</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Freshness</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.map((item) => {
                  const statusTone =
                    item.daysLeft <= 1
                      ? {
                          label: item.daysLeft === 0 ? 'Use today' : '1d left',
                          cls: 'text-red-700',
                        }
                      : item.daysLeft <= 2
                        ? {
                            label: `${item.daysLeft}d left`,
                            cls: 'text-amber-700',
                          }
                        : item.daysLeft <= 5
                          ? {
                              label: `${item.daysLeft}d left`,
                              cls: 'text-sky-700',
                            }
                          : {
                              label: `${item.daysLeft}d left`,
                              cls: 'text-emerald-700',
                            };

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-emerald-50/35 transition-colors"
                    >
                      <td className="py-3.5 pr-4">
                        <span className="font-semibold text-slate-900 block">
                          {item.name}
                        </span>
                        {item.notes && (
                          <span className="text-xs text-slate-500 block mt-0.5">
                            {item.notes}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-500 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                        {item.quantity}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={`Decrease shelf life for ${item.name}`}
                            onClick={() => onUpdateDays(item.id, -1)}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span
                            className={`text-xs font-bold tabular-nums min-w-[60px] text-center ${statusTone.cls}`}
                          >
                            {statusTone.label}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase shelf life for ${item.name}`}
                            onClick={() => onUpdateDays(item.id, 1)}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id, 'used')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Check className="w-3 h-3" aria-hidden="true" />
                            <span>Used</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.name}`}
                            onClick={() => onRemoveItem(item.id, 'deleted')}
                            className="w-8 h-8 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
