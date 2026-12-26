import { Award, Calendar, RefreshCw, Shield, Trophy, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PlayerProfile } from '../types';
import { TeamBadge } from './TeamBadge';

interface PlayerProfileModalProps {
  playerId: number | null;
  onClose: () => void;
  onSelectClub?: (clubId: number) => void;
  onOpenMatchById?: (matchId: number) => void;
}

type PlayerTab = 'stats' | 'matches' | 'trophies';

function ratingBadgeClass(raw: string): string {
  const n = parseFloat(raw);
  if (!Number.isFinite(n) || n <= 0) return 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300';
  if (n >= 8.0) return 'bg-sky-500 text-white';
  if (n >= 7.0) return 'bg-emerald-500 text-white';
  if (n >= 6.5) return 'bg-lime-500 text-slate-950';
  if (n >= 6.0) return 'bg-amber-400 text-slate-950';
  return 'bg-rose-500 text-white';
}

export function PlayerProfileModal({
  playerId,
  onClose,
  onSelectClub,
}: PlayerProfileModalProps) {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tab, setTab] = useState<PlayerTab>('stats');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (!playerId) {
      setProfile(null);
      setErrorMsg(null);
      return;
    }
    let cancelled = false;
    setTab('stats');
    setImgFailed(false);
    setLoading(true);
    setErrorMsg(null);

    fetch(`/api/players/${playerId}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return (await r.json()) as { profile?: PlayerProfile };
      })
      .then((d) => {
        if (!cancelled) {
          if (d.profile) setProfile(d.profile);
          else setErrorMsg('زانیاری ئەم یاریزانە نەدۆزرایەوە.');
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg('نەتوانرا زانیاری یاریزان بهێنرێت.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [playerId]);

  if (!playerId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="پرۆفایلی یاریزان"
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0d1410] border border-slate-200 dark:border-[#1f2d25] shadow-2xl"
      >
        {/* Sticky Top Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3.5 bg-white dark:bg-[#0d1410] border-b border-slate-200 dark:border-[#1c2821]">
          <span className="text-sm font-extrabold text-slate-900 dark:text-white">پرۆفایلی یاریزان</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="داخستن"
            className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-[#19241e] flex items-center justify-center text-slate-500 dark:text-slate-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
              <RefreshCw className="w-5 h-5 text-emerald-500 animate-spin" />
              <span>بارکردنی زانیاری یاریزان...</span>
            </div>
          ) : errorMsg || !profile ? (
            <div className="py-14 text-center space-y-2">
              <UserRound className="w-9 h-9 text-slate-400 mx-auto" />
              <p className="text-xs font-bold text-rose-500">{errorMsg || 'یاریزان نەدۆزرایەوە.'}</p>
            </div>
          ) : (
            <>
              {/* Hero Profile Header */}
              <div className="flex items-center gap-4">
                <div
                  className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 dark:bg-[#141f19] border-2 shrink-0 flex items-center justify-center"
                  style={{ borderColor: profile.club?.primaryColor || '#10b981' }}
                >
                  {profile.photo && !imgFailed ? (
                    <img
                      src={profile.photo}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <UserRound className="w-9 h-9 text-slate-400" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
                      {profile.name}
                    </h2>
                    {profile.jerseyNumber > 0 && (
                      <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        #{profile.jerseyNumber}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>{profile.position}</span>
                    {profile.age > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{profile.age} ساڵ</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{profile.nationality}</span>
                  </div>

                  {profile.club && (
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectClub && profile.club) {
                          onClose();
                          onSelectClub(profile.club.id);
                        }
                      }}
                      className="mt-1 inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                    >
                      {profile.club.logo ? (
                        <img
                          src={profile.club.logo}
                          alt={profile.club.name}
                          referrerPolicy="no-referrer"
                          className="w-4 h-4 object-contain"
                        />
                      ) : (
                        <Shield className="w-3.5 h-3.5 text-emerald-500" />
                      )}
                      <span>{profile.club.name}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Bio Strip */}
              {profile.bioStats.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-3 border-y border-slate-200 dark:border-[#1c2821]">
                  {profile.bioStats.slice(0, 6).map((b, i) => (
                    <div key={`${b.label}-${i}`} className="space-y-0.5">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{b.label}</div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">{b.value}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Clean Underline Tabs */}
              <div className="flex items-center border-b border-slate-200 dark:border-[#1c2821]">
                {[
                  { id: 'stats' as const, label: 'ئامار', icon: Award },
                  { id: 'matches' as const, label: 'دواین یارییەکان', icon: Calendar },
                  { id: 'trophies' as const, label: 'نازناوەکان', icon: Trophy },
                ].map(({ id, label, icon: Icon }) => {
                  const active = tab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      className={`relative flex-1 h-11 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        active
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                      {active && (
                        <span className="absolute bottom-0 inset-x-3 h-[2.5px] bg-emerald-500 rounded-t-full" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Season Stats */}
              {tab === 'stats' && (
                <div className="space-y-3">
                  {profile.highlightStats.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      ئاماری ئەم وەرزە بۆ ئەم یاریزانە بەردەست نییە.
                    </p>
                  ) : (
                    profile.highlightStats.map((st, idx) => (
                      <div
                        key={`${st.competitionName}-${idx}`}
                        className="rounded-xl bg-slate-50 dark:bg-[#111915] border border-slate-200 dark:border-[#1d2b24] p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            {st.competitionName}
                          </span>
                          {st.rating && st.rating !== '0' && st.rating !== '-' && (
                            <span className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold tabular-nums ${ratingBadgeClass(st.rating)}`}>
                              {st.rating}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-4 gap-2 text-center">
                          {[
                            { label: 'یاری', value: st.appearances },
                            { label: 'گۆڵ', value: st.goals },
                            { label: 'ئەسیست', value: st.assists },
                            { label: 'خولەک', value: st.minutes },
                          ].map((cell) => (
                            <div key={cell.label}>
                              <div className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                                {cell.value || '0'}
                              </div>
                              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">{cell.label}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Recent Matches */}
              {tab === 'matches' && (
                <div>
                  {profile.recentMatches.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      هیچ یارییەکی نزیک تۆمار نەکراوە.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-[#19241e]">
                      {profile.recentMatches.map((m) => (
                        <div key={m.gameId} className="py-3 space-y-1">
                          <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400">
                            <span className="truncate">{m.leagueName}</span>
                            <span className="tabular-nums shrink-0">{m.dateKey}</span>
                          </div>
                          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-xs">
                            <div className="flex items-center justify-end gap-2 min-w-0">
                              <span className="font-bold text-slate-900 dark:text-white truncate">{m.homeTeam.name}</span>
                              <TeamBadge team={m.homeTeam} size="sm" />
                            </div>
                            <span className="font-extrabold tabular-nums text-slate-900 dark:text-white px-2" dir="ltr">
                              {m.homeScore !== null && m.awayScore !== null ? `${m.homeScore} - ${m.awayScore}` : m.baghdadTime}
                            </span>
                            <div className="flex items-center gap-2 min-w-0">
                              <TeamBadge team={m.awayTeam} size="sm" />
                              <span className="font-bold text-slate-900 dark:text-white truncate">{m.awayTeam.name}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Trophies */}
              {tab === 'trophies' && (
                <div>
                  {profile.trophies.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                      هیچ نازناوێک تۆمار نەکراوە.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-[#19241e]">
                      {profile.trophies.map((t, i) => (
                        <div key={`${t.name}-${i}`} className="flex items-center justify-between py-2.5 text-xs">
                          <span className="font-semibold text-slate-900 dark:text-white truncate">{t.name}</span>
                          <span className="font-extrabold text-amber-500 tabular-nums shrink-0">×{t.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
