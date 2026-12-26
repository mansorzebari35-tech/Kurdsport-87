import {
  Bell,
  BellOff,
  Calendar,
  ChevronLeft,
  Clapperboard,
  MapPin,
  PlayCircle,
  Radio,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Star,
  Tv,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocale } from '../contexts/LocaleContext';
import type { LeagueInfo, MatchItem } from '../types';
import { type AlertMode, formatBaghdadTodayLabel, shareContent } from '../utils/kurdish';
import type { MatchDetailTab } from './MatchDetailModal';
import { TeamBadge } from './TeamBadge';

interface MatchesTabProps {
  matches: MatchItem[];
  leagues: LeagueInfo[];
  favorites: number[];
  favoriteClubs?: number[];
  alertMode?: AlertMode;
  onCycleAlertMode?: () => void;
  onToggleFavorite: (matchId: number) => void;
  selectedDate: string;
  todayDate: string;
  yesterdayDate: string;
  tomorrowDate: string;
  onSelectDate: (date: string) => void;
  onRefresh: () => void;
  loading: boolean;
  onGoHighlights: () => void;
  onOpenLiveMatch: (matchId: number) => void;
  onPredictMatch: (match: MatchItem) => void;
  onOpenMatchDetail: (match: MatchItem, initialTab?: MatchDetailTab) => void;
}

type StatusFilter = 'all' | 'live' | 'upcoming' | 'finished' | 'favorites';

export function MatchesTab({
  matches,
  leagues,
  favorites,
  favoriteClubs = [],
  alertMode = 'favorites',
  onCycleAlertMode,
  onToggleFavorite,
  selectedDate,
  todayDate,
  yesterdayDate,
  tomorrowDate,
  onSelectDate,
  onRefresh,
  loading,
  onGoHighlights,
  onOpenLiveMatch,
  onPredictMatch,
  onOpenMatchDetail,
}: MatchesTabProps) {
  const { locale, t } = useLocale();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [leagueFilter, setLeagueFilter] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');

  const isMatchFavorite = (m: MatchItem) =>
    favorites.includes(m.id) ||
    favoriteClubs.includes(m.homeTeam.id) ||
    favoriteClubs.includes(m.awayTeam.id);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (statusFilter === 'favorites' && !isMatchFavorite(m)) return false;
      if (statusFilter === 'live' && m.status !== 'live') return false;
      if (statusFilter === 'upcoming' && m.status !== 'upcoming') return false;
      if (statusFilter === 'finished' && m.status !== 'finished') return false;
      if (leagueFilter !== 0 && m.leagueId !== leagueFilter) return false;
      if (q) {
        const hay = `${m.homeTeam.name} ${m.awayTeam.name} ${m.leagueName} ${m.tvChannel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, favorites, favoriteClubs, statusFilter, leagueFilter, searchQuery]);

  const featuredMatch = useMemo(() => {
    if (searchQuery.trim() || statusFilter === 'finished' || statusFilter === 'favorites') return null;
    return (
      filteredMatches.find((m) => m.status === 'live') ||
      filteredMatches.find((m) => m.status === 'upcoming') ||
      null
    );
  }, [filteredMatches, searchQuery, statusFilter]);

  const groupedByLeague = useMemo(() => {
    const map = new Map<
      number,
      { leagueName: string; leagueCountry: string; leagueLogo?: string; items: MatchItem[] }
    >();
    for (const m of filteredMatches) {
      if (!map.has(m.leagueId)) {
        map.set(m.leagueId, {
          leagueName: m.leagueName,
          leagueCountry: m.leagueCountry,
          leagueLogo: m.leagueLogo,
          items: [],
        });
      }
      map.get(m.leagueId)!.items.push(m);
    }
    return Array.from(map.entries());
  }, [filteredMatches]);

  const dateTabs = [
    { id: 'yesterday', key: yesterdayDate, label: t('دوێنێ', 'دهێ') },
    { id: 'today', key: todayDate, label: t('ئەمڕۆ', 'ئەڤرۆ') },
    { id: 'tomorrow', key: tomorrowDate, label: t('سبەی', 'سباهی') },
    { id: 'all', key: 'all', label: t('هەفتە', 'حەفتی') },
  ];

  const liveCount = matches.filter((m) => m.status === 'live').length;
  const favCount = matches.filter((m) => isMatchFavorite(m)).length;
  const statusTabs: Array<{ id: StatusFilter; label: string }> = [
    { id: 'all', label: t('هەمووان', 'هەمی') },
    { id: 'live', label: liveCount > 0 ? `${t('زیندوو', 'زیندوو')} (${liveCount})` : t('زیندوو', 'زیندوو') },
    { id: 'upcoming', label: t('داهاتوو', 'پێشدا') },
    { id: 'finished', label: t('کۆتایی', 'ب دووماهی') },
    { id: 'favorites', label: `${t('دڵخواز', 'دلخواز')} (${favCount})` },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title & Utility Actions Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t('یارییەکان و ئەنجامی ڕاستەوخۆ', 'یاری و ئەنجامێن ڕاستەوخۆ')}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>{formatBaghdadTodayLabel(locale)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{matches.length} {t('یاری', 'یاری')}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onCycleAlertMode && (
            <button
              type="button"
              onClick={onCycleAlertMode}
              title={t('ئاگاداری یانە دڵخوازەکان', 'ئاگەهداریا یانێن دلخواز')}
              className={`h-10 px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                alertMode === 'favorites'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                  : 'bg-white dark:bg-[#101713] border-slate-200 dark:border-[#1f2d25] text-slate-600 dark:text-slate-300'
              }`}
            >
              {alertMode === 'off' ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {alertMode === 'favorites'
                  ? t('ئاگاداری یانە دڵخوازەکان', 'ئاگەهداریا یانێن دلخواز')
                  : t('بێ ئاگاداری', 'بێ ئاگەهداری')}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoHighlights}
            className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-[#2f4438] flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Clapperboard className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">{t('کورتکراوەکان', 'کورتکراوە')}</span>
          </button>
          <button
            type="button"
            onClick={onRefresh}
            aria-label={t('نوێکردنەوە', 'نووکرن')}
            title={t('نوێکردنەوە', 'نووکرن')}
            className="h-10 w-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main 2-Column Broadcast Layout (Desktop: Main Schedule + Right Featured & Leagues Rail) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
        {/* Left/Right Main Schedule Column */}
        <div className="space-y-4 min-w-0 order-2 lg:order-1">
          {/* Clean Date Underline Tabs */}
          <div className="flex items-center border-b border-slate-200 dark:border-[#1c2821] overflow-x-auto no-scrollbar">
            {dateTabs.map((d) => {
              const active = selectedDate === d.key;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDate(d.key)}
                  className={`relative px-5 py-3 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d.label}
                  {active && (
                    <span className="absolute bottom-0 inset-x-3 h-[2.5px] bg-emerald-500 rounded-t-full" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Segmented Status Filter + Inline Search */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#101713] overflow-x-auto no-scrollbar">
              {statusTabs.map((p) => {
                const active = statusFilter === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setStatusFilter(p.id)}
                    className={`shrink-0 h-9 px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-[#1d2b24] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="relative sm:mr-auto sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('گەڕان لە یارییەکان...', 'گەڕیان د یارییان دا...')}
                className="w-full h-10 pr-9 pl-3 rounded-xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Mobile Horizontal League Selector (Hidden on desktop since sidebar rail handles it) */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setLeagueFilter(0)}
              className={`shrink-0 h-10 px-3.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                leagueFilter === 0
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-[#101713] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-[#1f2d25]'
              }`}
            >
              {t('هەمووان', 'هەمی')}
            </button>
            {leagues.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLeagueFilter(l.id)}
                className={`shrink-0 h-10 px-3 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                  leagueFilter === l.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-[#101713] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#1f2d25]'
                }`}
              >
                {l.logo && (
                  <span className="w-6 h-6 rounded-full bg-[#0c1d15] ring-1 ring-emerald-500/30 dark:bg-white/10 dark:ring-white/15 flex items-center justify-center p-1 shrink-0">
                    <img src={l.logo} alt="" className="w-full h-full object-contain" loading="lazy" />
                  </span>
                )}
                <span>{l.shortName}</span>
              </button>
            ))}
          </div>

          {/* Fixture Board (Redesigned Elevated Match Cards + Fast Animations) */}
          <div className="space-y-6">
            {loading && matches.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className="h-32 rounded-2xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] ks-shimmer"
                  />
                ))}
              </div>
            ) : groupedByLeague.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] p-10 text-center space-y-3 ks-card-enter">
                <Calendar className="w-9 h-9 text-slate-400 mx-auto" />
                <div className="text-base font-extrabold text-slate-900 dark:text-white">
                  {t('هیچ یارییەک بۆ ئەم هەڵبژاردنە نییە', 'چ یاریەک بو ڤێ هەلبژارتنێ نینە')}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t(
                    'دوگمەی «هەفتە» هەڵبژێرە بۆ بینینی یارییە نزیکەکانی هەر ٩ خولەکە.',
                    'دوگما «حەفتی» هەلبژێرە بو دیتنا یاریێن هەمی ٩ خولان.',
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setLeagueFilter(0);
                    setStatusFilter('all');
                    setSearchQuery('');
                    onSelectDate('all');
                  }}
                  className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  {t('پیشاندانی یارییەکانی هەفتە', 'نیشاندانا یاریێن حەفتیێ')}
                </button>
              </div>
            ) : (
              groupedByLeague.map(([leagueId, group], groupIndex) => {
                const leagueLiveCount = group.items.filter((x) => x.status === 'live').length;
                return (
                  <section
                    key={leagueId}
                    className="space-y-2.5 ks-card-enter"
                    style={{ animationDelay: `${Math.min(groupIndex, 6) * 40}ms` }}
                  >
                    {/* Clean Editorial League Heading */}
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {group.leagueLogo && (
                          <div className="w-8 h-8 rounded-full bg-[#0c1d15] ring-1 ring-emerald-500/30 dark:bg-white/10 dark:ring-white/15 flex items-center justify-center p-1.5 shrink-0 shadow-xs">
                            <img
                              src={group.leagueLogo}
                              alt={group.leagueName}
                              className="w-full h-full object-contain"
                              loading="lazy"
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white truncate leading-tight">
                            {group.leagueName}
                          </h2>
                          <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5 tabular-nums">
                            <span>{group.leagueCountry}</span>
                            <span aria-hidden="true">·</span>
                            <span>{group.items.length} {t('یاری', 'یاری')}</span>
                            {leagueLiveCount > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-rose-500 font-bold">{leagueLiveCount} {t('زیندوو', 'زیندوو')}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Responsive Match Card Grid */}
                    <div
                      className={`grid gap-2.5 ${
                        group.items.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      {group.items.map((m, idx) => {
                        const isFav = isMatchFavorite(m);
                        const isLive = m.status === 'live';
                        const isFinished = m.status === 'finished';
                        const homeWon =
                          isFinished &&
                          m.homeScore !== null &&
                          m.awayScore !== null &&
                          m.homeScore > m.awayScore;
                        const awayWon =
                          isFinished &&
                          m.homeScore !== null &&
                          m.awayScore !== null &&
                          m.awayScore > m.homeScore;

                        return (
                          <article
                            key={m.id}
                            className={`ks-card-enter ks-match-card group rounded-2xl bg-white dark:bg-[#101713] border p-3.5 sm:p-4 flex flex-col justify-between gap-3 shadow-xs dark:shadow-none ${
                              isLive
                                ? 'border-rose-500/40 hover:border-rose-500/70 hover:shadow-md hover:shadow-rose-500/5'
                                : 'border-slate-200/90 dark:border-[#1f2d25] hover:border-emerald-500/50 hover:shadow-md hover:shadow-emerald-500/5'
                            }`}
                            style={{ animationDelay: `${Math.min(idx, 8) * 32}ms` }}
                          >
                            {/* Top Unboxed Status & Quick Actions Row */}
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {isLive ? (
                                  <span className="inline-flex items-center gap-1.5 font-extrabold text-rose-500 tabular-nums shrink-0">
                                    <span className="relative flex h-2 w-2">
                                      <span className="ks-live-ring absolute inline-flex h-full w-full rounded-full bg-rose-400" />
                                      <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                                    </span>
                                    <span>{t('زیندوو', 'زیندوو')} · {m.statusLabel}</span>
                                  </span>
                                ) : isFinished ? (
                                  <span className="font-bold text-slate-600 dark:text-slate-300 shrink-0">
                                    {t('کۆتایی هاتوو', 'ب دووماهی هات')}
                                  </span>
                                ) : (
                                  <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                                    {m.dateKey.slice(5)} · {m.baghdadTime}
                                  </span>
                                )}
                                {m.tvChannel && (
                                  <span className="hidden sm:inline text-sky-700 dark:text-sky-400 font-semibold truncate">
                                    · {m.tvChannel}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                {(favoriteClubs.includes(m.homeTeam.id) || favoriteClubs.includes(m.awayTeam.id)) && (
                                  <span
                                    title={t('ئاگاداری یانە دڵخوازەکانت چالاکە', 'ئاگەهداریا یانا تە یا دلخواز چالاکە')}
                                    className="w-7 h-7 rounded-lg bg-amber-500/12 text-amber-500 inline-flex items-center justify-center shrink-0"
                                  >
                                    <Bell className="w-3.5 h-3.5" />
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    void shareContent({
                                      title: `${m.homeTeam.name} × ${m.awayTeam.name} | کورد سپۆرت`,
                                      text: `${m.leagueName}\n${m.homeTeam.name} ${m.homeScore !== null && m.awayScore !== null ? `${m.homeScore} - ${m.awayScore}` : m.baghdadTime} ${m.awayTeam.name}`,
                                    })
                                  }
                                  aria-label={t('هاوبەشکردن', 'بەلاڤکرن')}
                                  title={t('هاوبەشکردن', 'بەلاڤکرن')}
                                  className="w-8 h-8 rounded-lg text-slate-400 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onPredictMatch(m)}
                                  aria-label={t('پێشبینی AI', 'پێشبینیا AI')}
                                  title={t('پێشبینی AI', 'پێشبینیا AI')}
                                  className="w-8 h-8 rounded-lg text-slate-400 hover:bg-amber-500/15 hover:text-amber-600 dark:hover:text-amber-400 flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <Sparkles className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onToggleFavorite(m.id)}
                                  aria-label={t('دڵخواز', 'دلخواز')}
                                  title={t('دڵخواز', 'دلخواز')}
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                                    isFav
                                      ? 'text-amber-500 bg-amber-500/10'
                                      : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-[#1a261f]'
                                  }`}
                                >
                                  <Star className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                                </button>
                              </div>
                            </div>

                            {/* Main Scoreboard Core */}
                            <button
                              type="button"
                              onClick={() => onOpenMatchDetail(m, isFinished ? 'recap' : undefined)}
                              className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-right focus-visible:outline-none"
                            >
                              {/* Home Team */}
                              <div className="flex items-center justify-end gap-2.5 min-w-0">
                                <span
                                  className={`text-xs sm:text-sm leading-snug line-clamp-2 text-left transition-colors ${
                                    isFinished && awayWon
                                      ? 'font-semibold text-slate-500 dark:text-slate-400'
                                      : homeWon
                                        ? 'font-extrabold text-slate-950 dark:text-white'
                                        : 'font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                                  }`}
                                >
                                  {m.homeTeam.name}
                                </span>
                                <TeamBadge team={m.homeTeam} size="md" />
                              </div>

                              {/* Center Score / Kickoff Box */}
                              <div
                                className={`min-w-[74px] px-2.5 py-1.5 rounded-xl text-center transition-colors ${
                                  isLive
                                    ? 'bg-rose-500/10 border border-rose-500/25'
                                    : isFinished
                                      ? 'bg-slate-100 dark:bg-[#0b120e] border border-slate-200/80 dark:border-[#1a261f]'
                                      : 'bg-emerald-500/10 border border-emerald-500/20'
                                }`}
                              >
                                {m.status === 'upcoming' ? (
                                  <div className="text-sm sm:text-base font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums leading-none">
                                    {m.baghdadTime}
                                  </div>
                                ) : (
                                  <div className="space-y-0.5">
                                    <div
                                      className={`text-base sm:text-lg font-extrabold tabular-nums leading-none ${
                                        isLive ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
                                      }`}
                                      dir="ltr"
                                    >
                                      {m.homeScore ?? 0} - {m.awayScore ?? 0}
                                    </div>
                                    {m.halftimeHome != null && m.halftimeAway != null && (
                                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums" dir="ltr">
                                        HT {m.halftimeHome}-{m.halftimeAway}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Away Team */}
                              <div className="flex items-center gap-2.5 min-w-0">
                                <TeamBadge team={m.awayTeam} size="md" />
                                <span
                                  className={`text-xs sm:text-sm leading-snug line-clamp-2 text-right transition-colors ${
                                    isFinished && homeWon
                                      ? 'font-semibold text-slate-500 dark:text-slate-400'
                                      : awayWon
                                        ? 'font-extrabold text-slate-950 dark:text-white'
                                        : 'font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                                  }`}
                                >
                                  {m.awayTeam.name}
                                </span>
                              </div>
                            </button>

                            {/* Clean Contextual Footer Row */}
                            <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-[#19241e] text-xs">
                              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 min-w-0 truncate">
                                {m.stadium ? (
                                  <span className="inline-flex items-center gap-1 min-w-0 truncate">
                                    <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                    <span className="truncate">{m.stadium}</span>
                                  </span>
                                ) : m.tvChannel ? (
                                  <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400 font-semibold min-w-0 truncate">
                                    <Tv className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">{m.tvChannel}</span>
                                  </span>
                                ) : (
                                  <span className="truncate">{m.round}</span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {m.streamUrl && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenMatchDetail(m, 'stream')}
                                    className="h-8 px-2.5 rounded-lg bg-rose-500 hover:bg-rose-600 text-white font-extrabold inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{t('پەخش', 'پەخش')}</span>
                                  </button>
                                )}
                                {isFinished ? (
                                  <button
                                    type="button"
                                    onClick={() => onOpenMatchDetail(m, 'recap')}
                                    className="h-8 px-2.5 rounded-lg bg-emerald-600/12 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 font-extrabold inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                                    <span>{t('کورتکراوە', 'کورتکراوە')}</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onOpenMatchDetail(m)}
                                    className="h-8 px-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-bold inline-flex items-center gap-0.5 transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    <span>{t('وردەکاری', 'وردەکاری')}</span>
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })
            )}
          </div>
        </div>

        {/* Right Sticky Broadcast Rail (Featured Match + 9 Leagues List) */}
        <aside className="space-y-5 order-1 lg:order-2 lg:sticky lg:top-[116px]">
          {/* Featured Match Card */}
          {featuredMatch && (
            <div className="hero-pitch-gradient rounded-2xl border border-emerald-500/25 shadow-lg shadow-emerald-950/15 p-5 text-white space-y-5 ks-card-enter">
              <div className="flex items-center justify-between gap-2 text-xs text-emerald-100/80">
                <div className="flex items-center gap-2 min-w-0">
                  {featuredMatch.leagueLogo && (
                    <span className="w-5 h-5 rounded-full bg-[#0c1d15] ring-1 ring-white/20 flex items-center justify-center p-0.5 shrink-0">
                      <img
                        src={featuredMatch.leagueLogo}
                        alt={featuredMatch.leagueName}
                        className="w-full h-full object-contain"
                      />
                    </span>
                  )}
                  <span className="font-bold truncate">{featuredMatch.leagueName}</span>
                </div>
                <span
                  className={`font-extrabold whitespace-nowrap tabular-nums ${
                    featuredMatch.status === 'live' ? 'text-rose-300' : 'text-amber-300'
                  }`}
                >
                  {featuredMatch.status === 'live'
                    ? `${t('زیندوو', 'زیندوو')} · ${featuredMatch.statusLabel}`
                    : t('یاری هەڵبژێردراو', 'یاریا هەلبژارتی')}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onOpenMatchDetail(featuredMatch)}
                className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center focus-visible:outline-none"
              >
                <div className="flex flex-col items-center gap-2 min-w-0">
                  <TeamBadge team={featuredMatch.homeTeam} size="md" />
                  <span className="text-xs font-extrabold text-white line-clamp-2 leading-tight">
                    {featuredMatch.homeTeam.name}
                  </span>
                </div>

                <div className="space-y-1 px-2">
                  {featuredMatch.status === 'upcoming' ? (
                    <div className="text-2xl font-extrabold text-amber-300 tabular-nums leading-none">
                      {featuredMatch.baghdadTime}
                    </div>
                  ) : (
                    <div className="text-3xl font-extrabold text-white tabular-nums leading-none" dir="ltr">
                      {featuredMatch.homeScore ?? 0}:{featuredMatch.awayScore ?? 0}
                    </div>
                  )}
                  <div className="text-[11px] text-emerald-100/70 tabular-nums">
                    {featuredMatch.status === 'upcoming' ? featuredMatch.dateKey : featuredMatch.statusLabel}
                  </div>
                </div>

                <div className="flex flex-col items-center gap-2 min-w-0">
                  <TeamBadge team={featuredMatch.awayTeam} size="md" />
                  <span className="text-xs font-extrabold text-white line-clamp-2 leading-tight">
                    {featuredMatch.awayTeam.name}
                  </span>
                </div>
              </button>

              <div className="pt-4 border-t border-white/10 space-y-3">
                {(featuredMatch.stadium || featuredMatch.tvChannel) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-emerald-100/80">
                    {featuredMatch.stadium && (
                      <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                        <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">{featuredMatch.stadium}</span>
                      </span>
                    )}
                    {featuredMatch.tvChannel && (
                      <span className="inline-flex items-center gap-1.5 text-sky-300 font-semibold shrink-0">
                        <Tv className="w-3.5 h-3.5 shrink-0" />
                        <span>{featuredMatch.tvChannel}</span>
                      </span>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {featuredMatch.streamUrl && (
                    <button
                      type="button"
                      onClick={() => onOpenMatchDetail(featuredMatch)}
                      className="h-10 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors col-span-2"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>{t('سەیرکردنی پەخشی ڕاستەوخۆ', 'تەماشەکرنا پەخشێ ڕاستەوخۆ')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onPredictMatch(featuredMatch)}
                    className="h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors col-span-2 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t('پێشبینی زیرەکی دەستکرد', 'پێشبینیا زیرەکییا دەستکرد')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void shareContent({
                        title: `${featuredMatch.homeTeam.name} × ${featuredMatch.awayTeam.name} | کورد سپۆرت`,
                        text: `${featuredMatch.leagueName}\n${featuredMatch.homeTeam.name} ${featuredMatch.homeScore !== null && featuredMatch.awayScore !== null ? `${featuredMatch.homeScore} - ${featuredMatch.awayScore}` : featuredMatch.baghdadTime} ${featuredMatch.awayTeam.name}`,
                      })
                    }
                    className="h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors col-span-2 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{t('هاوبەشکردنی یاری', 'بەلاڤکرنا یاریێ')}</span>
                  </button>
                  {featuredMatch.status === 'live' && (
                    <button
                      type="button"
                      onClick={() => onOpenLiveMatch(featuredMatch.id)}
                      className="h-10 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors col-span-2"
                    >
                      <Radio className="w-3.5 h-3.5" />
                      <span>چوون بۆ پەخشی ڕاستەوخۆ</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Desktop Vertical 9-League Filter Panel */}
          <div className="hidden lg:block rounded-2xl bg-white dark:bg-[#101713] border border-slate-200/90 dark:border-[#1f2d25] shadow-sm dark:shadow-none overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-[#1a261f]">
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                {t('خولە هەڵبژێردراوەکان', 'خولێن هەلبژارتی')}
              </h3>
            </div>
            <div className="p-2 space-y-0.5">
              <button
                type="button"
                onClick={() => setLeagueFilter(0)}
                className={`w-full h-10 px-3 rounded-xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                  leagueFilter === 0
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#151f19]'
                }`}
              >
                <span>{t('هەموو خولەکان', 'هەمی خول')}</span>
                <span className="tabular-nums text-xs opacity-80">{matches.length}</span>
              </button>
              {leagues.map((l) => {
                const active = leagueFilter === l.id;
                const count = matches.filter((m) => m.leagueId === l.id).length;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLeagueFilter(l.id)}
                    className={`w-full h-10 px-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                        : 'text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#151f19]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {l.logo && (
                        <span className="w-6 h-6 rounded-full bg-[#0c1d15] ring-1 ring-emerald-500/30 dark:bg-white/10 dark:ring-white/15 flex items-center justify-center p-1 shrink-0">
                          <img src={l.logo} alt="" className="w-full h-full object-contain" loading="lazy" />
                        </span>
                      )}
                      <span className="truncate">{l.shortName}</span>
                    </span>
                    <span className="tabular-nums text-xs opacity-80">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
