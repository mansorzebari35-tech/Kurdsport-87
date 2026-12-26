import { Calendar, Play, RefreshCw, Search, ShieldCheck, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocale } from '../contexts/LocaleContext';
import type { HighlightItem, LeagueInfo } from '../types';
import { getYouTubeEmbedUrl } from '../utils/kurdish';
import { TeamBadge } from './TeamBadge';

interface HighlightsTabProps {
  highlights: HighlightItem[];
  leagues: LeagueInfo[];
  onRefresh: () => void;
  onSwitchToQuotes: () => void;
  onSwitchToNews: () => void;
}

export function HighlightsTab({
  highlights,
  leagues,
  onRefresh,
  onSwitchToQuotes,
  onSwitchToNews,
}: HighlightsTabProps) {
  const { t } = useLocale();
  const [leagueFilter, setLeagueFilter] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeHighlight, setActiveHighlight] = useState<HighlightItem | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return highlights.filter((h) => {
      if (leagueFilter !== 0 && h.leagueId !== leagueFilter) return false;
      if (q) {
        const hay = `${h.title} ${h.leagueName} ${h.homeTeam.name} ${h.awayTeam.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [highlights, leagueFilter, searchQuery]);

  const embedUrl = activeHighlight ? getYouTubeEmbedUrl(activeHighlight.youtubeUrl) : null;

  return (
    <div className="space-y-4">
      {/* Top Switcher */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24]">
        <button
          type="button"
          className="py-2 px-2 rounded-lg text-xs font-bold bg-emerald-500 text-white whitespace-nowrap truncate"
        >
          {t('کورتکراوەی یارییەکان', 'کورتکراوەیێن یارییان')}
        </button>
        <button
          type="button"
          onClick={onSwitchToQuotes}
          className="py-2 px-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap truncate transition-colors"
        >
          {t('لێدوانی ڕاهێنەران', 'گۆتنێن ڕاهێنەران')}
        </button>
        <button
          type="button"
          onClick={onSwitchToNews}
          className="py-2 px-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap truncate transition-colors"
        >
          {t('هەواڵەکان', 'نوچە و هەوال')}
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_210px_auto] gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('گەڕان بۆ کورتکراوەی یانە یان خول...', 'گەڕیان بو کورتکراوەیێن یانە یان خولێ...')}
            className="w-full h-10 pr-10 pl-4 rounded-xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#24362d] text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={leagueFilter}
          onChange={(e) => setLeagueFilter(Number(e.target.value))}
          className="h-10 px-3 rounded-xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#24362d] text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value={0}>{t('هەموو خولەکانی تۆپی پێ', 'هەمی خولێن تەپا پێی')}</option>
          {leagues.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onRefresh}
          className="h-10 px-4 rounded-xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#24362d] hover:border-emerald-500 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-500" />
          <span>{t('نوێکردنەوە', 'نووکرن')}</span>
        </button>
      </div>

      {/* Highlights Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24] p-10 text-center text-sm text-slate-600 dark:text-slate-300">
          {t('هیچ کورتکراوەیەک بەپێی گەڕانەکەت نەدۆزرایەوە.', 'چ کورتکراوەیەک ب گەڕیانا تە نەهاتە دیتن.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24] overflow-hidden flex flex-col"
            >
              {/* Video Thumbnail */}
              <div
                onClick={() => setActiveHighlight(item)}
                className="relative aspect-video w-full overflow-hidden cursor-pointer group bg-slate-900"
              >
                <img
                  src={item.thumbnail}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />

                <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/75  text-white text-[11px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{item.sourceLabel}</span>
                </div>

                <div className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-bold tabular-nums">
                  {item.duration}
                </div>

                {/* Center Play Button */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/95 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <Play className="w-6 h-6 fill-white mr-0.5" />
                  </div>
                </div>

                {/* Bottom Overlay Info */}
                <div className="absolute bottom-3 inset-x-3 text-white">
                  <div className="text-xs opacity-90 mb-0.5">
                    {item.leagueName} · {item.viewsLabel}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                </div>
              </div>

              {/* Match Details */}
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                {item.homeScore >= 0 && item.awayScore >= 0 && item.homeTeam.name && item.awayTeam.name && (
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <TeamBadge team={item.homeTeam} size="sm" />
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {item.homeTeam.name}
                      </span>
                    </div>
                    <div className="text-center px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24]">
                      <div className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                        {item.homeScore} - {item.awayScore}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {t('گێمی ١:', 'نیڤا ئێکێ:')} {item.halftimeHome}-{item.halftimeAway}
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 min-w-0">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {item.awayTeam.name}
                      </span>
                      <TeamBadge team={item.awayTeam} size="sm" />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-[#1d2b24]/70 pt-2.5">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-emerald-500" />
                    {item.dateLabel}
                  </span>
                  {item.stadium && (
                    <>
                      <span>·</span>
                      <span>{item.stadium}</span>
                    </>
                  )}
                  {item.referee && (
                    <>
                      <span>·</span>
                      <span>{t('داوەر:', 'ناوبژیڤان:')} {item.referee}</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveHighlight(item)}
                  className="w-full h-10 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{t('سەیرکردنی کورتکراوەی یاری', 'تەماشەکرنا کورتکراوەیێ یاریێ')}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* YouTube Embed Modal */}
      {activeHighlight && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80  p-3 sm:p-6"
          onClick={() => setActiveHighlight(null)}
        >
          <div
            className="w-full max-w-3xl bg-white dark:bg-[#0f1613] border border-slate-700 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-[#1d2b24]">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                  {activeHighlight.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeHighlight.sourceLabel} · {activeHighlight.leagueName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveHighlight(null)}
                aria-label={t('داخستن', 'گرتن')}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-[16/9] bg-black">
              {embedUrl ? (
                <iframe
                  src={embedUrl}
                  title={activeHighlight.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm text-slate-300">
                  {t('لینکی ڤیدیۆ بەردەست نییە', 'لینکێ ڤیدیۆیێ بەردەست نینە')}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
