import { Calendar, CheckCircle2, Loader2, Shield, Star, Trophy, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ClubProfile, ClubSquadPlayer, MatchItem } from '../types';
import { getFastCache, setFastCache } from '../utils/fastCache';
import { TeamBadge } from './TeamBadge';

interface ClubProfileModalProps {
  clubId: number | null;
  onClose: () => void;
  onOpenMatchDetail: (match: MatchItem) => void;
  isFavoriteClub?: boolean;
  onToggleFavoriteClub?: (clubId: number, clubName: string) => void;
}

type ProfileTab = 'fixtures' | 'results' | 'squad';

const POS_LABELS: Record<ClubSquadPlayer['positionGroup'], string> = {
  gk: 'گۆڵپارێزان',
  def: 'بەرگریکاران',
  mid: 'ناوەڕاست',
  fwd: 'هێرشبەران',
};

function resultBadgeForTeam(match: MatchItem, clubId: number): { label: string; cls: string } {
  if (match.homeScore === null || match.awayScore === null) {
    return { label: '—', cls: 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300' };
  }
  const isHome = match.homeTeam.id === clubId;
  const gf = isHome ? match.homeScore : match.awayScore;
  const ga = isHome ? match.awayScore : match.homeScore;
  if (gf > ga) return { label: 'بردن', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' };
  if (gf < ga) return { label: 'دۆڕان', cls: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30' };
  return { label: 'یەکسان', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' };
}

export function ClubProfileModal({
  clubId,
  onClose,
  onOpenMatchDetail,
  isFavoriteClub = false,
  onToggleFavoriteClub,
}: ClubProfileModalProps) {
  const [profile, setProfile] = useState<ClubProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<ProfileTab>('fixtures');

  useEffect(() => {
    if (!clubId) {
      setProfile(null);
      setError(null);
      return;
    }
    let cancelled = false;
    const cacheKey = `club_profile:${clubId}`;
    const cached = getFastCache<ClubProfile>(cacheKey, 60_000);
    if (cached) {
      setProfile(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    setTab('fixtures');

    fetch(`/api/clubs/${clubId}`)
      .then(async (r) => {
        const data = (await r.json()) as { profile?: ClubProfile; error?: string };
        if (!r.ok || !data.profile) throw new Error(data.error || 'زانیاری ئەم یانەیە نەدۆزرایەوە.');
        return data.profile;
      })
      .then((p) => {
        setFastCache(cacheKey, p);
        if (!cancelled) setProfile(p);
      })
      .catch((err) => {
        if (!cancelled && !cached) setError(err instanceof Error ? err.message : 'هەڵەیەک ڕوویدا.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [clubId]);

  if (!clubId) return null;

  const groupedSquad = profile
    ? (['gk', 'def', 'mid', 'fwd'] as const).map((group) => ({
        group,
        title: POS_LABELS[group],
        players: profile.squad.filter((p) => p.positionGroup === group),
      })).filter((g) => g.players.length > 0)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75  p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        dir="rtl"
        className="w-full sm:max-w-2xl max-h-[92vh] rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0d1410] border border-slate-200 dark:border-[#24362d] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Club Header */}
        <div className="relative p-4 sm:p-5 border-b border-slate-200 dark:border-[#1d2b24] bg-gradient-to-l from-emerald-500/12 via-transparent to-transparent">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#24362d] flex items-center justify-center overflow-hidden shadow-sm shrink-0">
                {profile?.club.logo ? (
                  <img
                    src={profile.club.logo}
                    alt={profile.club.name}
                    className="w-10 h-10 object-contain"
                  />
                ) : (
                  <Shield className="w-7 h-7 text-slate-400" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
                  {profile?.club.name || 'بارکردنی زانیاری یانە...'}
                </h2>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                  {profile?.club.leagueName || 'یانەی تۆپی پێ'}
                  {profile?.club.country ? ` · ${profile.club.country}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onToggleFavoriteClub && profile && (
                <button
                  type="button"
                  onClick={() => onToggleFavoriteClub(profile.club.id, profile.club.name)}
                  aria-label={isFavoriteClub ? 'لابردن لە دڵخوازەکان' : 'زیادکردن بۆ دڵخوازەکان'}
                  title={isFavoriteClub ? 'لابردن لە دڵخوازەکان' : 'دڵخواز'}
                  className={`h-9 px-3 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    isFavoriteClub
                      ? 'bg-amber-400/20 border-amber-400 text-amber-600 dark:text-amber-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-[#24362d] text-slate-700 dark:text-slate-200 hover:border-amber-400'
                  }`}
                >
                  <Star className="w-3.5 h-3.5" fill={isFavoriteClub ? 'currentColor' : 'none'} />
                  <span className="hidden sm:inline">{isFavoriteClub ? 'دڵخوازە' : 'شوێنکەوتن'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="داخستن"
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* League Standing Strip */}
          {profile?.standing && (
            <div className="mt-4 grid grid-cols-5 gap-1.5 rounded-xl bg-slate-100/90 dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24] p-2.5 text-center">
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">ڕیزبەندی</div>
                <div className="text-sm font-extrabold text-emerald-500 tabular-nums">#{profile.standing.rank}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">یاری</div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">{profile.standing.played}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">ب / ی / د</div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums mt-0.5">
                  {profile.standing.win}/{profile.standing.draw}/{profile.standing.loss}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">جیاوازی</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                  {profile.standing.goalsDiff > 0 ? `+${profile.standing.goalsDiff}` : profile.standing.goalsDiff}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">خاڵ</div>
                <div className="text-sm font-extrabold text-emerald-500 tabular-nums">{profile.standing.points}</div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-2 border-b border-slate-200 dark:border-[#1d2b24] bg-slate-50 dark:bg-[#070b09]">
          <button
            type="button"
            onClick={() => setTab('fixtures')}
            className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'fixtures'
                ? 'bg-emerald-500 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>داهاتوو ({profile?.upcomingFixtures.length ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('results')}
            className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'results'
                ? 'bg-emerald-500 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>ئەنجامەکان ({profile?.recentResults.length ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('squad')}
            className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'squad'
                ? 'bg-emerald-500 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>پێکهاتە ({profile?.squad.length ?? 0})</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
          {loading ? (
            <div className="py-14 flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
              <span className="text-xs font-semibold">هێنانی زانیاری ڕاستەوخۆی یانە...</span>
            </div>
          ) : error ? (
            <div className="py-12 text-center text-xs font-bold text-rose-500">{error}</div>
          ) : profile && tab === 'fixtures' ? (
            profile.upcomingFixtures.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                هیچ یارییەکی داهاتوو تۆمار نەکراوە.
              </div>
            ) : (
              profile.upcomingFixtures.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenMatchDetail(m)}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24] hover:border-emerald-500/60 transition-colors text-right space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold truncate">{m.leagueName}</span>
                    <span className="tabular-nums font-bold text-emerald-500">{m.dateKey} · {m.baghdadTime}</span>
                  </div>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <TeamBadge team={m.homeTeam} size="sm" />
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{m.homeTeam.name}</span>
                    </div>
                    <span className="text-xs font-extrabold text-slate-400 px-2">VS</span>
                    <div className="flex items-center justify-end gap-2 min-w-0">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{m.awayTeam.name}</span>
                      <TeamBadge team={m.awayTeam} size="sm" />
                    </div>
                  </div>
                </button>
              ))
            )
          ) : profile && tab === 'results' ? (
            profile.recentResults.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                هیچ ئەنجامێکی پێشوو نییە.
              </div>
            ) : (
              profile.recentResults.map((m) => {
                const badge = resultBadgeForTeam(m, profile.club.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onOpenMatchDetail(m)}
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24] hover:border-emerald-500/60 transition-colors text-right space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400 font-semibold truncate">{m.leagueName}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 tabular-nums">{m.dateKey}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <TeamBadge team={m.homeTeam} size="sm" />
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{m.homeTeam.name}</span>
                      </div>
                      <div className="px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-slate-800 text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {m.homeScore ?? 0} - {m.awayScore ?? 0}
                      </div>
                      <div className="flex items-center justify-end gap-2 min-w-0">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{m.awayTeam.name}</span>
                        <TeamBadge team={m.awayTeam} size="sm" />
                      </div>
                    </div>
                  </button>
                );
              })
            )
          ) : profile && tab === 'squad' ? (
            groupedSquad.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                پێکهاتەی ئەم یانەیە بەردەست نییە.
              </div>
            ) : (
              groupedSquad.map((group) => (
                <div key={group.group} className="space-y-1.5">
                  <div className="flex items-center gap-1.5 px-1 text-xs font-extrabold text-emerald-500">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{group.title} ({group.players.length})</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {group.players.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-[#0f1613] border border-slate-200 dark:border-[#1d2b24]"
                      >
                        <div className="w-8 h-8 rounded-lg bg-slate-200/80 dark:bg-slate-800 flex items-center justify-center text-xs font-extrabold text-slate-800 dark:text-emerald-400 tabular-nums shrink-0">
                          {p.number > 0 ? p.number : '—'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{p.name}</div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {p.roleName || p.positionName}
                            {p.age > 0 ? ` · ${p.age} ساڵ` : ''}
                            {p.height > 0 ? ` · ${p.height} سم` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
