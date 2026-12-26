import { ArrowLeftRight, Award, Search, Shield, Star, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '../contexts/LocaleContext';
import type { LeagueInfo, PlayerStat } from '../types';
import { getFastCache, setFastCache } from '../utils/fastCache';
import { translatePositionToKurdish } from '../utils/kurdish';

interface PlayersTabProps {
  leagues: LeagueInfo[];
  onOpenPlayerProfile?: (playerId: number) => void;
}

function isLightHex(hex?: string): boolean {
  if (!hex) return false;
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}

function PlayerAvatar({
  player,
  size = 'md',
}: {
  player: Pick<PlayerStat, 'name' | 'photo' | 'number' | 'teamColor'>;
  size?: 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const dims = size === 'lg' ? 'w-12 h-12 text-sm' : 'w-11 h-11 text-xs';
  const showPhoto = Boolean(player.photo) && !failed;
  const light = isLightHex(player.teamColor);
  const initials = player.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  if (showPhoto) {
    return (
      <div
        className={`${dims} rounded-full overflow-hidden shrink-0 bg-slate-200 dark:bg-[#1a261f] border border-slate-300/60 dark:border-white/15`}
      >
        <img
          src={player.photo}
          alt={player.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dims} rounded-full flex items-center justify-center font-extrabold shrink-0 border ${
        light ? 'border-slate-300' : 'border-white/15'
      }`}
      style={{
        backgroundColor: player.teamColor || '#10b981',
        color: light ? '#0f172a' : '#ffffff',
      }}
    >
      {player.number > 0 ? player.number : initials || '؟'}
    </div>
  );
}

export function PlayersTab({ leagues, onOpenPlayerProfile }: PlayersTabProps) {
  const { locale, t } = useLocale();
  const [subTab, setSubTab] = useState<'stats' | 'compare'>('stats');
  const [leagueId, setLeagueId] = useState<number>(0);
  const [players, setPlayers] = useState<PlayerStat[]>([]);
  const [allPlayers, setAllPlayers] = useState<PlayerStat[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'goals' | 'assists' | 'rating' | 'tackles'>('goals');
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerStat | null>(null);
  const [compareA, setCompareA] = useState<number>(0);
  const [compareB, setCompareB] = useState<number>(0);

  const filterLeagues = leagues.filter((l) => !l.isCup);

  useEffect(() => {
    const cachedAll = getFastCache<PlayerStat[]>('players_v2:0', 120_000);
    if (cachedAll && cachedAll.length > 0) {
      setAllPlayers(cachedAll);
      setCompareA(cachedAll[0].id);
      setCompareB(cachedAll[4]?.id ?? cachedAll[1]?.id ?? cachedAll[0].id);
    }
    fetch('/api/players?leagueId=0')
      .then((r) => r.json())
      .then((d: { players: PlayerStat[] }) => {
        const list = d.players || [];
        setFastCache('players_v2:0', list);
        setAllPlayers(list);
        if (list.length >= 2) {
          setCompareA((prev) => prev || list[0].id);
          setCompareB((prev) => prev || (list[4]?.id ?? list[1].id));
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const cacheKey = `players_v2:${leagueId}`;
    const cached = getFastCache<PlayerStat[]>(cacheKey, 120_000);
    if (cached) {
      setPlayers(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    fetch(`/api/players?leagueId=${leagueId}`)
      .then((r) => r.json())
      .then((d: { players: PlayerStat[] }) => {
        const list = d.players || [];
        setFastCache(cacheKey, list);
        if (!cancelled) setPlayers(list);
      })
      .catch(() => {
        if (!cancelled && !cached) setPlayers([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [leagueId]);

  const sortedPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = players.filter((p) => {
      if (sortBy === 'goals' && (p.goals || 0) < 1) return false;
      if (sortBy === 'assists' && (p.assists || 0) < 1) return false;
      if (sortBy === 'tackles' && (p.tackles || 0) < 1) return false;
      if (!q) return true;
      const kuPos = translatePositionToKurdish(p.position, locale);
      return `${p.name} ${p.teamName} ${p.position} ${kuPos}`.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      const diff = (b[sortBy] || 0) - (a[sortBy] || 0);
      if (diff !== 0) return diff;
      if (sortBy !== 'goals' && b.goals !== a.goals) return b.goals - a.goals;
      if (sortBy !== 'assists' && b.assists !== a.assists) return b.assists - a.assists;
      return (b.rating || 0) - (a.rating || 0);
    });
  }, [players, searchQuery, sortBy, locale]);

  const pA = allPlayers.find((p) => p.id === compareA) ?? allPlayers[0] ?? null;
  const pB = allPlayers.find((p) => p.id === compareB) ?? allPlayers[1] ?? null;

  const statLabels: Array<{ key: 'goals' | 'assists' | 'rating' | 'tackles'; label: string }> = [
    { key: 'goals', label: t('گۆڵکاران', 'گۆلکەر') },
    { key: 'assists', label: t('دروستکەری گۆڵ', 'دروستکەرێ گۆلێ') },
    { key: 'rating', label: t('نمرەی هەڵسەنگاندن', 'نمرەیا هەلسەنگاندنێ') },
    { key: 'tackles', label: t('بڕینی تۆپ', 'بڕینا تەپێ') },
  ];

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24]">
        <button
          type="button"
          onClick={() => setSubTab('stats')}
          className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
            subTab === 'stats'
              ? 'bg-emerald-500 text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {t('ڕیزبەندی ئامارەکان', 'ڕێزبەندیا ئاماران')}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('compare')}
          className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            subTab === 'compare'
              ? 'bg-emerald-500 text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          <span>{t('بەراوردی یاریزانان', 'بەراوردیا یاریزانان')}</span>
        </button>
      </div>

      {/* Header Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {t('ئاماری یاریزانان', 'ئامارێن یاریزانان')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('تەنها یاریزانانی خاوەن ئاماری تۆمارکراو نیشان دەدرێن', 'بتنێ یاریزانێن خۆدان ئامارا تۆمارکری دهێنە نیشاندان')}
          </p>
        </div>
      </div>

      {subTab === 'stats' ? (
        <>
          {/* League Pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setLeagueId(0)}
              className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
                leagueId === 0
                  ? 'bg-emerald-500 text-white border-emerald-500'
                  : 'bg-white dark:bg-[#0f1613] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#24362d]'
              }`}
            >
              {t('هەموو خولەکان', 'هەمی خول')}
            </button>
            {filterLeagues.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLeagueId(l.id)}
                className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
                  leagueId === l.id
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-white dark:bg-[#0f1613] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#24362d]'
                }`}
              >
                {l.shortName}
              </button>
            ))}
          </div>

          {/* Search & Metric Sort */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('گەڕان بۆ یاریزان یان یانە...', 'گەڕیان بو یاریزان یان یانە...')}
                className="w-full h-10 pr-10 pl-4 rounded-xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#24362d] text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {statLabels.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setSortBy(s.key)}
                  className={`shrink-0 h-10 px-3 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap ${
                    sortBy === s.key
                      ? 'bg-slate-900 text-white dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
                      : 'bg-white dark:bg-[#0f1613] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#1d2b24]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Player List */}
          {loading ? (
            <div className="rounded-2xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24] p-10 text-center text-sm text-slate-600 dark:text-slate-300">
              {t('چاوەڕوان بە...', 'چاڤەڕێ بە...')}
            </div>
          ) : sortedPlayers.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24] p-10 text-center space-y-2">
              <Award className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {t('ئاماری یاریزانان بۆ ئەم خولە لە ئێستادا بەردەست نییە', 'ئامارێن یاریزانان بو ڤێ خولێ نوکە بەردەست نینن')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sortedPlayers.map((player, index) => (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => setSelectedPlayer(player)}
                  className="text-right rounded-2xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24] hover:border-emerald-500/60 p-4 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center text-xs font-extrabold tabular-nums text-slate-400">
                      {index + 1}
                    </span>
                    <PlayerAvatar player={player} size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {player.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {player.teamName} · {translatePositionToKurdish(player.position, locale)}
                      </div>
                    </div>
                  </div>

                  <div className="text-left shrink-0">
                    <div className="text-xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {sortBy === 'rating' ? player.rating.toFixed(1) : player[sortBy]}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {sortBy === 'goals'
                        ? t('گۆڵ', 'گۆل')
                        : sortBy === 'assists'
                          ? t('ئاسیست', 'ئاسیست')
                          : sortBy === 'rating'
                            ? t('نمرە', 'نمرە')
                            : t('بڕینی تۆپ', 'بڕینا تەپێ')}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Interactive Player vs Player Comparison Tool */
        <div className="rounded-2xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24] p-4 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={compareA}
              onChange={(e) => setCompareA(Number(e.target.value))}
              className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-300 dark:border-[#24362d] text-sm font-bold text-slate-900 dark:text-white"
            >
              {allPlayers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.teamName})
                </option>
              ))}
            </select>
            <select
              value={compareB}
              onChange={(e) => setCompareB(Number(e.target.value))}
              className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-300 dark:border-[#24362d] text-sm font-bold text-slate-900 dark:text-white"
            >
              {allPlayers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.teamName})
                </option>
              ))}
            </select>
          </div>

          {pA && pB && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-center pb-3 border-b border-slate-200 dark:border-[#1d2b24]">
                <div className="flex flex-col items-center gap-1.5">
                  <PlayerAvatar player={pA} size="lg" />
                  <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">{pA.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{pA.teamName} · {translatePositionToKurdish(pA.position, locale)}</div>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <PlayerAvatar player={pB} size="lg" />
                  <div className="text-base font-extrabold text-amber-600 dark:text-amber-400">{pB.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{pB.teamName} · {translatePositionToKurdish(pB.position, locale)}</div>
                </div>
              </div>

              {[
                { label: t('گۆڵ', 'گۆل'), a: pA.goals, b: pB.goals },
                { label: t('ئاسیست', 'ئاسیست'), a: pA.assists, b: pB.assists },
                { label: t('نمرەی هەڵسەنگاندن', 'نمرەیا هەلسەنگاندنێ'), a: pA.rating, b: pB.rating },
                { label: t('پاسی یەکلاکەرەوە', 'پاسا ئێکلاکەر'), a: pA.keyPasses, b: pB.keyPasses },
                { label: t('لێدان بۆ ناو گۆڵ', 'لێدان بو ناڤ گۆلێ'), a: pA.shotsOnTarget, b: pB.shotsOnTarget },
                { label: t('بڕینی تۆپ', 'بڕینا تەپێ'), a: pA.tackles, b: pB.tackles },
                { label: t('یارییەکان', 'یاری'), a: pA.appearances, b: pB.appearances },
              ].map((row) => {
                const total = Math.max(0.1, row.a + row.b);
                const pctA = Math.round((row.a / total) * 100);
                const pctB = 100 - pctA;
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="tabular-nums text-emerald-600 dark:text-emerald-400">{row.a}</span>
                      <span className="text-slate-600 dark:text-slate-300">{row.label}</span>
                      <span className="tabular-nums text-amber-600 dark:text-amber-400">{row.b}</span>
                    </div>
                    <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-100 dark:bg-[#070b09]">
                      <div className="bg-emerald-500 transition-all duration-300" style={{ width: `${pctA}%` }} />
                      <div className="bg-amber-500 transition-all duration-300" style={{ width: `${pctB}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Player Full Stats & History Modal */}
      {selectedPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70  p-0 sm:p-4"
          onClick={() => setSelectedPlayer(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#24362d] rounded-t-3xl sm:rounded-2xl max-h-[88vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-[#1d2b24]">
              <div className="flex items-center gap-3">
                <PlayerAvatar player={selectedPlayer} size="lg" />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {selectedPlayer.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedPlayer.teamName} · {translatePositionToKurdish(selectedPlayer.position, locale)} · {selectedPlayer.nationality}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayer(null)}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                {[
                  { label: t('گۆڵ', 'گۆل'), value: selectedPlayer.goals },
                  { label: t('ئاسیست', 'ئاسیست'), value: selectedPlayer.assists },
                  { label: t('نمرە', 'نمرە'), value: selectedPlayer.rating.toFixed(1) },
                  { label: t('یاری', 'یاری'), value: selectedPlayer.appearances },
                  { label: t('بڕینی تۆپ', 'بڕینا تەپێ'), value: selectedPlayer.tackles },
                  { label: t('پاسی یەکلاکەرەوە', 'پاسا ئێکلاکەر'), value: selectedPlayer.keyPasses },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24] p-3"
                  >
                    <div className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {stat.value}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-xs px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070b09] border border-slate-200 dark:border-[#1d2b24]">
                <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <Star className="w-3.5 h-3.5 text-amber-400" />
                  {t('کارتی زەرد:', 'کارتا زەر:')} <strong className="tabular-nums">{selectedPlayer.yellowCards}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <Shield className="w-3.5 h-3.5 text-rose-500" />
                  {t('کارتی سوور:', 'کارتا سۆر:')} <strong className="tabular-nums">{selectedPlayer.redCards}</strong>
                </span>
                <span className="text-slate-700 dark:text-slate-200">
                  {t('تەمەن:', 'ژیی:')} <strong className="tabular-nums">{selectedPlayer.age}</strong>
                </span>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">{t('مێژووی وەرزەکان', 'دیرۆکا وەرزان')}</h4>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-[#1d2b24] overflow-hidden bg-slate-50 dark:bg-[#070b09]">
                  {selectedPlayer.history.map((h, i) => (
                    <div key={i} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">{h.season}</span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span className="text-slate-600 dark:text-slate-300">{h.club}</span>
                      </div>
                      <div className="tabular-nums text-slate-600 dark:text-slate-300">
                        {h.apps} {t('یاری', 'یاری')} · {h.goals} {t('گۆڵ', 'گۆل')} · {h.assists} {t('ئاسیست', 'ئاسیست')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {onOpenPlayerProfile && selectedPlayer.id > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedPlayer.id;
                    setSelectedPlayer(null);
                    onOpenPlayerProfile(id);
                  }}
                  className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition-colors"
                >
                  {t('پرۆفایلی تەواو و دواین یارییەکان (365Scores)', 'پڕۆفایلا تمام و دوماهیک یاری (365Scores)')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
