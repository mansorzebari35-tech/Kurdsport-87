import { Info, Maximize2, Minimize2, Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocale } from '../contexts/LocaleContext';
import type { LeagueInfo, StandingRow } from '../types';
import { getFastCache, setFastCache } from '../utils/fastCache';
import { TeamBadge } from './TeamBadge';

interface StandingsTabProps {
  leagues: LeagueInfo[];
  onSelectClub?: (clubId: number) => void;
}

export function StandingsTab({ leagues, onSelectClub }: StandingsTabProps) {
  const { t } = useLocale();
  const [selectedLeagueId, setSelectedLeagueId] = useState<number>(542);
  const [subTab, setSubTab] = useState<'table' | 'clubs'>('table');
  const [rows, setRows] = useState<StandingRow[]>([]);
  const [leagueDetail, setLeagueDetail] = useState<LeagueInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const mainLeagueOrder = [542, 203, 140, 39, 135, 78, 61, 307, 253];
  const mainLeagues = mainLeagueOrder
    .map((id) => leagues.find((l) => l.id === id))
    .filter((l): l is LeagueInfo => Boolean(l));

  useEffect(() => {
    let cancelled = false;
    setErrorMsg(null);
    const cacheKey = `standings:${selectedLeagueId}`;
    const cached = getFastCache<{ league: LeagueInfo | null; standings: StandingRow[] }>(cacheKey, 60_000);
    if (cached) {
      setLeagueDetail(cached.league);
      setRows(cached.standings);
      setLoading(false);
    } else {
      setLoading(true);
    }
    fetch(`/api/standings?leagueId=${selectedLeagueId}`)
      .then((r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then((data: { league: LeagueInfo | null; standings: StandingRow[] }) => {
        if (!cancelled) {
          setFastCache(cacheKey, { league: data.league, standings: data.standings || [] });
          setLeagueDetail(data.league);
          setRows(data.standings || []);
        }
      })
      .catch(() => {
        if (!cancelled && !cached) {
          setErrorMsg(t('نەتوانرا خشتەی ڕیزبەندی باربکرێت.', 'خشتێ ڕێزبەندیێ نەهاتە بارکرن.'));
          setRows([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedLeagueId]);

  return (
    <div className="space-y-5">
      {/* Page Title & Utility Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {leagueDetail?.name || t('خشتەی ڕیزبەندی خولەکان', 'خشتێ ڕێزبەندیا خولان')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {leagueDetail
              ? `${leagueDetail.country} · ${t('وەرزی', 'وەرزی')} ${leagueDetail.season} · ${leagueDetail.teamsCount} ${t('یانە', 'یانە')}`
              : t('هەڵبژاردنی یەکێک لە خولە سەرەکییەکان', 'هەلبژارتنا ئێک ژ خولێن سەرەکی')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowInfoModal(true)}
            className="h-10 px-3.5 rounded-xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:border-slate-300 transition-colors"
          >
            <Info className="w-4 h-4 text-emerald-500" />
            <span>{t('زانیاری', 'پێزانین')}</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            title={t('فراوانکردن', 'مەزنکرن')}
            aria-label={t('فراوانکردن', 'مەزنکرن')}
            className="w-10 h-10 rounded-xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-emerald-500 transition-colors"
          >
            {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Horizontal 7-League Selector Tabs (with real logos) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {mainLeagues.map((l) => {
          const active = selectedLeagueId === l.id;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => setSelectedLeagueId(l.id)}
              className={`shrink-0 h-10 px-4 rounded-xl text-xs font-bold border flex items-center gap-2 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600'
                  : 'bg-white dark:bg-[#101713] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#1f2d25] hover:border-slate-300'
              }`}
            >
              {l.logo && (
                <span className="w-6 h-6 rounded-full bg-[#0c1d15] ring-1 ring-emerald-500/30 dark:bg-white/15 dark:ring-white/15 flex items-center justify-center p-1 shrink-0">
                  <img src={l.logo} alt="" className="w-full h-full object-contain" loading="lazy" />
                </span>
              )}
              <span>{l.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Clean Underline View Switcher */}
      <div className="flex items-center border-b border-slate-200 dark:border-[#1c2821]">
        {[
          { id: 'table' as const, label: t('خشتەی ڕیزبەندی', 'خشتێ ڕێزبەندیێ') },
          { id: 'clubs' as const, label: t('یانەکان و فۆرم', 'یانە و فۆرم') },
        ].map((tabItem) => {
          const active = subTab === tabItem.id;
          return (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => setSubTab(tabItem.id)}
              className={`relative px-5 py-3 text-sm font-bold transition-colors whitespace-nowrap ${
                active
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tabItem.label}
              {active && (
                <span className="absolute bottom-0 inset-x-3 h-[2.5px] bg-emerald-500 rounded-t-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Standings Content */}
      <div className={expanded ? 'fixed inset-0 z-50 bg-[#f5f6f4] dark:bg-[#080c0a] p-4 overflow-y-auto' : ''}>
        {expanded && (
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              {t('ڕیزبەندی', 'ڕێزبەندیا')} {leagueDetail?.name}
            </h3>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="h-9 px-4 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
            >
              {t('داخستن', 'گرتن')}
            </button>
          </div>
        )}

        <div
          className="rounded-2xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] overflow-hidden"
        >
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-600 dark:text-slate-300">
              {t('بارکردنی خشتەی ڕیزبەندی...', 'بارکرنا خشتێ ڕێزبەندیێ...')}
            </div>
          ) : errorMsg ? (
            <div className="p-10 text-center text-sm text-rose-500 font-semibold">{errorMsg}</div>
          ) : rows.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Trophy className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-800 dark:text-white">
                {t('خشتەی ڕیزبەندی لە ئێستادا بەردەست نییە', 'خشتێ ڕێزبەندیێ نوکە بەردەست نینە')}
              </div>
            </div>
          ) : subTab === 'table' ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead>
                    <tr className="text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1c2821] bg-slate-50 dark:bg-[#0c120f]">
                      <th className="py-3.5 pr-4 pl-2 font-bold w-12">#</th>
                      <th className="py-3.5 px-2 font-bold">{t('یانە', 'یانە')}</th>
                      <th className="py-3.5 px-2 font-bold text-center">{t('ی', 'ی')}</th>
                      <th className="py-3.5 px-2 font-bold text-center">{t('ب', 'س')}</th>
                      <th className="py-3.5 px-2 font-bold text-center">{t('یەک', 'وەک')}</th>
                      <th className="py-3.5 px-2 font-bold text-center">{t('د', 'د')}</th>
                      <th className="py-3.5 px-2 font-bold text-center">+/-</th>
                      <th className="py-3.5 pl-4 pr-2 font-bold text-center text-emerald-600 dark:text-emerald-400">{t('خاڵ', 'خاڵ')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#19241e]">
                    {rows.map((r) => {
                      const rankColor =
                        r.zone === 'champions'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : r.zone === 'europa'
                            ? 'text-amber-600 dark:text-amber-400'
                            : r.zone === 'relegation'
                              ? 'text-rose-500'
                              : 'text-slate-600 dark:text-slate-400';
                      return (
                        <tr
                          key={r.team.id}
                          onClick={() => onSelectClub?.(r.team.id)}
                          className={`hover:bg-slate-50 dark:hover:bg-[#141f19] transition-colors ${onSelectClub ? 'cursor-pointer' : ''}`}
                        >
                          <td className={`py-3.5 pr-4 pl-2 tabular-nums font-extrabold ${rankColor}`}>
                            {r.rank}
                          </td>
                          <td className="py-3.5 px-2">
                            <div className="flex items-center gap-2.5 min-w-[140px]">
                              <TeamBadge team={r.team} size="sm" />
                              <span className="font-bold text-slate-900 dark:text-white truncate">
                                {r.team.name}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-2 text-center tabular-nums text-slate-600 dark:text-slate-300">{r.played}</td>
                          <td className="py-3.5 px-2 text-center tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">{r.win}</td>
                          <td className="py-3.5 px-2 text-center tabular-nums text-slate-600 dark:text-slate-300">{r.draw}</td>
                          <td className="py-3.5 px-2 text-center tabular-nums text-rose-500 dark:text-rose-400">{r.loss}</td>
                          <td className="py-3.5 px-2 text-center tabular-nums text-slate-600 dark:text-slate-300" dir="ltr">
                            {r.goalsDiff > 0 ? `+${r.goalsDiff}` : r.goalsDiff}
                          </td>
                          <td className="py-3.5 pl-4 pr-2 text-center tabular-nums font-extrabold text-slate-900 dark:text-white">
                            {r.points}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center gap-5 px-4 py-3 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-[#1a261f]">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{t('سەرکەوتنی کیشوەری', 'سەرکەوتنا کیشوەری')}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-600 dark:text-amber-400 font-semibold">{t('پاڵاوتن', 'پاڵاوتن')}</span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-500 font-semibold">{t('ناوچەی دابەزین', 'دەڤەرا داکەتنێ')}</span>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-px bg-slate-100 dark:bg-[#1a261f]">
              {rows.map((r) => (
                <button
                  key={r.team.id}
                  type="button"
                  onClick={() => onSelectClub?.(r.team.id)}
                  className="bg-white dark:bg-[#101713] hover:bg-slate-50 dark:hover:bg-[#141f19] p-5 flex flex-col items-center text-center gap-2.5 transition-colors"
                >
                  <TeamBadge team={r.team} size="lg" />
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white line-clamp-1">
                    {r.team.name}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    {t('پلەی', 'رێزا')} {r.rank} · {r.points} {t('خاڵ', 'خاڵ')}
                  </div>
                  <div className="flex items-center gap-1 mt-0.5" dir="ltr">
                    {r.form.map((f, idx) => (
                      <span
                        key={idx}
                        className={`w-5 h-5 rounded-md text-[11px] font-bold flex items-center justify-center text-white ${
                          f === 'W' ? 'bg-emerald-600' : f === 'D' ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                      >
                        {f === 'W' ? t('ب', 'س') : f === 'D' ? t('ی', 'و') : t('د', 'د')}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* League Info Modal */}
      {showInfoModal && leagueDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowInfoModal(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#1f2d25] rounded-2xl p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {leagueDetail.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-[#19241e] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {leagueDetail.description}
            </p>
            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-[#1a261f] text-xs">
              <div>
                <div className="text-slate-600 dark:text-slate-300">{t('وڵات / ناوچە', 'وڵات / دەڤەر')}</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">{leagueDetail.country}</div>
              </div>
              <div>
                <div className="text-slate-600 dark:text-slate-300">{t('پاڵەوانی پێشوو', 'پاڵەوانێ بەری نوکە')}</div>
                <div className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{leagueDetail.championLast}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
