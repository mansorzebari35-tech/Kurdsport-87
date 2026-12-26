import { ChevronLeft, Loader2, Search, Shield, UserRound, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ClubSearchResult, PlayerSearchResult } from '../types';

interface ClubSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectClub: (clubId: number) => void;
  onSelectPlayer: (playerId: number) => void;
}

type SearchFilter = 'all' | 'players' | 'clubs';

const QUICK_PLAYERS: Array<{ id: number; name: string; club: string }> = [
  { id: 874, name: 'لیۆنێل مێسی', club: 'ئینتەر میامی' },
  { id: 817, name: 'کریستیانۆ ڕۆناڵدۆ', club: 'نەسر' },
  { id: 39820, name: 'کیلیان مباپێ', club: 'ڕیاڵ مەدرید' },
  { id: 131182, name: 'لامین یامال', club: 'بەرشەلۆنە' },
  { id: 65760, name: 'ئێرلینگ هالاند', club: 'مانچستەر سیتی' },
  { id: 1439, name: 'محەمەد سەڵاح', club: 'ترابزۆن سپۆر' },
];

const QUICK_CLUBS: Array<{ id: number; name: string; league: string }> = [
  { id: 8254, name: 'هەولێر', league: 'خولی عێراق' },
  { id: 132, name: 'بەرشەلۆنە', league: 'لالیگا' },
  { id: 131, name: 'ڕیاڵ مەدرید', league: 'لالیگا' },
  { id: 104, name: 'ئارسناڵ', league: 'پرێمەرلیگ' },
  { id: 5457, name: 'هیلال', league: 'خولی سعودی' },
  { id: 7549, name: 'نەسر', league: 'خولی سعودی' },
  { id: 945, name: 'گالاتاسارای', league: 'سوپەری تورکیا' },
  { id: 108, name: 'لیڤەرپوول', league: 'پرێمەرلیگ' },
  { id: 166, name: 'بایەرن میونشن', league: 'بوندێسلیگا' },
];

function PlayerRowAvatar({ photo, name }: { photo?: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-[#24362d] flex items-center justify-center overflow-hidden shrink-0">
      {photo && !failed ? (
        <img
          src={photo}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <UserRound className="w-5 h-5 text-slate-400" />
      )}
    </div>
  );
}

export function ClubSearchModal({
  open,
  onClose,
  onSelectClub,
  onSelectPlayer,
}: ClubSearchModalProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [clubs, setClubs] = useState<ClubSearchResult[]>([]);
  const [players, setPlayers] = useState<PlayerSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setClubs([]);
      setPlayers([]);
      setFilter('all');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setClubs([]);
      setPlayers([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const [clubResp, playerResp] = await Promise.all([
          fetch(`/api/clubs/search?q=${encodeURIComponent(trimmed)}`).then((r) => (r.ok ? r.json() : { clubs: [] })),
          fetch(`/api/players/search?q=${encodeURIComponent(trimmed)}`).then((r) => (r.ok ? r.json() : { players: [] })),
        ]);
        if (!cancelled) {
          setClubs((clubResp as { clubs?: ClubSearchResult[] }).clubs || []);
          setPlayers((playerResp as { players?: PlayerSearchResult[] }).players || []);
        }
      } catch {
        if (!cancelled) {
          setClubs([]);
          setPlayers([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, open]);

  if (!open) return null;

  const showPlayers = filter === 'all' || filter === 'players';
  const showClubs = filter === 'all' || filter === 'clubs';
  const visiblePlayers = showPlayers ? players : [];
  const visibleClubs = showClubs ? clubs : [];
  const hasAnyResult = visiblePlayers.length > 0 || visibleClubs.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/75 p-3 sm:pt-14"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="گەڕان بۆ یانە و یاریزان"
    >
      <div
        dir="rtl"
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#0d1410] border border-slate-200 dark:border-[#24362d] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-[#1d2b24]">
          <Search className="w-5 h-5 text-emerald-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="گەڕان بۆ یانە یان یاریزان (مێسی، ڕۆناڵدۆ، هەولێر، هیلال)..."
            className="flex-1 bg-transparent text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {loading && <Loader2 className="w-4 h-4 text-emerald-500 animate-spin shrink-0" />}
          <button
            type="button"
            onClick={onClose}
            aria-label="داخستن"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-300 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar when typing */}
        {query.trim().length >= 2 && (
          <div className="flex items-center gap-1 px-4 pt-2.5 pb-1">
            {[
              { id: 'all' as const, label: `هەمووان (${players.length + clubs.length})` },
              { id: 'players' as const, label: `یاریزانان (${players.length})` },
              { id: 'clubs' as const, label: `یانەکان (${clubs.length})` },
            ].map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#16211b]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Results Body */}
        <div className="max-h-[70vh] overflow-y-auto p-4 space-y-5">
          {query.trim().length < 2 ? (
            <>
              {/* Popular Players */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                    یاریزانە دیارەکان
                  </span>
                  <span className="text-[11px] text-slate-400">بە کوردی، عەرەبی یان ئینگلیزی</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {QUICK_PLAYERS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectPlayer(p.id)}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#111915] border border-slate-200 dark:border-[#1d2b24] hover:border-emerald-500/60 transition-colors text-right"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{p.name}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{p.club}</div>
                      </div>
                      <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Popular Clubs */}
              <div className="space-y-2.5">
                <span className="block text-xs font-extrabold text-slate-900 dark:text-white">
                  یانە بەناوبانگەکان
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {QUICK_CLUBS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectClub(c.id)}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#111915] border border-slate-200 dark:border-[#1d2b24] hover:border-emerald-500/60 transition-colors text-right"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{c.name}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{c.league}</div>
                      </div>
                      <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : loading && !hasAnyResult ? (
            <div className="py-10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
              لە گەڕاندایە بۆ یاریزانان و یانەکان...
            </div>
          ) : !hasAnyResult ? (
            <div className="py-10 text-center space-y-1.5">
              <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                هیچ ئەنجامێک نەدۆزرایەوە
              </div>
              <div className="text-[11px] text-slate-400">
                ناوی یاریزان یان یانەکە بە کوردی، عەرەبی یان ئینگلیزی بنووسە
              </div>
            </div>
          ) : (
            <>
              {/* Players Section */}
              {visiblePlayers.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                    یاریزانان ({visiblePlayers.length})
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-[#1a261f] rounded-xl border border-slate-200 dark:border-[#1d2b24] overflow-hidden">
                    {visiblePlayers.map((player) => (
                      <button
                        key={player.id}
                        type="button"
                        onClick={() => onSelectPlayer(player.id)}
                        className="w-full flex items-center gap-3 p-2.5 bg-white dark:bg-[#0f1613] hover:bg-slate-50 dark:hover:bg-[#141f19] transition-colors text-right"
                      >
                        <PlayerRowAvatar photo={player.photo} name={player.name} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {player.name}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {player.clubLogo && (
                              <img src={player.clubLogo} alt="" referrerPolicy="no-referrer" className="w-3.5 h-3.5 object-contain shrink-0" />
                            )}
                            <span className="truncate">
                              {[player.clubName, player.position, player.nationality].filter(Boolean).join(' · ') || 'یاریزانی تۆپی پێ'}
                            </span>
                          </div>
                        </div>
                        <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Clubs Section */}
              {visibleClubs.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    یانەکان ({visibleClubs.length})
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-[#1a261f] rounded-xl border border-slate-200 dark:border-[#1d2b24] overflow-hidden">
                    {visibleClubs.map((club) => (
                      <button
                        key={club.id}
                        type="button"
                        onClick={() => onSelectClub(club.id)}
                        className="w-full flex items-center gap-3 p-2.5 bg-white dark:bg-[#0f1613] hover:bg-slate-50 dark:hover:bg-[#141f19] transition-colors text-right"
                      >
                        <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-[#24362d] flex items-center justify-center overflow-hidden shrink-0">
                          {club.logo ? (
                            <img
                              src={club.logo}
                              alt={club.name}
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 object-contain"
                              loading="lazy"
                            />
                          ) : (
                            <Shield className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {club.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {club.leagueName || 'یانەی تۆپی پێ'}
                            {club.country ? ` · ${club.country}` : ''}
                          </div>
                        </div>
                        <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
