import { Activity, BarChart3, Check, Clapperboard, Copy, MapPin, PlayCircle, RefreshCw, Share2, Sparkles, Swords, Tv, Users, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocale } from '../contexts/LocaleContext';
import type { HighlightItem, MatchFullDetail, MatchItem } from '../types';
import { shareContent } from '../utils/kurdish';
import { H2HPanel } from './H2HPanel';
import { LiveStreamPlayer } from './LiveStreamPlayer';
import { MatchRecapPanel } from './MatchRecapPanel';
import { TacticalLineupPitch } from './TacticalLineupPitch';
import { TeamBadge } from './TeamBadge';

export type MatchDetailTab = 'recap' | 'stream' | 'events' | 'stats' | 'lineups' | 'h2h';

interface MatchDetailModalProps {
  match: MatchItem | null;
  highlights?: HighlightItem[];
  initialTab?: MatchDetailTab;
  onClose: () => void;
  onPredict: (match: MatchItem) => void;
  onOpenPlayerProfile?: (playerId: number) => void;
  onSelectClub?: (clubId: number) => void;
  onNotify?: (kind: 'info' | 'success', title: string, subtitle?: string) => void;
}

export function MatchDetailModal({
  match,
  highlights = [],
  initialTab,
  onClose,
  onPredict,
  onOpenPlayerProfile,
  onSelectClub,
  onNotify,
}: MatchDetailModalProps) {
  const { t } = useLocale();
  const [tab, setTab] = useState<MatchDetailTab>('events');
  const [detail, setDetail] = useState<MatchFullDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadDetail = useCallback(async (id: number, silent = false) => {
    if (!silent) setLoading(true);
    setErrorMsg(null);
    try {
      const r = await fetch(`/api/match/${id}${silent ? '' : '?refresh=1'}`);
      if (!r.ok) {
        if (!silent) setErrorMsg('نەتوانرا زانیاری ڕاستەوخۆی ئەم یارییە بهێنرێت.');
        return;
      }
      const j = (await r.json()) as { detail?: MatchFullDetail };
      if (j.detail) setDetail(j.detail);
    } catch {
      if (!silent) setErrorMsg('پەیوەندی لەگەڵ سێرڤەر پچڕا. دووبارە هەوڵ بدە.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!match) {
      setDetail(null);
      return;
    }
    if (initialTab) {
      setTab(initialTab);
    } else if (match.status === 'finished') {
      setTab('recap');
    } else if (match.streamUrl) {
      setTab('stream');
    } else {
      setTab('events');
    }
    void loadDetail(match.id, false);
    if (match.status !== 'live') return;
    const t = window.setInterval(() => void loadDetail(match.id, true), 8000);
    return () => window.clearInterval(t);
  }, [match, initialTab, loadDetail]);

  if (!match) return null;

  const homeScore = detail?.homeScore ?? match.homeScore;
  const awayScore = detail?.awayScore ?? match.awayScore;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="وردەکاری یاری"
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#1f2d25] shadow-2xl ks-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3.5 bg-white dark:bg-[#0f1613] border-b border-slate-200 dark:border-[#1c2821]">
          <div className="flex items-center gap-2.5 min-w-0">
            {match.leagueLogo && (
              <span className="w-7 h-7 rounded-full bg-[#0c1d15] ring-1 ring-emerald-500/30 dark:bg-white/15 dark:ring-white/15 flex items-center justify-center p-1 shrink-0">
                <img src={match.leagueLogo} alt="" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              </span>
            )}
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {match.leagueName}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {match.round}
                {(detail?.venue || match.stadium) ? ` · ${detail?.venue || match.stadium}` : ''}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void loadDetail(match.id, false)}
              aria-label={t('نوێکردنەوە', 'نووکرن')}
              className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-[#19241e] flex items-center justify-center text-slate-600 dark:text-slate-300"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => onPredict(match)}
              className="h-9 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('پێشبینی AI', 'پێشبینیا AI')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('داخستن', 'گرتن')}
              className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-[#19241e] flex items-center justify-center text-slate-500 dark:text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Clean Scoreboard */}
          <div
            className="rounded-2xl bg-slate-50/80 dark:bg-[#0b120e] border border-slate-200/80 dark:border-[#1c2821] px-4 py-4 space-y-3"
          >
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectClub?.(match.homeTeam.id)}
                disabled={!onSelectClub}
                className="flex flex-col items-center gap-2 min-w-0 text-center disabled:cursor-default hover:opacity-85 transition-opacity"
              >
                <TeamBadge team={match.homeTeam} size="lg" />
                <span className="text-sm font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-tight">
                  {match.homeTeam.name}
                </span>
              </button>

              <div className="text-center px-2 space-y-1">
                {homeScore !== null && awayScore !== null ? (
                  <div className="text-3xl sm:text-4xl font-extrabold tabular-nums text-slate-900 dark:text-white" dir="ltr">
                    {homeScore} - {awayScore}
                  </div>
                ) : (
                  <div className="text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {match.baghdadTime}
                  </div>
                )}
                <div
                  className={`text-xs font-bold tabular-nums ${
                    match.status === 'live' ? 'text-rose-500' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {detail?.gameTimeDisplay || (match.status === 'live' ? `زیندوو · ${match.statusLabel}` : match.statusLabel)}
                </div>
                {detail?.halftimeScore && (
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {t('نیوەی یەکەم:', 'نیڤا ئێکێ:')} <span dir="ltr">{detail.halftimeScore}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectClub?.(match.awayTeam.id)}
                disabled={!onSelectClub}
                className="flex flex-col items-center gap-2 min-w-0 text-center disabled:cursor-default hover:opacity-85 transition-opacity"
              >
                <TeamBadge team={match.awayTeam} size="lg" />
                <span className="text-sm font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-tight">
                  {match.awayTeam.name}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200/70 dark:border-[#18231c] text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                {(detail?.venue || match.stadium) && (
                  <span className="inline-flex items-center gap-1 min-w-0 truncate">
                    <MapPin className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span className="truncate">{detail?.venue || match.stadium}</span>
                    {detail?.venueCapacity ? (
                      <span className="tabular-nums opacity-75 shrink-0">
                        ({detail.venueCapacity.toLocaleString('en-US')})
                      </span>
                    ) : null}
                  </span>
                )}
                {match.tvChannel && (
                  <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold shrink-0">
                    <Tv className="w-3 h-3 shrink-0" />
                    <span>{match.tvChannel}</span>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    const scorePart =
                      homeScore !== null && awayScore !== null
                        ? `${homeScore} - ${awayScore}`
                        : `${match.baghdadTime}`;
                    const txt = `${match.leagueName}\n${match.homeTeam.name} ${scorePart} ${match.awayTeam.name}\n${detail?.gameTimeDisplay || match.statusLabel}`;
                    const res = await shareContent({
                      title: `${match.homeTeam.name} × ${match.awayTeam.name} | کورد سپۆرت`,
                      text: txt,
                    });
                    if (res === 'copied') {
                      onNotify?.('success', t('بەستەر کۆپی کرا', 'لینک هاتە کۆپیکرن'));
                    }
                  }}
                  className="h-7 px-2.5 rounded-lg bg-emerald-600/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold inline-flex items-center gap-1 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                >
                  <Share2 className="w-3 h-3" />
                  <span>{t('هاوبەشکردن', 'بەلاڤکرن')}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const scorePart =
                      homeScore !== null && awayScore !== null
                        ? `${homeScore} - ${awayScore}`
                        : `کاتژمێر ${match.baghdadTime}`;
                    const txt = `${match.leagueName}\n${match.homeTeam.name} ${scorePart} ${match.awayTeam.name}\n${detail?.gameTimeDisplay || match.statusLabel}${detail?.halftimeScore ? ` (نیوەی یەکەم: ${detail.halftimeScore})` : ''}\nکورد سپۆرت`;
                    try {
                      await navigator.clipboard.writeText(txt);
                      setCopied(true);
                      onNotify?.('success', t('ئەنجامی یاری کۆپی کرا', 'ئەنجامێ یاریێ هاتە کۆپیکرن'), `${match.homeTeam.name} × ${match.awayTeam.name}`);
                      window.setTimeout(() => setCopied(false), 1800);
                    } catch {
                      onNotify?.('info', t('نەتوانرا کۆپی بکرێت', 'نەهاتە کۆپیکرن'));
                    }
                  }}
                  className="h-7 px-2.5 rounded-lg bg-white dark:bg-[#141f19] border border-slate-200 dark:border-[#24362d] text-slate-700 dark:text-slate-200 font-bold inline-flex items-center gap-1 hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? t('کۆپی کرا', 'هاتە کۆپیکرن') : t('کۆپی', 'کۆپی')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Clean Underline Tabs */}
          <div className="flex items-center border-b border-slate-200 dark:border-[#1c2821] overflow-x-auto no-scrollbar">
            {[
              ...(match.status === 'finished'
                ? [{ id: 'recap' as const, label: t('کورتکراوە', 'کورتکراوە'), icon: Clapperboard }]
                : []),
              ...(match.streamUrl
                ? [{ id: 'stream' as const, label: t('پەخش', 'پەخش'), icon: PlayCircle }]
                : []),
              { id: 'events' as const, label: t('ڕووداوەکان', 'ڕووداو'), icon: Activity },
              { id: 'stats' as const, label: t('ئامار', 'ئامار'), icon: BarChart3 },
              { id: 'lineups' as const, label: t('پێکهاتە', 'پێکهاتە'), icon: Users },
              { id: 'h2h' as const, label: t('ڕووبەڕوو', 'ڕووبەڕوو'), icon: Swords },
            ].map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`relative flex-1 min-w-[78px] h-11 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    active
                      ? id === 'stream'
                        ? 'text-rose-500'
                        : id === 'recap'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                  {active && (
                    <span
                      className={`absolute bottom-0 inset-x-2.5 h-[2.5px] rounded-t-full ${
                        id === 'stream' ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {tab === 'recap' && (
            <MatchRecapPanel
              match={match}
              detail={detail}
              highlights={highlights}
              onOpenTab={(next) => setTab(next)}
              onOpenPlayerProfile={onOpenPlayerProfile}
            />
          )}

          {tab === 'stream' && match.streamUrl && (
            <div className="ks-panel-enter">
              <LiveStreamPlayer
                streamUrl={match.streamUrl}
                tvChannel={match.tvChannel}
                title={`${match.homeTeam.name} × ${match.awayTeam.name}`}
                externalFallbackUrl={match.externalUrl}
              />
            </div>
          )}

          {tab !== 'stream' && tab !== 'h2h' && tab !== 'recap' && errorMsg && !detail && (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs font-semibold text-rose-500">{errorMsg}</p>
              <button
                type="button"
                onClick={() => void loadDetail(match.id, false)}
                className="h-9 px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                {t('دووبارە هەوڵبدە', 'دووبارە هەول بدە')}
              </button>
            </div>
          )}

          {tab !== 'stream' && tab !== 'h2h' && tab !== 'recap' && loading && !detail && !errorMsg && (
            <div className="py-10 flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <RefreshCw className="w-4 h-4 text-emerald-500 animate-spin" />
              <span>{t('بارکردنی وردەکاری ڕاستەوخۆ...', 'بارکرنا هویرکاریێن ڕاستەوخۆ...')}</span>
            </div>
          )}

          {tab === 'h2h' && (
            <div className="ks-panel-enter">
              <H2HPanel
                gameId={match.id}
                homeTeam={match.homeTeam}
                awayTeam={match.awayTeam}
              />
            </div>
          )}

          {/* Events */}
          {detail && tab === 'events' && (
            <div>
              {detail.events.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-600 dark:text-slate-300">
                  {t('هێشتا هیچ ڕووداوێک بۆ ئەم یارییە تۆمار نەکراوە.', 'هێشتا چ ڕووداوەک بو ڤێ یاریێ نەهاتیە تۆمارکرن.')}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-[#19241e]">
                  {detail.events.map((ev) => (
                    <div
                      key={ev.id}
                      className={`flex items-center justify-between gap-3 py-3 text-xs ${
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
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {ev.playerName || ev.typeName}
                          </div>
                          {ev.extraPlayerName && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {ev.extraPlayerName}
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
          )}

          {/* Stats */}
          {detail && tab === 'stats' && (
            <div className="space-y-4">
              {detail.stats.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-600 dark:text-slate-300">
                  {t('ئاماری ڕاستەوخۆ بۆ ئەم یارییە لە ئێستادا بەردەست نییە.', 'ئامارا ڕاستەوخۆ بو ڤێ یاریێ نوکە بەردەست نینە.')}
                </div>
              ) : (
                detail.stats.map((st) => (
                  <div key={st.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="font-extrabold text-slate-900 dark:text-white">{st.homeValue}</span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{st.name}</span>
                      <span className="font-extrabold text-slate-900 dark:text-white">{st.awayValue}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-[#1a261f]">
                      <div className="bg-emerald-500" style={{ width: `${st.homePct}%` }} />
                      <div className="bg-amber-500" style={{ width: `${100 - st.homePct}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Tactical Lineups with Player Photos & 365Scores Ratings */}
          {detail && tab === 'lineups' && (
            <TacticalLineupPitch
              homeTeam={match.homeTeam}
              awayTeam={match.awayTeam}
              homeLineup={detail.homeLineup}
              awayLineup={detail.awayLineup}
              homeFormation={detail.homeFormation}
              awayFormation={detail.awayFormation}
              homeCoach={detail.homeCoach}
              awayCoach={detail.awayCoach}
              onOpenPlayerProfile={onOpenPlayerProfile}
            />
          )}
        </div>
      </div>
    </div>
  );
}
