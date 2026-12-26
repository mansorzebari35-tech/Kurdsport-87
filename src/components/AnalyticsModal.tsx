import { Clock, Monitor, RefreshCw, Smartphone, Users, X } from 'lucide-react';
import type { AnalyticsSnapshot } from '../types';

interface AnalyticsModalProps {
  open: boolean;
  onClose: () => void;
  analytics: AnalyticsSnapshot | null;
  onRefresh: () => void;
}

export function AnalyticsModal({ open, onClose, analytics, onRefresh }: AnalyticsModalProps) {
  if (!open) return null;

  const maxDaily = Math.max(1, ...(analytics?.dailyStats.map((d) => d.visitors) ?? [1]));

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65  p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#24362d] rounded-t-3xl sm:rounded-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-[#1d2b24]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">ئاماری سەردانیکەران</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">نوێکردنەوەی خۆکار بە کاتی هەولێر و بەغدا</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              aria-label="نوێکردنەوە"
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="داخستن"
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-rose-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24] p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>ئێستا لە ناودایە (سەرهێڵ)</span>
              </div>
              <div className="text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                {analytics?.onlineNow ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24] p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">کۆی کەسە جیاوازەکان</div>
              <div className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white mt-1">
                {analytics?.uniqueVisitors ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24] p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">میوانەکانی ئەمڕۆ</div>
              <div className="text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                {analytics?.todayVisitors ?? 0}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24] p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">کۆی هاتنە ژوورەوە</div>
              <div className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white mt-1">
                {analytics?.totalVisits ?? 0}
              </div>
            </div>
          </div>

          {/* Daily Stats Bar Chart */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              ئاماری ڕۆژانە (بە کاتی هەولێر و بەغدا)
            </h3>
            <div className="rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24] p-4">
              <div className="grid grid-cols-6 gap-2 items-end h-32">
                {(analytics?.dailyStats ?? []).map((day) => {
                  const pct = day.visitors === 0 ? 4 : Math.max(12, Math.round((day.visitors / maxDaily) * 100));
                  return (
                    <div key={day.dateLabel} className="flex flex-col items-center justify-end h-full gap-1.5">
                      <span className="text-[10px] font-bold tabular-nums text-slate-600 dark:text-slate-300">
                        {day.visitors}
                      </span>
                      <div
                        className={`w-full max-w-[36px] rounded-t-md transition-all duration-300 ${
                          day.visitors === 0
                            ? 'bg-slate-200 dark:bg-slate-800'
                            : 'bg-gradient-to-t from-sky-600 to-sky-400'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                        {day.dateLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Visits */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">دوایین هاتنە ژوورەوەکان</h3>
            {(analytics?.recentVisits ?? []).length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-[#1d2b24] bg-slate-50 dark:bg-[#070b09] p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                هێشتا هیچ سەردانێکی ڕاستەقینە تۆمار نەکراوە.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-[#1d2b24] overflow-hidden bg-slate-50 dark:bg-[#070b09]">
                {(analytics?.recentVisits ?? []).map((v) => (
                  <div key={v.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-medium">
                      {v.deviceType === 'مۆبایل' ? (
                        <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Monitor className="w-3.5 h-3.5 text-indigo-400" />
                      )}
                      <span>{v.visitType}</span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{v.deviceType}</span>
                    </div>
                    <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 tabular-nums">
                      <Clock className="w-3 h-3" />
                      <span>{v.timeLabel}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
