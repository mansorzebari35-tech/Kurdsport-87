import { ArrowDownLeft, ArrowUpRight, ExternalLink, Flame, Star, UserRound, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MatchDetailLineupPlayer, TeamInfo } from '../types';
import { TeamBadge } from './TeamBadge';

interface TacticalLineupPitchProps {
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  homeLineup: MatchDetailLineupPlayer[];
  awayLineup: MatchDetailLineupPlayer[];
  homeFormation?: string;
  awayFormation?: string;
  homeCoach?: string;
  awayCoach?: string;
  compact?: boolean;
  onOpenPlayerProfile?: (playerId: number) => void;
}

type PitchView = 'home' | 'away' | 'both';

function getRatingStyle(rating: number): { bg: string; text: string; label: string } {
  if (rating >= 8.0) return { bg: 'bg-sky-500', text: 'text-white', label: 'نایاب' };
  if (rating >= 7.0) return { bg: 'bg-emerald-500', text: 'text-white', label: 'زۆر باش' };
  if (rating >= 6.5) return { bg: 'bg-lime-400', text: 'text-slate-950', label: 'باش' };
  if (rating >= 6.0) return { bg: 'bg-amber-400', text: 'text-slate-950', label: 'مامناوەند' };
  return { bg: 'bg-rose-500', text: 'text-white', label: 'لاواز' };
}

/**
 * Groups 11 starters into ordered tactical lines (GK -> DEF -> MID -> AM -> FWD)
 * using real 365Scores yardFormation data (or positionGroup fallback).
 * Flexbox row rendering guarantees zero overlapping avatars/labels on any viewport width.
 */
function buildTacticalLines(
  starters: MatchDetailLineupPlayer[],
  reverseOrder = false,
): MatchDetailLineupPlayer[][] {
  if (starters.length === 0) return [];

  const hasYard = starters.every((p) => typeof p.fieldLine === 'number' || typeof p.line === 'number');
  let lines: MatchDetailLineupPlayer[][] = [];

  if (hasYard) {
    const bucketMap = new Map<number, MatchDetailLineupPlayer[]>();
    for (const p of starters) {
      const bucket = typeof p.line === 'number' && p.line > 0
        ? p.line
        : Math.round((p.fieldLine ?? 0) / 22) + 1;
      if (!bucketMap.has(bucket)) bucketMap.set(bucket, []);
      bucketMap.get(bucket)!.push(p);
    }
    const keys = Array.from(bucketMap.keys()).sort((a, b) => a - b);
    lines = keys.map((k) =>
      (bucketMap.get(k) || []).sort((a, b) => (a.fieldSide ?? 50) - (b.fieldSide ?? 50)),
    );
  } else {
    const order: Array<MatchDetailLineupPlayer['positionGroup']> = ['gk', 'def', 'mid', 'fwd'];
    lines = order
      .map((grp) => starters.filter((p) => p.positionGroup === grp))
      .filter((arr) => arr.length > 0);
  }

  return reverseOrder ? lines.reverse() : lines;
}

function averageRating(players: MatchDetailLineupPlayer[]): string | null {
  const rated = players.filter((p) => typeof p.rating === 'number' && p.rating > 0);
  if (rated.length === 0) return null;
  const sum = rated.reduce((acc, p) => acc + (p.rating ?? 0), 0);
  return (sum / rated.length).toFixed(1);
}

function PlayerAvatar({
  photo,
  name,
  number,
  ringColor,
  sizeClass,
}: {
  photo?: string;
  name: string;
  number: number;
  ringColor: string;
  sizeClass: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative ${sizeClass} rounded-full overflow-hidden bg-slate-900 flex items-center justify-center shrink-0`}
      style={{
        boxShadow: `0 0 0 2.5px ${ringColor}, 0 4px 12px rgba(0,0,0,0.45)`,
      }}
    >
      {photo && !failed ? (
        <img
          src={photo}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-top bg-slate-100"
        />
      ) : (
        <span className="text-xs font-extrabold text-white tabular-nums">
          {number > 0 ? number : <UserRound className="w-4 h-4 text-slate-300" />}
        </span>
      )}
    </div>
  );
}

function PitchNode({
  player,
  ringColor,
  isSelected,
  isMotm,
  dense,
  onClick,
}: {
  player: MatchDetailLineupPlayer;
  ringColor: string;
  isSelected: boolean;
  isMotm: boolean;
  dense: boolean;
  onClick: () => void;
}) {
  const ratingInfo = player.rating !== null ? getRatingStyle(player.rating) : null;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center min-w-0 flex-1 max-w-[82px] sm:max-w-[100px] px-0.5 py-1 rounded-xl transition-transform duration-150 focus:outline-none ${
        isSelected ? 'scale-105 bg-white/10 ring-1 ring-amber-300/70' : 'hover:scale-105'
      }`}
      aria-label={`${player.name}${player.rating ? ` - ${player.rating}` : ''}`}
    >
      <div className="relative">
        <PlayerAvatar
          photo={player.photo}
          name={player.name}
          number={player.number}
          ringColor={isSelected ? '#fbbf24' : ringColor}
          sizeClass={dense ? 'w-9 h-9 sm:w-11 sm:h-11' : 'w-11 h-11 sm:w-13 sm:h-13'}
        />

        {/* Single clean primary corner event icon (zero collision!) */}
        {player.goals > 0 ? (
          <span
            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-white text-[9px] font-black text-slate-900 flex items-center justify-center shadow"
            title="گۆڵ"
          >
            ⚽
          </span>
        ) : player.redCards > 0 ? (
          <span
            className="absolute -top-1 -right-0.5 w-2.5 h-3.5 rounded-[2px] bg-rose-500 border border-white shadow"
            title="کارتی سوور"
          />
        ) : player.yellowCards > 0 ? (
          <span
            className="absolute -top-1 -right-0.5 w-2.5 h-3.5 rounded-[2px] bg-amber-400 border border-white shadow"
            title="کارتی زەرد"
          />
        ) : player.subOutMinute ? (
          <span
            className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow"
            title={`دەرچوو ${player.subOutMinute}`}
          >
            <ArrowDownLeft className="w-2.5 h-2.5" />
          </span>
        ) : player.assists > 0 ? (
          <span
            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black flex items-center justify-center shadow"
            title="ئەسیست"
          >
            A
          </span>
        ) : null}

        {/* Clean 365Scores Rating Pill pinned cleanly at bottom-center */}
        {ratingInfo && (
          <span
            className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 min-w-[28px] h-[16px] px-1 rounded-full text-[9.5px] font-extrabold tabular-nums flex items-center justify-center gap-0.5 shadow ${ratingInfo.bg} ${ratingInfo.text}`}
          >
            {isMotm && <Star className="w-2.5 h-2.5 fill-current shrink-0" />}
            {player.rating!.toFixed(1)}
          </span>
        )}
      </div>

      {/* Crisp single-line name directly over turf with readable shadow */}
      <div className="mt-2.5 w-full text-center leading-tight" dir="rtl">
        <div className="text-[10px] sm:text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] truncate">
          {player.number > 0 ? (
            <span className="text-emerald-100/85 tabular-nums ml-0.5">{player.number}</span>
          ) : null}
          {player.shortName}
        </div>
      </div>
    </button>
  );
}

function PitchSvgMarkings({ mode }: { mode: 'single' | 'full' }) {
  return (
    <svg
      viewBox={mode === 'full' ? '0 0 100 176' : '0 0 100 108'}
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={mode === 'full' ? 'ksTurfFull' : 'ksTurfSingle'}
          width="100"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <rect width="100" height="8" fill="rgba(255,255,255,0.032)" />
          <rect y="8" width="100" height="8" fill="rgba(0,0,0,0.045)" />
        </pattern>
      </defs>
      <rect
        width="100"
        height={mode === 'full' ? '176' : '108'}
        fill={`url(#${mode === 'full' ? 'ksTurfFull' : 'ksTurfSingle'})`}
      />

      {mode === 'full' ? (
        <g fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.6">
          <rect x="2.5" y="2.5" width="95" height="171" rx="2" />
          <line x1="2.5" y1="88" x2="97.5" y2="88" />
          <circle cx="50" cy="88" r="11.5" />
          <circle cx="50" cy="88" r="0.8" fill="rgba(255,255,255,0.5)" />
          <rect x="21" y="2.5" width="58" height="22" />
          <rect x="35" y="2.5" width="30" height="8.5" />
          <path d="M 38 24.5 A 11 11 0 0 0 62 24.5" />
          <rect x="21" y="151.5" width="58" height="22" />
          <rect x="35" y="165" width="30" height="8.5" />
          <path d="M 38 151.5 A 11 11 0 0 1 62 151.5" />
        </g>
      ) : (
        <g fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="0.6">
          <rect x="2.5" y="2.5" width="95" height="103" rx="2" />
          <path d="M 38 2.5 A 12 12 0 0 0 62 2.5" />
          <rect x="21" y="81.5" width="58" height="24" />
          <rect x="35" y="95.5" width="30" height="10" />
          <path d="M 38 81.5 A 11 11 0 0 1 62 81.5" />
          <circle cx="50" cy="89.5" r="0.8" fill="rgba(255,255,255,0.5)" />
        </g>
      )}
    </svg>
  );
}

export function TacticalLineupPitch({
  homeTeam,
  awayTeam,
  homeLineup,
  awayLineup,
  homeFormation,
  awayFormation,
  homeCoach,
  awayCoach,
  compact = false,
  onOpenPlayerProfile,
}: TacticalLineupPitchProps) {
  // Default to clean single-team view (zero crowding on mobile!), switchable to away or full pitch
  const [view, setView] = useState<PitchView>('home');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showHeatmap, setShowHeatmap] = useState(false);

  const homeStarters = useMemo(() => homeLineup.filter((p) => p.status === 'starter'), [homeLineup]);
  const awayStarters = useMemo(() => awayLineup.filter((p) => p.status === 'starter'), [awayLineup]);
  const homeBench = useMemo(() => homeLineup.filter((p) => p.status === 'bench'), [homeLineup]);
  const awayBench = useMemo(() => awayLineup.filter((p) => p.status === 'bench'), [awayLineup]);
  const homeMissing = useMemo(() => homeLineup.filter((p) => p.status === 'missing'), [homeLineup]);
  const awayMissing = useMemo(() => awayLineup.filter((p) => p.status === 'missing'), [awayLineup]);

  const homeAvg = useMemo(() => averageRating(homeStarters), [homeStarters]);
  const awayAvg = useMemo(() => averageRating(awayStarters), [awayStarters]);

  // Lines for single-team view (FWD on top -> GK on bottom)
  const homeLinesSingle = useMemo(() => buildTacticalLines(homeStarters, true), [homeStarters]);
  const awayLinesSingle = useMemo(() => buildTacticalLines(awayStarters, true), [awayStarters]);

  // Lines for full dual pitch (Home GK top -> Home FWD mid; Away FWD mid -> Away GK bottom)
  const homeLinesTop = useMemo(() => buildTacticalLines(homeStarters, false), [homeStarters]);
  const awayLinesBottom = useMemo(() => buildTacticalLines(awayStarters, true), [awayStarters]);

  const motmId = useMemo(() => {
    const all = [...homeLineup, ...awayLineup].filter((p) => typeof p.rating === 'number' && p.rating > 0);
    if (all.length === 0) return null;
    all.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    return all[0].id;
  }, [homeLineup, awayLineup]);

  const allPlayers = useMemo(() => [...homeLineup, ...awayLineup], [homeLineup, awayLineup]);
  const selectedPlayer = useMemo(
    () => (selectedId !== null ? allPlayers.find((p) => p.id === selectedId) ?? null : null),
    [allPlayers, selectedId],
  );
  const selectedTeam = useMemo(() => {
    if (!selectedPlayer) return null;
    return homeLineup.some((p) => p.id === selectedPlayer.id) ? homeTeam : awayTeam;
  }, [selectedPlayer, homeLineup, homeTeam, awayTeam]);

  if (homeStarters.length === 0 && awayStarters.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
        پێکهاتەی فەرمی یانەکان هێشتا بڵاونەکراوەتەوە.
      </div>
    );
  }

  function handleSelectPlayer(playerId: number) {
    setSelectedId((prev) => (prev === playerId ? null : playerId));
    setShowHeatmap(false);
  }

  const benchSections =
    view === 'home'
      ? [{ team: homeTeam, coach: homeCoach, bench: homeBench, missing: homeMissing }]
      : view === 'away'
        ? [{ team: awayTeam, coach: awayCoach, bench: awayBench, missing: awayMissing }]
        : [
            { team: homeTeam, coach: homeCoach, bench: homeBench, missing: homeMissing },
            { team: awayTeam, coach: awayCoach, bench: awayBench, missing: awayMissing },
          ];

  const activeSingleTeam = view === 'away' ? awayTeam : homeTeam;
  const activeSingleLines = view === 'away' ? awayLinesSingle : homeLinesSingle;
  const activeSingleFormation = view === 'away' ? awayFormation : homeFormation;
  const activeSingleAvg = view === 'away' ? awayAvg : homeAvg;
  const activeSingleCoach = view === 'away' ? awayCoach : homeCoach;

  return (
    <div className="space-y-4">
      {/* Clean Team Header Strip */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <TeamBadge team={homeTeam} size="sm" />
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{homeTeam.name}</div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {homeFormation && <span dir="ltr">{homeFormation}</span>}
              {homeFormation && homeAvg && <span aria-hidden="true">·</span>}
              {homeAvg && (
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{homeAvg}</span>
              )}
            </div>
          </div>
        </div>

        <span className="text-[11px] font-bold text-slate-400 whitespace-nowrap">پێکهاتە</span>

        <div className="flex items-center justify-end gap-2 min-w-0 text-left">
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{awayTeam.name}</div>
            <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {awayAvg && (
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{awayAvg}</span>
              )}
              {awayFormation && awayAvg && <span aria-hidden="true">·</span>}
              {awayFormation && <span dir="ltr">{awayFormation}</span>}
            </div>
          </div>
          <TeamBadge team={awayTeam} size="sm" />
        </div>
      </div>

      {/* Interactive Segmented Team Switcher */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#141e18]">
        {[
          { id: 'home' as const, label: homeTeam.name },
          { id: 'away' as const, label: awayTeam.name },
          { id: 'both' as const, label: 'هەردوو تیپ' },
        ].map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`h-9 px-2 rounded-lg text-xs font-bold transition-colors truncate whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-[#0d1410] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Bulletproof Flexbox Tactical Pitch */}
      <div
        className="relative w-full rounded-2xl overflow-hidden border border-emerald-900/60 shadow-inner select-none"
        style={{
          background: 'linear-gradient(180deg, #125832 0%, #196e3f 50%, #114f2d 100%)',
        }}
        dir="ltr"
      >
        <PitchSvgMarkings mode={view === 'both' ? 'full' : 'single'} />

        {view === 'both' ? (
          <div className={`relative z-10 flex flex-col justify-between ${compact ? 'min-h-[680px]' : 'min-h-[760px] sm:min-h-[840px]'}`}>
            {/* Top Half: Home Team */}
            <div className="flex-1 flex flex-col justify-evenly px-1.5 sm:px-3 pt-8 pb-5 gap-2">
              <div className="absolute top-2 inset-x-4 flex items-center justify-between text-[10.5px] font-bold text-white/90" dir="rtl">
                <span className="truncate max-w-[65%]">{homeTeam.name}</span>
                <span className="tabular-nums" dir="ltr">
                  {homeFormation || '—'}{homeAvg ? ` · ${homeAvg}` : ''}
                </span>
              </div>
              {homeLinesTop.map((line, lIdx) => (
                <div key={`h-${lIdx}`} className="flex items-start justify-evenly gap-1 w-full">
                  {line.map((p) => (
                    <PitchNode
                      key={`h-${p.id}`}
                      player={p}
                      ringColor={homeTeam.primaryColor || '#10b981'}
                      isSelected={selectedId === p.id}
                      isMotm={motmId === p.id && p.rating !== null}
                      dense
                      onClick={() => handleSelectPlayer(p.id)}
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Bottom Half: Away Team */}
            <div className="flex-1 flex flex-col justify-evenly px-1.5 sm:px-3 pt-5 pb-8 gap-2">
              {awayLinesBottom.map((line, lIdx) => (
                <div key={`a-${lIdx}`} className="flex items-start justify-evenly gap-1 w-full">
                  {line.map((p) => (
                    <PitchNode
                      key={`a-${p.id}`}
                      player={p}
                      ringColor={awayTeam.primaryColor || '#f59e0b'}
                      isSelected={selectedId === p.id}
                      isMotm={motmId === p.id && p.rating !== null}
                      dense
                      onClick={() => handleSelectPlayer(p.id)}
                    />
                  ))}
                </div>
              ))}
              <div className="absolute bottom-2 inset-x-4 flex items-center justify-between text-[10.5px] font-bold text-white/90" dir="rtl">
                <span className="truncate max-w-[65%]">{awayTeam.name}</span>
                <span className="tabular-nums" dir="ltr">
                  {awayFormation || '—'}{awayAvg ? ` · ${awayAvg}` : ''}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col justify-evenly min-h-[430px] sm:min-h-[490px] px-2 sm:px-4 pt-9 pb-7 gap-3">
            <div className="absolute top-2.5 inset-x-4 flex items-center justify-between text-[11px] font-bold text-white/90" dir="rtl">
              <span className="truncate max-w-[60%]">
                {activeSingleTeam.name}
                {activeSingleCoach ? ` · ${activeSingleCoach}` : ''}
              </span>
              <span className="tabular-nums" dir="ltr">
                {activeSingleFormation || '—'}{activeSingleAvg ? ` · ${activeSingleAvg}` : ''}
              </span>
            </div>
            {activeSingleLines.map((line, lIdx) => (
              <div key={`s-${lIdx}`} className="flex items-start justify-evenly gap-1.5 w-full">
                {line.map((p) => (
                  <PitchNode
                    key={`s-${p.id}`}
                    player={p}
                    ringColor={activeSingleTeam.primaryColor || '#10b981'}
                    isSelected={selectedId === p.id}
                    isMotm={motmId === p.id && p.rating !== null}
                    dense={false}
                    onClick={() => handleSelectPlayer(p.id)}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quiet Legend Strip */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1">
          <Star className="w-3 h-3 text-sky-500 fill-sky-500" />
          باشترین یاریزان
        </span>
        <span className="inline-flex items-center gap-1">⚽ گۆڵ</span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2.5 rounded-[1px] bg-amber-400 inline-block" />
          کارت
        </span>
        <span className="inline-flex items-center gap-1">
          <ArrowDownLeft className="w-3 h-3 text-rose-500" />
          گۆڕانکاری
        </span>
      </div>

      {/* Interactive Player Detail Card */}
      {selectedPlayer && selectedTeam && (
        <div className="rounded-2xl bg-slate-50 dark:bg-[#121c17] border border-slate-200 dark:border-[#1f2d25] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <PlayerAvatar
                photo={selectedPlayer.photo}
                name={selectedPlayer.name}
                number={selectedPlayer.number}
                ringColor={selectedTeam.primaryColor || '#10b981'}
                sizeClass="w-12 h-12"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                    {selectedPlayer.name}
                  </span>
                  {selectedPlayer.number > 0 && (
                    <span className="text-xs font-bold text-slate-400 tabular-nums">#{selectedPlayer.number}</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{selectedTeam.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPlayer.roleName || selectedPlayer.position}</span>
                  {selectedPlayer.minutes && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{selectedPlayer.minutes}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedPlayer.rating !== null && (() => {
                const ri = getRatingStyle(selectedPlayer.rating);
                return (
                  <div className={`px-2.5 py-1 rounded-lg text-center ${ri.bg} ${ri.text}`}>
                    <div className="text-sm font-extrabold tabular-nums leading-none">
                      {selectedPlayer.rating.toFixed(1)}
                    </div>
                    <div className="text-[9.5px] font-bold leading-tight mt-0.5">{ri.label}</div>
                  </div>
                );
              })()}
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="داخستن"
                className="w-8 h-8 rounded-lg hover:bg-slate-200 dark:hover:bg-[#1a261f] flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {selectedPlayer.stats.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 pt-2 border-t border-slate-200 dark:border-[#1c2821]">
              {selectedPlayer.stats.map((st, idx) => (
                <div key={`${st.label}-${idx}`} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 truncate">{st.label}</span>
                  <span className="font-extrabold text-slate-900 dark:text-white tabular-nums shrink-0">{st.value}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-[#1c2821]">
            {selectedPlayer.heatMap && (
              <button
                type="button"
                onClick={() => setShowHeatmap((s) => !s)}
                className="h-8 px-3 rounded-lg bg-slate-200/70 dark:bg-[#1a261f] text-[11px] font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-[#233229] transition-colors"
              >
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>{showHeatmap ? 'شاردنەوەی نەخشەی گەرمی' : 'نەخشەی گەرمی'}</span>
              </button>
            )}
            {onOpenPlayerProfile && selectedPlayer.athleteId && (
              <button
                type="button"
                onClick={() => onOpenPlayerProfile(selectedPlayer.athleteId!)}
                className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>پرۆفایلی یاریزان</span>
              </button>
            )}
          </div>

          {showHeatmap && selectedPlayer.heatMap && (
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-[#1f2d25] bg-[#0e4024]">
              <img
                src={selectedPlayer.heatMap}
                alt={`نەخشەی گەرمی ${selectedPlayer.name}`}
                referrerPolicy="no-referrer"
                className="w-full h-44 object-contain"
              />
            </div>
          )}
        </div>
      )}

      {/* Substitutes, Coach & Missing Players */}
      <div className={`grid grid-cols-1 ${benchSections.length > 1 ? 'sm:grid-cols-2' : ''} gap-6 pt-1`}>
        {benchSections.map((side) => (
          <div key={side.team.id} className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1c2821] pb-2">
              <div className="flex items-center gap-2 min-w-0">
                <TeamBadge team={side.team} size="sm" />
                <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  {side.team.name}
                </span>
              </div>
              {side.coach && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[52%]">
                  ڕاهێنەر: <strong className="text-slate-700 dark:text-slate-200">{side.coach}</strong>
                </span>
              )}
            </div>

            {side.bench.length > 0 && (
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 pb-1">
                  یەدەگەکان ({side.bench.length})
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-[#19241e]">
                  {side.bench.map((p) => {
                    const ratingInfo = p.rating !== null ? getRatingStyle(p.rating) : null;
                    const active = selectedId === p.id;
                    return (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectPlayer(p.id)}
                          className={`w-full flex items-center justify-between gap-2 py-2 px-1.5 rounded-lg text-xs transition-colors text-right ${
                            active
                              ? 'bg-emerald-50 dark:bg-emerald-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-[#141e18]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PlayerAvatar
                              photo={p.photo}
                              name={p.name}
                              number={p.number}
                              ringColor={side.team.primaryColor || '#10b981'}
                              sizeClass="w-8 h-8"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                                <span className="truncate">{p.name}</span>
                                {p.subInMinute && (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                                    <ArrowUpRight className="w-3 h-3" />
                                    {p.subInMinute}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                                {p.number > 0 ? `#${p.number} · ` : ''}{p.roleName || p.position}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {p.goals > 0 && <span className="text-[11px]" title="گۆڵ">⚽</span>}
                            {p.yellowCards > 0 && (
                              <span className="w-2 h-3 rounded-[2px] bg-amber-400" title="کارتی زەرد" />
                            )}
                            {p.redCards > 0 && (
                              <span className="w-2 h-3 rounded-[2px] bg-rose-500" title="کارتی سوور" />
                            )}
                            {ratingInfo ? (
                              <span className={`min-w-[30px] h-5 px-1.5 rounded-md text-[10.5px] font-extrabold tabular-nums flex items-center justify-center ${ratingInfo.bg} ${ratingInfo.text}`}>
                                {p.rating!.toFixed(1)}
                              </span>
                            ) : (
                              <span className="text-[10.5px] text-slate-400 tabular-nums">—</span>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {side.missing.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-[#19241e] space-y-1">
                <div className="text-[11px] font-bold text-rose-500">
                  یاریزانە نەبووەکان ({side.missing.length})
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {side.missing.map((p) => p.name).join(' · ')}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
