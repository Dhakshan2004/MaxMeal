import React from 'react';
import {
  Leaf,
  SlidersHorizontal,
  CalendarDays,
  Camera,
  Package,
  ShoppingCart,
  ArrowUpRight,
} from 'lucide-react';
import { PageId } from '../types';

interface AppShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  expiringCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'goals', label: 'Goals', shortLabel: 'Goals', icon: SlidersHorizontal },
  { id: 'planner', label: 'Planner', shortLabel: 'Planner', icon: CalendarDays },
  { id: 'snap', label: 'Snap-to-Meal', shortLabel: 'Snap', icon: Camera },
  { id: 'pantry', label: 'Pantry', shortLabel: 'Pantry', icon: Package },
  { id: 'grocery', label: 'Grocery', shortLabel: 'Grocery', icon: ShoppingCart },
];

export function AppShell({ activePage, onNavigate, expiringCount, children }: AppShellProps) {
  return (
    <div className="app-canvas min-h-screen flex flex-col overflow-x-hidden pb-20 md:pb-12">
      {/* Sleek 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-emerald-950/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand */}
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg whitespace-nowrap"
          >
            <span className="w-8 h-8 rounded-lg brand-gradient flex items-center justify-center text-white shadow-sm shadow-emerald-700/25">
              <Leaf className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-display font-bold text-lg tracking-tight text-slate-900">
              NutriLens <span className="brand-gradient-text">AI</span>
            </span>
          </button>

          {/* Zone 2: Clean typographic links with animated bottom underline */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 h-full"
          >
            {NAV_ITEMS.map(({ id, label }) => {
              const isActive = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full inline-flex items-center gap-1.5 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-emerald-800'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <span>{label}</span>
                  {id === 'pantry' && expiringCount > 0 && (
                    <span className="text-[11px] font-bold tabular-nums text-amber-600">
                      {expiringCount}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 inset-x-0 h-[2px] rounded-full transition-all duration-200 ${
                      isActive
                        ? 'brand-gradient opacity-100 scale-x-100'
                        : 'bg-slate-300 opacity-0 scale-x-50'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={() => onNavigate('snap')}
            className="brand-gradient inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold shadow-sm shadow-emerald-700/20 hover:shadow-md hover:shadow-emerald-700/25 hover:brightness-105 active:scale-[0.98] transition-all duration-150 shrink-0 whitespace-nowrap cursor-pointer"
          >
            <span>Cook What I Have</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Content with smooth page entrance */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6 flex flex-col gap-8">
        <div key={activePage} className="animate-view-in flex flex-col gap-8">
          {children}
        </div>
      </main>

      {/* Sleek Mobile Bottom Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/92 backdrop-blur-xl border-t border-emerald-950/[0.08] px-2 py-1.5 grid grid-cols-5 gap-1"
      >
        {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                isActive ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" aria-hidden="true" />
              <span>{shortLabel}</span>
              {id === 'pantry' && expiringCount > 0 && (
                <span className="absolute top-1 right-3 text-[10px] font-bold text-amber-600 tabular-nums">
                  {expiringCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
