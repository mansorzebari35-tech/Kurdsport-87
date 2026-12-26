import {
  Activity,
  BarChart3,
  Columns2,
  ExternalLink,
  Maximize2,
  Minimize2,
  PlayCircle,
  RefreshCw,
  Sparkles,
  Swords,
  Tv,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from '../contexts/LocaleContext';
import type { MatchFullDetail, MatchItem } from '../types';
import { safeExternalUrl } from '../utils/kurdish';
import { playGoalSound } from '../utils/sound';
import { H2HPanel } from './H2HPanel';
import { LiveStreamPlayer } from './LiveStreamPlayer';
import { PitchTracker } from './PitchTracker';
import { TacticalLineupPitch } from './TacticalLineupPitch';
import { TeamBadge } from './TeamBadge';

interface LiveTrackerTabProps {
  matches: MatchItem[];
  selectedMatchId: number | null;
  onSelectMatchId: (id: number) => void;
  onRefresh: () => void;
  onPredictMatch: (match: MatchItem) => void;
  onOpenPlayerProfile?: (playerId: number) => void;
}

export function LiveTrackerTab({
  matches,
  selectedMatchId,
  onSelectMatchId,
  onRefresh,
  onPredictMatch,
  onOpenPlayerProfile,
}: LiveTrackerTabProps) {
  const { t } = useLocale();
  const liveMatches = matches.filter((m) => m.status === 'live');
  const displayPool = liveMatches.length > 0 ? liveMatches : matches.slice(0, 6);

  const [goalSoundOn, setGoalSoundOn] = useState(false);
  const [dualScreen, setDualScreen] = useState(false);
  const [fullView, setFullView] = useState(false);
  const [detailTab, setDetailTab] = useState<'events' | 'stats' | 'lineups' | 'h2h'>('events');
  const [liveDetail, setLiveDetail] = useState<MatchFullDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const primaryMatch =
    displayPool.find((m) => m.id === selectedMatchId) ?? displayPool[0] ?? null;
  const secondaryMatch =
    displayPool.find((m) => m.id !== primaryMatch?.id) ?? displayPool[0] ?? null;

  const prevScoresRef = useRef<Map<number, string>>(new Map());

  // Web Audio goal alert whenever any live score changes
  useEffect(() => {
    for (const m of liveMatches) {
      const scoreKey = `${m.homeScore ?? 0}-${m.awayScore ?? 0}`;
      const prev = prevScoresRef.current.get(m.id);
      if (prev && prev !== scoreKey && goalSoundOn) {
        playGoalSound();
      }
      prevScoresRef.current.set(m.id, scoreKey);
    }
  }, [liveMatches, goalSoundOn]);

  // Real-time 365Scores live detail sync (events, H2H stats, lineups!) every 8 seconds
  const fetchLiveDetail = useCallback(async (gameId: number, silent = false) => {
    if (!silent) setLoadingDetail(true);
    try {
      const resp = await fetch(`/api/match/${gameId}${silent ? '' : '?refresh=1'}`);
      if (!resp.ok) return;
      const json = (await resp.json()) as { detail?: MatchFullDetail };
      if (json.detail) setLiveDetail(json.detail);
    } catch {
      // keep previous liveDetail visible on transient error
    } finally {
      if (!silent) setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (!primaryMatch) {
      setLiveDetail(null);
      setShowVideo(false);
      return;
    }
    setShowVideo(Boolean(primaryMatch.streamUrl));
    void fetchLiveDetail(primaryMatch.id, false);
    if (primaryMatch.status !== 'live') return;
    const t = window.setInterval(() => void fetchLiveDetail(primaryMatch.id, true), 8000);
    return () => window.clearInterval(t);
  }, [primaryMatch?.id, primaryMatch?.status, primaryMatch?.streamUrl, fetchLiveDetail]);

  function toggleGoalSound() {
    setGoalSoundOn((prev) => {
      const next = !prev;
      if (next) playGoalSound();
      return next;
    });
  }

  function toggleFullscreen() {
    const el = cardRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      el.requestFullscreen?.().catch(() => undefined);
    }
  }

  const primaryExternalUrl = safeExternalUrl(primaryMatch?.externalUrl);

  return (
    <div className="space-y-5">
      {/* Clean Page Header & Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t('پەخشی ڕاستەوخۆ و ئاماری یاری', 'پەخشێ ڕاستەوخۆ و ئامارێن یاریێ')}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {t(
              `نوێبوونەوەی خۆکار هەر ٨ چرکە جارێک · ${liveMatches.length} یاری لە ئێستادا زیندوون`,
              `نووکرنا خۆکار هەر ٨ چرکە · ${liveMatches.length} یاری نوکە زیندینە`,
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleGoalSound}
            className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
              goalSoundOn
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white dark:bg-[#101713] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#1f2d25]'
            }`}
          >
            {goalSoundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{t('دەنگی گۆڵ', 'دەنگێ گۆلێ')}</span>
          </button>

          <button
            type="button"
            onClick={() => setDualScreen((d) => !d)}
            className={`h-10 px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
              dualScreen
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white dark:bg-[#101713] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#1f2d25]'
            }`}
          >
            <Columns2 className="w-4 h-4" />
            <span>{t('دوو شاشە', 'دوو شاشە')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onRefresh();
              if (primaryMatch) void fetchLiveDetail(primaryMatch.id, false);
            }}
            className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingDetail ? 'animate-spin' : ''}`} />
            <span>{t('نوێکردنەوە', 'نووکرن')}</span>
          </button>
        </div>
      </div>

      {/* Horizontal Match Selector Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {displayPool.map((m) => {
          const active = primaryMatch?.id === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMatchId(m.id)}
              className={`shrink-0 h-11 px-4 rounded-xl border text-xs font-bold flex items-center gap-2.5 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600'
                  : 'bg-white dark:bg-[#101713] border-slate-200 dark:border-[#1f2d25] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-[#2f4438]'
              }`}
            >
              <span className={`tabular-nums ${active ? 'text-amber-300 dark:text-white' : m.status === 'live' ? 'text-rose-500' : 'text-slate-400'}`}>
                {m.status === 'upcoming' ? m.baghdadTime : m.statusLabel}
              </span>
              <span>
                {m.homeTeam.name} {m.homeScore ?? 0}-{m.awayScore ?? 0} {m.awayTeam.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Live Tracker View */}
      {primaryMatch ? (
        <div
          ref={cardRef}
          className={
            fullView
              ? 'fixed inset-0 z-50 bg-[#f5f6f4] dark:bg-[#080c0a] p-4 overflow-y-auto'
              : 'space-y-5'
          }
        >
          <div className={`grid gap-5 ${dualScreen ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
            {[primaryMatch, ...(dualScreen && secondaryMatch ? [secondaryMatch] : [])].map(
              (match, idx) => {
                const showDetail = idx === 0 && liveDetail && liveDetail.gameId === match.id;
                const homeScore = showDetail && liveDetail.homeScore !== null ? liveDetail.homeScore : (match.homeScore ?? 0);
                const awayScore = showDetail && liveDetail.awayScore !== null ? liveDetail.awayScore : (match.awayScore ?? 0);

                return (
                  <div
                    key={`${match.id}-${idx}`}
                    className="rounded-2xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] p-4 sm:p-5 space-y-5"
                  >
                    {/* Card Top Metadata Bar (Clean unboxed metadata) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#1a261f] text-xs">
                      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                        <span className={`font-extrabold tabular-nums ${match.status === 'live' ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          {showDetail && liveDetail.gameTimeDisplay
                            ? liveDetail.gameTimeDisplay
                            : match.status === 'live'
                              ? `${t('زیندوو', 'زیندوو')} · ${match.statusLabel}`
                              : match.statusLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">{match.leagueName}</span>
                        {match.tvChannel && (
                          <>
                            <span aria-hidden="true" className="hidden sm:inline">·</span>
                            <span className="hidden sm:inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold">
                              <Tv className="w-3.5 h-3.5" />
                              {match.tvChannel}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPredictMatch(match)}
                          className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{t('پێشبینی AI', 'پێشبینیا AI')}</span>
                        </button>
                        {primaryExternalUrl && idx === 0 && (
                          <a
                            href={primaryExternalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#1f2d25] text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 hover:border-emerald-500 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {idx === 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setFullView((f) => !f);
                              toggleFullscreen();
                            }}
                            aria-label="پڕکردنی شاشە"
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-[#1f2d25] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-emerald-500 transition-colors"
                          >
                            {fullView ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Scoreboard Header */}
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
                      <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 min-w-0 text-center sm:text-right">
                        <TeamBadge team={match.homeTeam} size="lg" />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-base font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-tight">
                            {match.homeTeam.name}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300">{t('خاوەن یاریگا', 'خودانێ یاریگەهێ')}</div>
                        </div>
                      </div>

                      <div className="text-center px-2 sm:px-5 shrink-0">
                        <div className="text-2xl sm:text-4xl font-extrabold tabular-nums text-slate-900 dark:text-white tracking-wider" dir="ltr">
                          {match.status === 'upcoming' ? match.baghdadTime : `${homeScore} - ${awayScore}`}
                        </div>
                      </div>

                      <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2 sm:gap-3 min-w-0 text-center sm:text-left">
                        <div className="min-w-0">
                          <div className="text-xs sm:text-base font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-tight">
                            {match.awayTeam.name}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300">{t('میوان', 'مێڤان')}</div>
                        </div>
                        <TeamBadge team={match.awayTeam} size="lg" />
                      </div>
                    </div>

                    {/* Animated 2D Pitch Tracker OR Admin Live Video Broadcast */}
                    {idx === 0 && match.streamUrl && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowVideo(true)}
                          className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                            showVideo
                              ? 'bg-rose-500 text-white'
                              : 'bg-slate-100 dark:bg-[#19241e] text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <PlayCircle className="w-4 h-4" />
                          <span>{t('پەخشی ڤیدیۆی یاری', 'پەخشێ ڤیدیۆیا یاریێ')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowVideo(false)}
                          className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-colors ${
                            !showVideo
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 dark:bg-[#19241e] text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {t('یاریگا و تۆپ', 'یاریگەه و تەپ')}
                        </button>
                      </div>
                    )}

                    {idx === 0 && showVideo && match.streamUrl ? (
                      <LiveStreamPlayer
                        streamUrl={match.streamUrl}
                        tvChannel={match.tvChannel}
                        title={`${match.homeTeam.name} × ${match.awayTeam.name}`}
                        externalFallbackUrl={match.externalUrl}
                      />
                    ) : (
                      <PitchTracker match={match} compact={dualScreen} />
                    )}

                    {/* Real-Time 365Scores Events, Stats & Lineups directly inside Live Tracker! */}
                    {idx === 0 && (
                      <div className="space-y-4 pt-2">
                        <div className="flex items-center gap-1 border-b border-slate-200 dark:border-[#1c2821] overflow-x-auto no-scrollbar">
                          {[
                            { id: 'events' as const, label: `${t('ڕووداوەکان', 'ڕووداو')} (${liveDetail?.events.length ?? 0})`, icon: Activity },
                            { id: 'stats' as const, label: t('ئامارەکان', 'ئامار'), icon: BarChart3 },
                            { id: 'lineups' as const, label: t('پێکهاتە', 'پێکهاتە'), icon: Users },
                            { id: 'h2h' as const, label: t('ڕووبەڕوو', 'ڕووبەڕوو'), icon: Swords },
                          ].map(({ id, label, icon: Icon }) => {
                            const active = detailTab === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => setDetailTab(id)}
                                className={`relative px-3.5 py-2.5 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                                  active
                                    ? 'text-slate-900 dark:text-white'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{label}</span>
                                {active && (
                                  <span className="absolute bottom-0 inset-x-2 h-[2.5px] bg-emerald-500 rounded-t-full" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {detailTab === 'h2h' ? (
                          <H2HPanel
                            gameId={match.id}
                            homeTeam={match.homeTeam}
                            awayTeam={match.awayTeam}
                          />
                        ) : loadingDetail && !liveDetail ? (
                          <div className="py-8 text-center text-xs text-slate-600 dark:text-slate-300">
                            {t('بارکردنی داتای ڕاستەوخۆ...', 'بارکرنا داتایێن ڕاستەوخۆ...')}
                          </div>
                        ) : detailTab === 'events' ? (
                          liveDetail && liveDetail.events.length > 0 ? (
                            <div className="divide-y divide-slate-100 dark:divide-[#19241e]">
                              {liveDetail.events.map((ev) => (
                                <div
                                  key={ev.id}
                                  className={`flex items-center justify-between gap-3 py-2.5 text-xs ${
                                    ev.team === 'away' ? 'flex-row-reverse' : ''
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className={`text-[11px] font-extrabold shrink-0 ${
                                        ev.type === 'goal'
                                          ? 'text-emerald-600 dark:text-emerald-400'
                                          : ev.type === 'yellow'
                                            ? 'text-amber-500'
                                            : ev.type === 'red'
                                              ? 'text-rose-500'
                                              : 'text-slate-500 dark:text-slate-400'
                                      }`}
                                    >
                                      {ev.typeName}
                                    </span>
                                    <span className="font-bold text-slate-900 dark:text-white truncate">
                                      {ev.playerName}
                                      {ev.extraPlayerName ? ` · ${ev.extraPlayerName}` : ''}
                                    </span>
                                  </div>
                                  <span className="font-extrabold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                                    {ev.minute}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="py-6 text-center text-xs text-slate-600 dark:text-slate-300">
                              {t('هێشتا هیچ ڕووداوێک بۆ ئەم یارییە تۆمار نەکراوە.', 'هێشتا چ ڕووداوەک بو ڤێ یاریێ نەهاتیە تۆمارکرن.')}
                            </div>
                          )
                        ) : detailTab === 'stats' ? (
                          liveDetail && liveDetail.stats.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5">
                              {liveDetail.stats.map((st) => (
                                <div key={st.id} className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs tabular-nums">
                                    <span className="font-extrabold text-slate-900 dark:text-white">{st.homeValue}</span>
                                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{st.name}</span>
                                    <span className="font-extrabold text-slate-900 dark:text-white">{st.awayValue}</span>
                                  </div>
                                  <div className="h-1.5 rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#1a261f]">
                                    <div className="bg-emerald-500" style={{ width: `${st.homePct}%` }} />
                                    <div className="bg-amber-500" style={{ width: `${100 - st.homePct}%` }} />
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="py-6 text-center text-xs text-slate-600 dark:text-slate-300">
                              {t('ئاماری ڕاستەوخۆ بۆ ئەم یارییە بەردەست نییە.', 'ئامارا ڕاستەوخۆ بو ڤێ یاریێ بەردەست نینە.')}
                            </div>
                          )
                        ) : liveDetail ? (
                          <TacticalLineupPitch
                            homeTeam={match.homeTeam}
                            awayTeam={match.awayTeam}
                            homeLineup={liveDetail.homeLineup}
                            awayLineup={liveDetail.awayLineup}
                            homeFormation={liveDetail.homeFormation}
                            awayFormation={liveDetail.awayFormation}
                            homeCoach={liveDetail.homeCoach}
                            awayCoach={liveDetail.awayCoach}
                            compact={dualScreen}
                            onOpenPlayerProfile={onOpenPlayerProfile}
                          />
                        ) : (
                          <div className="py-6 text-center text-xs text-slate-600 dark:text-slate-300">
                            {t('پێکهاتەی فەرمی هێشتا بڵاونەکراوەتەوە.', 'پێکهاتەیا فەرمی هێشتا نەهاتیە بەلاڤکرن.')}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              },
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] p-10 text-center text-sm text-slate-600 dark:text-slate-300">
          {t('لە ئێستادا هیچ یارییەک بۆ نمایشکردن بەردەست نییە.', 'نوکە چ یاریەک بو نیشاندانێ بەردەست نینە.')}
        </div>
      )}
    </div>
  );
}
