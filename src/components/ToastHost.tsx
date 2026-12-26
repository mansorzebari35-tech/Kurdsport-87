import { Bell, Check, Flame, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  kind: 'goal' | 'info' | 'success';
  title: string;
  subtitle?: string;
  matchId?: number;
}

interface ToastHostProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  onOpenMatch?: (matchId: number) => void;
}

export function ToastHost({ toasts, onDismiss, onOpenMatch }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      dir="rtl"
      aria-live="polite"
      className="fixed top-[108px] left-1/2 -translate-x-1/2 z-[60] w-[calc(100%-24px)] max-w-sm space-y-2 pointer-events-none"
    >
      {toasts.map((t) => {
        const isGoal = t.kind === 'goal';
        const isSuccess = t.kind === 'success';
        const Wrapper = t.matchId && onOpenMatch ? 'button' : 'div';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto w-full rounded-2xl border shadow-2xl px-3.5 py-2.5 flex items-center gap-3 backdrop-blur-md transition-all ${
              isGoal
                ? 'bg-emerald-950/95 border-emerald-400/50 text-white'
                : isSuccess
                  ? 'bg-slate-900/95 border-emerald-500/40 text-white'
                  : 'bg-slate-900/95 border-slate-700 text-white'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                isGoal
                  ? 'bg-amber-400 text-slate-950'
                  : isSuccess
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-slate-800 text-emerald-400'
              }`}
            >
              {isGoal ? <Flame className="w-4 h-4" /> : isSuccess ? <Check className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
            </div>

            <Wrapper
              {...(t.matchId && onOpenMatch
                ? {
                    type: 'button' as const,
                    onClick: () => {
                      onOpenMatch(t.matchId!);
                      onDismiss(t.id);
                    },
                  }
                : {})}
              className="flex-1 min-w-0 text-right focus-visible:outline-none"
            >
              <div className={`text-xs font-extrabold truncate ${isGoal ? 'text-amber-300' : 'text-white'}`}>
                {t.title}
              </div>
              {t.subtitle && (
                <div className="text-[11px] text-slate-200/90 truncate mt-0.5 tabular-nums">
                  {t.subtitle}
                </div>
              )}
            </Wrapper>

            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="داخستن"
              className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-300 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
