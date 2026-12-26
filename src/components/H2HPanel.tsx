import { RefreshCw, Swords } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { H2HSummary, TeamInfo } from '../types';
import { TeamBadge } from './TeamBadge';

interface H2HPanelProps {
  gameId: number;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
}

export function H2HPanel({ gameId, homeTeam, awayTeam }: H2HPanelProps) {
  const [data, setData] = useState<H2HSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    fetch(`/api/match/${gameId}/h2h`)
      .then(async (r) => {
        if (!r.ok) throw new Error('h2h unavailable');
        const json = (await r.json()) as { h2h?: H2HSummary };
        if (!json.h2h) throw new Error('empty');
        if (!cancelled) setData(json.h2h);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  if (loading) {
    return (
      <div className="py-10 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <RefreshCw className="w-4 h-4 text-emerald-500 animate-spin" />
        <span>بارکردنی مێژووی ڕووبەڕووبوونەوە...</span>
      </div>
    );
  }

  if (error || !data || data.totalGames === 0) {
    return (
      <div className="py-9 text-center space-y-2 text-slate-500 dark:text-slate-400">
        <Swords className="w-7 h-7 mx-auto opacity-50" />
        <p className="text-xs font-semibold">
          هیچ مێژوویەکی ڕووبەڕووبوونەوەی پێشوو بۆ ئەم دوو تیپە بەردەست نییە.
        </p>
      </div>
    );
  }

  const total = Math.max(1, data.homeWins + data.draws + data.awayWins);
  const homePct = Math.round((data.homeWins / total) * 100);
  const drawPct = Math.round((data.draws / total) * 100);
  const awayPct = Math.max(0, 100 - homePct - drawPct);

  return (
    <div className="space-y-5">
      {/* Head-to-Head Summary Bar */}
      <div className="rounded-2xl bg-slate-50 dark:bg-[#0a100d] border border-slate-200 dark:border-[#1c2821] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
          <div className="flex items-center gap-2 min-w-0">
            <TeamBadge team={homeTeam} size="sm" />
            <span className="text-emerald-600 dark:text-emerald-400 truncate">{homeTeam.name}</span>
          </div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
            دواین {data.totalGames} یاری
          </span>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-amber-600 dark:text-amber-400 truncate">{awayTeam.name}</span>
            <TeamBadge team={awayTeam} size="sm" />
          </div>
        </div>

        <div className="grid grid-cols-3 text-center gap-2">
          <div>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {data.homeWins}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">بردنەوە ({homePct}%)</div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-600 dark:text-slate-300 tabular-nums">
              {data.draws}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">یەکسان ({drawPct}%)</div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
              {data.awayWins}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">بردنەوە ({awayPct}%)</div>
          </div>
        </div>

        <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#1a261f]">
          {homePct > 0 && <div className="bg-emerald-500 transition-all" style={{ width: `${homePct}%` }} />}
          {drawPct > 0 && <div className="bg-slate-400/70 transition-all" style={{ width: `${drawPct}%` }} />}
          {awayPct > 0 && <div className="bg-amber-500 transition-all" style={{ width: `${awayPct}%` }} />}
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/80 dark:border-[#19241e] tabular-nums">
          <span>کۆی گۆڵ: <strong className="text-slate-800 dark:text-slate-200">{data.homeGoals}</strong></span>
          <span>مێژووی فەرمی · 365Scores</span>
          <span>کۆی گۆڵ: <strong className="text-slate-800 dark:text-slate-200">{data.awayGoals}</strong></span>
        </div>
      </div>

      {/* Previous Meetings List */}
      <div className="divide-y divide-slate-100 dark:divide-[#19241e] rounded-2xl border border-slate-200 dark:border-[#1c2821] overflow-hidden bg-white dark:bg-[#0d1410]">
        {data.games.map((g) => (
          <div key={g.id} className="px-3.5 py-3 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
              <span className="truncate font-medium">{g.competitionName}</span>
              <span className="tabular-nums shrink-0">{g.dateKey}</span>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 text-xs">
              <div className="flex items-center justify-end gap-2 min-w-0">
                <span
                  className={`truncate ${
                    g.winner === 'home'
                      ? 'font-extrabold text-slate-900 dark:text-white'
                      : 'font-medium text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {g.homeTeam.name}
                </span>
                <TeamBadge team={g.homeTeam} size="sm" />
              </div>

              <div
                className="min-w-[54px] text-center px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-[#16211b] font-extrabold text-slate-900 dark:text-white tabular-nums"
                dir="ltr"
              >
                {g.homeScore} - {g.awayScore}
              </div>

              <div className="flex items-center gap-2 min-w-0">
                <TeamBadge team={g.awayTeam} size="sm" />
                <span
                  className={`truncate ${
                    g.winner === 'away'
                      ? 'font-extrabold text-slate-900 dark:text-white'
                      : 'font-medium text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {g.awayTeam.name}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
