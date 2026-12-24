import { useEffect, useState } from 'react';
import { X, Play, Pause, RotateCcw } from 'lucide-react';

export interface PrepModalData {
  title: string;
  subtitle?: string;
  steps: string[];
  timerSeconds: number;
  tip?: string;
  onLog?: () => void;
  logLabel?: string;
}

interface PrepModeModalProps {
  data: PrepModalData | null;
  onClose: () => void;
  onTimerComplete: (title: string) => void;
}

export function PrepModeModal({ data, onClose, onTimerComplete }: PrepModeModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (data) {
      setSecondsLeft(data.timerSeconds > 0 ? data.timerSeconds : 180);
      setRunning(false);
    }
  }, [data]);

  useEffect(() => {
    if (!running || !data) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onTimerComplete(data.title);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, data, onTimerComplete]);

  if (!data) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const isFinished = secondsLeft === 0;
  const total = data.timerSeconds > 0 ? data.timerSeconds : 180;
  const progressPct = Math.max(0, Math.min(100, Math.round(((total - secondsLeft) / total) * 100)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prep-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-in rounded-3xl bg-white text-slate-900 shadow-2xl p-6 sm:p-7 max-w-lg w-full flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-emerald-700 block">
              {data.subtitle || '1-Pan / Tawa Prep Mode'}
            </span>
            <h2 id="prep-modal-title" className="font-display text-2xl font-bold text-slate-900 mt-0.5 leading-tight">
              {data.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </header>

        <div className="hero-emerald p-5 rounded-2xl text-white flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-emerald-100 block">
                {isFinished ? 'Timer Complete' : 'Built-in Cook Timer'}
              </span>
              <span className="font-display text-4xl font-extrabold tabular-nums tracking-tight block mt-0.5">
                {mins}:{secs}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(total);
                }}
                aria-label="Reset timer"
                className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={isFinished}
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-emerald-950 text-xs font-bold hover:bg-emerald-50 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shadow-sm"
              >
                {running ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{secondsLeft < total && secondsLeft > 0 ? 'Resume' : 'Start Timer'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-300 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <ol className="flex flex-col gap-3.5 text-sm text-slate-700 leading-relaxed">
          {data.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        {data.tip && (
          <p className="text-xs text-slate-600 pt-4 border-t border-slate-100 leading-relaxed">
            <span className="font-semibold text-emerald-800">Chef note: </span>
            {data.tip}
          </p>
        )}

        <footer className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer"
          >
            Close
          </button>
          {data.onLog && (
            <button
              type="button"
              onClick={() => {
                data.onLog?.();
                onClose();
              }}
              className="brand-gradient px-5 py-2.5 rounded-xl text-white text-xs font-semibold shadow-sm shadow-emerald-700/20 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
            >
              {data.logLabel || "Log to Today's Plan"}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
