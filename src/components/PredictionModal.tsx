import { AlertCircle, CheckCircle2, RefreshCw, Sparkles, TrendingUp, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { MatchItem, MatchPrediction, TeamStandingSummary } from '../types';
import { getFastCache, setFastCache } from '../utils/fastCache';
import { TeamBadge } from './TeamBadge';

interface PredictionModalProps {
  match: MatchItem | null;
  onClose: () => void;
}

function FormDots({ form }: { form: Array<'W' | 'D' | 'L'> }) {
  if (!form || form.length === 0) return <span className="text-[11px] text-slate-400">—</span>;
  const labelMap = { W: 'ب', D: 'ی', L: 'د' };
  const colorMap = {
    W: 'bg-emerald-500 text-white',
    D: 'bg-amber-500 text-white',
    L: 'bg-rose-500 text-white',
  };
  return (
    <div className="flex items-center justify-center gap-1">
      {form.slice(-5).map((r, i) => (
        <span
          key={`${r}-${i}`}
          className={`w-4 h-4 rounded-sm text-[9px] font-bold flex items-center justify-center ${colorMap[r]}`}
        >
          {labelMap[r]}
        </span>
      ))}
    </div>
  );
}

function StatsComparison({
  homeName,
  awayName,
  homeStats,
  awayStats,
}: {
  homeName: string;
  awayName: string;
  homeStats: TeamStandingSummary | null;
  awayStats: TeamStandingSummary | null;
}) {
  if (!homeStats && !awayStats) return null;

  const rows: Array<{ label: string; h: string; a: string }> = [
    {
      label: 'ڕیزبەندی خول',
      h: homeStats ? `#${homeStats.rank}` : '—',
      a: awayStats ? `#${awayStats.rank}` : '—',
    },
    {
      label: 'خاڵەکان',
      h: homeStats ? String(homeStats.points) : '—',
      a: awayStats ? String(awayStats.points) : '—',
    },
    {
      label: 'یارییەکان',
      h: homeStats ? String(homeStats.played) : '—',
      a: awayStats ? String(awayStats.played) : '—',
    },
    {
      label: 'بردنەوە / یەکسان / دۆڕان',
      h: homeStats ? `${homeStats.win}-${homeStats.draw}-${homeStats.loss}` : '—',
      a: awayStats ? `${awayStats.win}-${awayStats.draw}-${awayStats.loss}` : '—',
    },
    {
      label: 'گۆڵی کراو / لێکراو',
      h: homeStats ? `${homeStats.goalsFor} / ${homeStats.goalsAgainst}` : '—',
      a: awayStats ? `${awayStats.goalsFor} / ${awayStats.goalsAgainst}` : '—',
    },
    {
      label: 'جیاوازی گۆڵ',
      h: homeStats ? (homeStats.goalsDiff > 0 ? `+${homeStats.goalsDiff}` : String(homeStats.goalsDiff)) : '—',
      a: awayStats ? (awayStats.goalsDiff > 0 ? `+${awayStats.goalsDiff}` : String(awayStats.goalsDiff)) : '—',
    },
  ];

  return (
    <div className="rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24] p-3 space-y-2">
      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-[#1d2b24] pb-2">
        <span className="truncate max-w-[34%]">{homeName}</span>
        <span className="text-emerald-600 dark:text-emerald-400">ئاماری ڕاستەقینە</span>
        <span className="truncate max-w-[34%] text-left">{awayName}</span>
      </div>
      <div className="space-y-1.5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-xs tabular-nums"
          >
            <span className="font-bold text-slate-900 dark:text-white">{row.h}</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
              {row.label}
            </span>
            <span className="font-bold text-slate-900 dark:text-white text-left">{row.a}</span>
          </div>
        ))}
        {(homeStats?.form?.length || awayStats?.form?.length) ? (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 pt-1.5 border-t border-slate-200/70 dark:border-[#1d2b24]/70">
            <div className="flex justify-start">
              <FormDots form={homeStats?.form || []} />
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
              ئاستی دوایین یارییەکان
            </span>
            <div className="flex justify-end">
              <FormDots form={awayStats?.form || []} />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function PredictionModal({ match, onClose }: PredictionModalProps) {
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState<MatchPrediction | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fallbackHomeStats, setFallbackHomeStats] = useState<TeamStandingSummary | null>(null);
  const [fallbackAwayStats, setFallbackAwayStats] = useState<TeamStandingSummary | null>(null);

  const runPrediction = useCallback(async (target: MatchItem, skipCache = false) => {
    const cacheKey = `predict:${target.id}:${target.status}:${target.homeScore ?? 'x'}:${target.awayScore ?? 'x'}`;
    if (!skipCache) {
      const cached = getFastCache<MatchPrediction>(cacheKey, 30 * 60 * 1000);
      if (cached) {
        setPrediction(cached);
        setErrorMsg(null);
        setLoading(false);
        return;
      }
    }
    setLoading(true);
    setErrorMsg(null);
    setPrediction(null);
    setFallbackHomeStats(null);
    setFallbackAwayStats(null);
    try {
      const resp = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matchId: target.id,
          leagueId: target.leagueId,
          leagueName: target.leagueName,
          homeTeamName: target.homeTeam.name,
          awayTeamName: target.awayTeam.name,
          homeScore: target.homeScore,
          awayScore: target.awayScore,
          status: target.status,
          statusLabel: target.statusLabel,
          stadium: target.stadium,
          round: target.round,
        }),
      });
      const data = (await resp.json()) as {
        prediction?: MatchPrediction;
        error?: string;
        homeStats?: TeamStandingSummary | null;
        awayStats?: TeamStandingSummary | null;
      };
      if (!resp.ok || !data.prediction) {
        setErrorMsg(data.error || 'نەتوانرا پێشبینییەکە دروست بکرێت.');
        setFallbackHomeStats(data.homeStats || null);
        setFallbackAwayStats(data.awayStats || null);
        return;
      }
      setFastCache(cacheKey, data.prediction);
      setPrediction(data.prediction);
    } catch {
      setErrorMsg('پەیوەندی بە سێرڤەرەوە نەکرا. تکایە دووبارە هەوڵ بدەرەوە.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (match) {
      runPrediction(match);
    }
  }, [match, runPrediction]);

  if (!match) return null;

  const confidenceColor =
    prediction?.confidence === 'بەرز'
      ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/15'
      : prediction?.confidence === 'کەم'
        ? 'text-rose-600 dark:text-rose-400 bg-rose-500/15'
        : 'text-amber-600 dark:text-amber-400 bg-amber-500/15';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70  p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="پێشبینی زیرەکی دەستکرد"
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#24362d] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3.5 bg-white/95 dark:bg-[#0f1613]/95  border-b border-slate-200 dark:border-[#1d2b24]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                پێشبینی زیرەکی دەستکرد (AI)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {match.leagueName} · {match.status === 'live' ? 'یاری زیندوو' : match.statusLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="داخستن"
            className="w-8 h-8 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {/* Teams Banner */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24]">
            <div className="flex flex-col items-center gap-1.5 min-w-0 text-center">
              <TeamBadge team={match.homeTeam} size="md" />
              <span className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-1">
                {match.homeTeam.name}
              </span>
            </div>

            <div className="text-center px-2">
              {match.homeScore !== null && match.awayScore !== null ? (
                <div className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {match.homeScore} - {match.awayScore}
                </div>
              ) : (
                <div className="text-sm font-extrabold tabular-nums text-emerald-500">
                  {match.baghdadTime}
                </div>
              )}
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                {match.status === 'live' ? `زیندوو · ${match.statusLabel}` : match.status === 'finished' ? 'کۆتاییهاتوو' : 'داهاتوو'}
              </div>
            </div>

            <div className="flex flex-col items-center gap-1.5 min-w-0 text-center">
              <TeamBadge team={match.awayTeam} size="md" />
              <span className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-1">
                {match.awayTeam.name}
              </span>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
              <RefreshCw className="w-7 h-7 text-emerald-500 animate-spin" />
              <div className="space-y-1">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  شیکاری ئاماری یانەکان دەکرێت...
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ڕیزبەندی، گۆڵەکان و ئاستی یاریزانان هەڵدەسەنگێندرێن.
                </p>
              </div>
            </div>
          )}

          {/* Error State */}
          {!loading && errorMsg && (
            <div className="space-y-3">
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-2 flex-1">
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-300 leading-relaxed">
                    {errorMsg}
                  </p>
                  <button
                    type="button"
                    onClick={() => runPrediction(match)}
                    className="h-8 px-3 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>دووبارە هەوڵبدەرەوە</span>
                  </button>
                </div>
              </div>

              <StatsComparison
                homeName={match.homeTeam.name}
                awayName={match.awayTeam.name}
                homeStats={fallbackHomeStats}
                awayStats={fallbackAwayStats}
              />
            </div>
          )}

          {/* Prediction Result */}
          {!loading && prediction && (
            <div className="space-y-4">
              {/* Verdict + Predicted Scoreline */}
              <div className="rounded-2xl bg-gradient-to-l from-emerald-500/15 via-emerald-500/5 to-transparent border border-emerald-500/30 p-3.5 flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      بڕیاری شیکاری AI
                    </span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${confidenceColor}`}>
                      متمانە: {prediction.confidence}
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                    {prediction.verdict}
                  </div>
                </div>
                <div className="shrink-0 text-center px-3.5 py-2 rounded-xl bg-white dark:bg-[#070b09] border border-emerald-500/30">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                    پێشبینی ئەنجام
                  </div>
                  <div className="text-lg font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {prediction.predictedHomeScore} - {prediction.predictedAwayScore}
                  </div>
                </div>
              </div>

              {/* Win Probability Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                    ڕێژەی ئەگەری بردنەوە
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    ١٠٠٪
                  </span>
                </div>

                <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
                  <div
                    className="bg-emerald-500 transition-all duration-500"
                    style={{ width: `${prediction.homeWinProb}%` }}
                  />
                  <div
                    className="bg-amber-400 transition-all duration-500"
                    style={{ width: `${prediction.drawProb}%` }}
                  />
                  <div
                    className="bg-rose-500 transition-all duration-500"
                    style={{ width: `${prediction.awayWinProb}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 py-2 px-1">
                    <div className="text-sm font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {prediction.homeWinProb}%
                    </div>
                    <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                      {match.homeTeam.name}
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 py-2 px-1">
                    <div className="text-sm font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                      {prediction.drawProb}%
                    </div>
                    <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                      یەکسانبوون
                    </div>
                  </div>
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 py-2 px-1">
                    <div className="text-sm font-extrabold tabular-nums text-rose-600 dark:text-rose-400">
                      {prediction.awayWinProb}%
                    </div>
                    <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                      {match.awayTeam.name}
                    </div>
                  </div>
                </div>
              </div>

              {/* Real Stats Comparison */}
              <StatsComparison
                homeName={match.homeTeam.name}
                awayName={match.awayTeam.name}
                homeStats={prediction.homeStats}
                awayStats={prediction.awayStats}
              />

              {/* AI Analysis */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24] p-3.5 space-y-2">
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                  <span>شیکاری تەکتیکی</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {prediction.analysis}
                </p>
              </div>

              {/* Key Factors */}
              {prediction.keyFactors.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    هۆکارە سەرەکییەکان
                  </div>
                  <ul className="space-y-1.5">
                    {prediction.keyFactors.map((factor, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-200/80 dark:border-[#1d2b24]/80 px-3 py-2"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{factor}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center pt-1">
                پێشبینییەکان شیکاری ئەگەرین لەسەر بنەمای ئاماری ڕاستەقینەی خولەکان و بە زیرەکی دەستکرد ئامادە دەکرێن.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
