import {
  Award,
  BarChart3,
  Clapperboard,
  Flame,
  Play,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { HighlightItem, MatchDetailLineupPlayer, MatchFullDetail, MatchItem } from '../types';
import { getYouTubeEmbedUrl } from '../utils/kurdish';
import { LiveStreamPlayer } from './LiveStreamPlayer';
import { TeamBadge } from './TeamBadge';

interface HighlightVideoItem {
  videoId: string;
  title: string;
  channelName: string;
  duration: string;
  thumbnail: string;
  embedUrl: string;
}

interface MatchRecapPanelProps {
  match: MatchItem;
  detail: MatchFullDetail | null;
  highlights: HighlightItem[];
  onOpenTab: (tab: 'events' | 'stats' | 'lineups') => void;
  onOpenPlayerProfile?: (playerId: number) => void;
}

function normalizeTeamToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // Arabic diacritics
    .replace(/ئ|أ|إ|آ/g, 'ا')
    .replace(/ی/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/ێ|ە/g, 'ه')
    .replace(/ۆ/g, 'و')
    .replace(/ڕ/g, 'ر')
    .replace(/ڵ/g, 'ل')
    .replace(/\b(fc|sc|cf|ac|fk|afc|club|یانەی|نادي|فريق)\b/gi, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchHighlightScore(item: HighlightItem, match: MatchItem): number {
  const homeNorm = normalizeTeamToken(match.homeTeam.name);
  const awayNorm = normalizeTeamToken(match.awayTeam.name);
  const homeShort = normalizeTeamToken(match.homeTeam.shortName || '');
  const awayShort = normalizeTeamToken(match.awayTeam.shortName || '');

  const hay = normalizeTeamToken(
    `${item.title} ${item.homeTeam.name} ${item.awayTeam.name} ${item.homeTeam.shortName} ${item.awayTeam.shortName}`,
  );
  if (!hay) return 0;

  const homeMatches =
    (item.homeTeam.id && item.homeTeam.id === match.homeTeam.id) ||
    (item.awayTeam.id && item.awayTeam.id === match.homeTeam.id) ||
    (homeNorm.length >= 3 && hay.includes(homeNorm)) ||
    (homeShort.length >= 3 && hay.includes(homeShort));

  const awayMatches =
    (item.homeTeam.id && item.homeTeam.id === match.awayTeam.id) ||
    (item.awayTeam.id && item.awayTeam.id === match.awayTeam.id) ||
    (awayNorm.length >= 3 && hay.includes(awayNorm)) ||
    (awayShort.length >= 3 && hay.includes(awayShort));

  if (homeMatches && awayMatches) return 10;
  if (homeMatches || awayMatches) {
    return item.leagueId === match.leagueId ? 5 : 2;
  }
  return 0;
}

interface RatedPlayerEntry {
  player: MatchDetailLineupPlayer;
  team: 'home' | 'away';
  teamName: string;
}

export function MatchRecapPanel({
  match,
  detail,
  highlights,
  onOpenTab,
  onOpenPlayerProfile,
}: MatchRecapPanelProps) {
  const matchedHighlight = useMemo(() => {
    let best: { item: HighlightItem; score: number } | null = null;
    for (const h of highlights) {
      const score = matchHighlightScore(h, match);
      if (score >= 10 && (!best || score > best.score)) {
        best = { item: h, score };
      }
    }
    return best?.item ?? null;
  }, [highlights, match]);

  const highlightEmbedUrl = matchedHighlight ? getYouTubeEmbedUrl(matchedHighlight.youtubeUrl) : null;

  const [inAppVideos, setInAppVideos] = useState<HighlightVideoItem[]>([]);
  const [selectedVideoIdx, setSelectedVideoIdx] = useState(0);
  const [loadingVideo, setLoadingVideo] = useState(false);

  const loadHighlightVideos = useCallback(
    async (refresh = false) => {
      if (matchedHighlight && highlightEmbedUrl) return;
      if (match.streamUrl) return;
      setLoadingVideo(true);
      try {
        const params = new URLSearchParams({
          home: match.homeTeam.name,
          away: match.awayTeam.name,
          leagueId: String(match.leagueId || 0),
        });
        if (refresh) params.set('refresh', '1');
        const r = await fetch(`/api/match/${match.id}/highlight-video?${params.toString()}`);
        if (!r.ok) {
          setInAppVideos([]);
          return;
        }
        const j = (await r.json()) as { videos?: HighlightVideoItem[] };
        const list = Array.isArray(j.videos) ? j.videos : [];
        setInAppVideos(list);
        setSelectedVideoIdx(0);
      } catch {
        setInAppVideos([]);
      } finally {
        setLoadingVideo(false);
      }
    },
    [match.id, match.homeTeam.name, match.awayTeam.name, match.leagueId, match.streamUrl, matchedHighlight, highlightEmbedUrl],
  );

  useEffect(() => {
    setInAppVideos([]);
    setSelectedVideoIdx(0);
    void loadHighlightVideos(false);
  }, [loadHighlightVideos]);

  const activeVideo = inAppVideos[selectedVideoIdx] ?? inAppVideos[0] ?? null;

  const homeScore = detail?.homeScore ?? match.homeScore ?? 0;
  const awayScore = detail?.awayScore ?? match.awayScore ?? 0;

  const winnerLabel =
    homeScore > awayScore
      ? `بردنەوەی ${match.homeTeam.name}`
      : awayScore > homeScore
        ? `بردنەوەی ${match.awayTeam.name}`
        : 'یەکسانبوون';

  const keyEvents = useMemo(() => {
    const events = detail?.events ?? [];
    return events.filter((ev) => ev.type === 'goal' || ev.type === 'red');
  }, [detail]);

  const cardCounts = useMemo(() => {
    const events = detail?.events ?? [];
    let homeY = 0;
    let awayY = 0;
    let homeR = 0;
    let awayR = 0;
    for (const ev of events) {
      if (ev.type === 'yellow') {
        if (ev.team === 'home') homeY++;
        else awayY++;
      } else if (ev.type === 'red') {
        if (ev.team === 'home') homeR++;
        else awayR++;
      }
    }
    return { homeY, awayY, homeR, awayR };
  }, [detail]);

  const topRatedPlayers = useMemo<RatedPlayerEntry[]>(() => {
    if (!detail) return [];
    const list: RatedPlayerEntry[] = [];
    for (const p of detail.homeLineup) {
      if (p.rating !== null && p.rating > 0 && p.status !== 'coach') {
        list.push({ player: p, team: 'home', teamName: match.homeTeam.name });
      }
    }
    for (const p of detail.awayLineup) {
      if (p.rating !== null && p.rating > 0 && p.status !== 'coach') {
        list.push({ player: p, team: 'away', teamName: match.awayTeam.name });
      }
    }
    return list.sort((a, b) => (b.player.rating ?? 0) - (a.player.rating ?? 0)).slice(0, 3);
  }, [detail, match.homeTeam.name, match.awayTeam.name]);

  const topStats = useMemo(() => {
    const stats = detail?.stats ?? [];
    return stats.slice(0, 5);
  }, [detail]);

  return (
    <div className="space-y-5 ks-panel-enter">
      {/* Video Highlight / Replay Section */}
      {matchedHighlight && highlightEmbedUrl ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-white">
              <Clapperboard className="w-4 h-4 text-emerald-500" />
              <span>ڤیدیۆی کورتکراوەی یاری</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              {matchedHighlight.sourceLabel}
            </span>
          </div>
          <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-[#1f2d25]">
            <iframe
              src={highlightEmbedUrl}
              title={matchedHighlight.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 line-clamp-2">
            {matchedHighlight.title}
          </p>
        </div>
      ) : match.streamUrl ? (
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
            <Clapperboard className="w-4 h-4 text-emerald-500" />
            <span>دوبارەکردنەوە و کورتکراوەی یاری</span>
          </div>
          <LiveStreamPlayer
            streamUrl={match.streamUrl}
            tvChannel={match.tvChannel}
            title={`کورتکراوەی ${match.homeTeam.name} × ${match.awayTeam.name}`}
            externalFallbackUrl={match.externalUrl}
          />
        </div>
      ) : loadingVideo ? (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
            <Clapperboard className="w-4 h-4 text-emerald-500" />
            <span>ئامادەکردنی ڤیدیۆی کورتکراوەی یاری...</span>
          </div>
          <div className="aspect-video w-full rounded-2xl bg-slate-200 dark:bg-[#0b120e] border border-slate-200 dark:border-[#1c2821] ks-shimmer flex items-center justify-center">
            <RefreshCw className="w-6 h-6 text-emerald-500 animate-spin" />
          </div>
        </div>
      ) : activeVideo ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-white">
              <Clapperboard className="w-4 h-4 text-emerald-500" />
              <span>کورتکراوەی یاری</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span className="truncate max-w-[140px]">{activeVideo.channelName}</span>
              <span aria-hidden="true">·</span>
              <span>{activeVideo.duration}</span>
            </span>
          </div>
          <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-[#1f2d25]">
            <iframe
              key={activeVideo.videoId}
              src={activeVideo.embedUrl}
              title={activeVideo.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 line-clamp-2">
            {activeVideo.title}
          </p>

          {inAppVideos.length > 1 && (
            <div className="grid grid-cols-3 gap-2">
              {inAppVideos.map((vid, idx) => {
                const isSelected = idx === selectedVideoIdx;
                return (
                  <button
                    key={vid.videoId}
                    type="button"
                    onClick={() => setSelectedVideoIdx(idx)}
                    className={`rounded-xl overflow-hidden border text-right transition-colors ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-slate-200 dark:border-[#1c2821] bg-slate-50 dark:bg-[#0b120e] hover:border-emerald-500/50'
                    }`}
                  >
                    <div className="relative aspect-video bg-slate-900">
                      <img
                        src={vid.thumbnail}
                        alt={vid.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-bold text-white tabular-nums">
                        {vid.duration}
                      </span>
                      {!isSelected && (
                        <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                          <Play className="w-4 h-4 text-white fill-white" />
                        </div>
                      )}
                    </div>
                    <div className="px-2 py-1 text-[10px] font-bold text-slate-700 dark:text-slate-200 truncate">
                      {vid.channelName}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-50 dark:bg-[#0b120e] border border-slate-200/80 dark:border-[#1c2821] p-4 flex items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
              <Clapperboard className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>کورتکراوەی ڤیدیۆیی هێشتا بەردەست نییە</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              پوختەی گۆڵەکان و ئامارەکان لە خوارەوە ببینە.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadHighlightVideos(true)}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#141f19] border border-slate-200 dark:border-[#24362d] hover:border-emerald-500 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-500" />
            <span>هەوڵبدەرەوە</span>
          </button>
        </div>
      )}

      {/* Result Summary Strip */}
      <div className="rounded-2xl bg-slate-50 dark:bg-[#0b120e] border border-slate-200/80 dark:border-[#1c2821] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-600 dark:text-emerald-400">
            <Flame className="w-4 h-4 shrink-0" />
            <span>پوختەی ئەنجام: {winnerLabel}</span>
          </span>
          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
            {homeScore + awayScore} گۆڵ
            {detail?.halftimeScore ? ` · نیوەی ١: ${detail.halftimeScore}` : ''}
          </span>
        </div>

        {(cardCounts.homeY + cardCounts.awayY + cardCounts.homeR + cardCounts.awayR > 0) && (
          <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/70 dark:border-[#18231c] text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
            <div className="flex items-center gap-2">
              <span className="font-bold truncate max-w-[110px]">{match.homeTeam.shortName || match.homeTeam.name}</span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-3 rounded-[2px] bg-amber-400 inline-block" />
                {cardCounts.homeY}
              </span>
              {cardCounts.homeR > 0 && (
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-3 rounded-[2px] bg-rose-500 inline-block" />
                  {cardCounts.homeR}
                </span>
              )}
            </div>
            <span className="text-slate-400">کارتەکان</span>
            <div className="flex items-center gap-2">
              {cardCounts.awayR > 0 && (
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-3 rounded-[2px] bg-rose-500 inline-block" />
                  {cardCounts.awayR}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-3 rounded-[2px] bg-amber-400 inline-block" />
                {cardCounts.awayY}
              </span>
              <span className="font-bold truncate max-w-[110px]">{match.awayTeam.shortName || match.awayTeam.name}</span>
            </div>
          </div>
        )}
      </div>

      {/* Key Moments (Goals & Red Cards) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
            گۆڵەکان و ڕووداوە یەکلاکەرەوەکان
          </h3>
          {detail && detail.events.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenTab('events')}
              className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              هەموو ڕووداوەکان
            </button>
          )}
        </div>

        {keyEvents.length === 0 ? (
          <div className="rounded-xl bg-slate-50 dark:bg-[#0b120e] border border-slate-200/70 dark:border-[#1c2821] px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400 text-center">
            {homeScore === 0 && awayScore === 0
              ? 'ئەم یارییە بەبێ گۆڵ (٠ - ٠) کۆتایی هات.'
              : 'وردەکاری گۆڵکارەکان لە ئێستادا بەردەست نییە.'}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#0b120e] border border-slate-200/80 dark:border-[#1c2821] divide-y divide-slate-100 dark:divide-[#18231c]">
            {keyEvents.map((ev) => (
              <div
                key={ev.id}
                className={`flex items-center justify-between gap-3 px-4 py-2.5 text-xs ${
                  ev.team === 'away' ? 'flex-row-reverse' : ''
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-extrabold shrink-0 ${
                      ev.type === 'goal' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                    }`}
                  >
                    {ev.type === 'goal' ? 'گۆڵ' : 'کارتی سوور'}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-white truncate">
                      {ev.playerName}
                    </div>
                    {ev.extraPlayerName && (
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        ئەسیست: {ev.extraPlayerName}
                      </div>
                    )}
                  </div>
                </div>
                <span className="font-extrabold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  {ev.minute}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top Rated Players (from real 365Scores ratings) */}
      {topRatedPlayers.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
              <Award className="w-4 h-4 text-amber-500" />
              <span>باشترین یاریزانانی یاری</span>
            </h3>
            <button
              type="button"
              onClick={() => onOpenTab('lineups')}
              className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              <Users className="w-3 h-3" />
              <span>پێکهاتە و ڕەیتینگ</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {topRatedPlayers.map((entry, idx) => {
              const p = entry.player;
              const isMvp = idx === 0;
              return (
                <button
                  key={`${entry.team}-${p.id}`}
                  type="button"
                  onClick={() => {
                    if (onOpenPlayerProfile && (p.athleteId || p.id)) {
                      onOpenPlayerProfile(p.athleteId || p.id);
                    }
                  }}
                  className={`rounded-2xl p-3 text-right border transition-colors flex items-center gap-2.5 ${
                    isMvp
                      ? 'bg-amber-500/8 border-amber-500/35 hover:border-amber-500/60'
                      : 'bg-slate-50 dark:bg-[#0b120e] border-slate-200/80 dark:border-[#1c2821] hover:border-emerald-500/40'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-[#19241e] overflow-hidden shrink-0 flex items-center justify-center text-xs font-extrabold text-slate-600 dark:text-slate-300">
                    {p.photo ? (
                      <img src={p.photo} alt={p.shortName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <span>{p.number || '؟'}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {p.shortName}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {isMvp ? 'باشترینی یاری' : entry.teamName}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-extrabold tabular-nums shrink-0 ${
                      isMvp ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {p.rating?.toFixed(1)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Key Match Stats Snapshot */}
      {topStats.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
              <BarChart3 className="w-4 h-4 text-emerald-500" />
              <span>کورتەی ئامارە سەرەکییەکان</span>
            </h3>
            <button
              type="button"
              onClick={() => onOpenTab('stats')}
              className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              هەموو ئامارەکان
            </button>
          </div>
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0b120e] border border-slate-200/80 dark:border-[#1c2821] p-4 space-y-3">
            {topStats.map((st) => (
              <div key={st.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-extrabold text-slate-900 dark:text-white">{st.homeValue}</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{st.name}</span>
                  <span className="font-extrabold text-slate-900 dark:text-white">{st.awayValue}</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#1a261f]">
                  <div className="bg-emerald-500" style={{ width: `${st.homePct}%` }} />
                  <div className="bg-amber-500" style={{ width: `${100 - st.homePct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formation Summary Row */}
      {detail && (detail.homeFormation || detail.awayFormation) && (
        <div className="rounded-2xl bg-slate-50 dark:bg-[#0b120e] border border-slate-200/80 dark:border-[#1c2821] px-4 py-3 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <TeamBadge team={match.homeTeam} size="sm" />
            <span className="font-extrabold tabular-nums text-slate-900 dark:text-white" dir="ltr">
              {detail.homeFormation || '-'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">شێوازی یاری</span>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-extrabold tabular-nums text-slate-900 dark:text-white" dir="ltr">
              {detail.awayFormation || '-'}
            </span>
            <TeamBadge team={match.awayTeam} size="sm" />
          </div>
        </div>
      )}
    </div>
  );
}
