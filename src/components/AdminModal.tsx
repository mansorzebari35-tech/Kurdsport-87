import { Lock, LogOut, Plus, Radio, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { AdminChannelConfig, CoachQuote, HighlightItem, MatchItem, TickerItem } from '../types';

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  ticker: TickerItem[];
  quotes: CoachQuote[];
  highlights: HighlightItem[];
  matches: MatchItem[];
  onDataUpdated: () => Promise<void>;
}

type AdminSection = 'channels' | 'ticker' | 'quotes' | 'highlights';

export function AdminModal({
  open,
  onClose,
  ticker,
  quotes,
  highlights,
  matches,
  onDataUpdated,
}: AdminModalProps) {
  const [adminToken, setAdminToken] = useState<string>('');
  const [needsSetup, setNeedsSetup] = useState<boolean>(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [section, setSection] = useState<AdminSection>('channels');

  // Saved live streams list
  const [savedChannels, setSavedChannels] = useState<AdminChannelConfig[]>([]);

  // Form states
  const [newTicker, setNewTicker] = useState('');
  const [coachName, setCoachName] = useState('');
  const [clubName, setClubName] = useState('');
  const [quoteText, setQuoteText] = useState('');
  const [quoteContext, setQuoteContext] = useState('');
  const [selectedMatchId, setSelectedMatchId] = useState<number>(matches[0]?.id ?? 0);
  const [tvChannel, setTvChannel] = useState('وەرزشی عێراق');
  const [streamUrl, setStreamUrl] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [selectedHighlightId, setSelectedHighlightId] = useState(highlights[0]?.id ?? 'hl-1');
  const [highlightYoutubeUrl, setHighlightYoutubeUrl] = useState('');

  useEffect(() => {
    if (matches.length > 0 && !matches.some((m) => m.id === selectedMatchId)) {
      setSelectedMatchId(matches[0].id);
    }
  }, [matches, selectedMatchId]);

  const loadSavedChannels = useCallback(async (token: string) => {
    if (!token) return;
    try {
      const r = await fetch('/api/admin/channels', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) return;
      const d = (await r.json()) as { channels?: AdminChannelConfig[] };
      if (Array.isArray(d.channels)) setSavedChannels(d.channels);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setFeedback('');
    setAuthError('');
    setLoadingStatus(true);
    fetch('/api/admin/status', {
      headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
    })
      .then((r) => r.json())
      .then((data: { needsSetup: boolean; authenticated: boolean }) => {
        setNeedsSetup(data.needsSetup);
        if (!data.authenticated && adminToken) {
          setAdminToken('');
        } else if (data.authenticated && adminToken) {
          void loadSavedChannels(adminToken);
        }
      })
      .catch(() => setAuthError('هەڵە لە پەیوەندی بە سێرڤەرەوە'))
      .finally(() => setLoadingStatus(false));
  }, [open, adminToken, loadSavedChannels]);

  // Pre-fill form when switching selected match
  useEffect(() => {
    const existing = savedChannels.find((c) => c.matchId === selectedMatchId);
    const match = matches.find((m) => m.id === selectedMatchId);
    if (existing) {
      setTvChannel(existing.tvChannel || match?.tvChannel || 'وەرزشی عێراق');
      setStreamUrl(existing.streamUrl || '');
      setExternalUrl(existing.externalUrl || '');
    } else if (match) {
      setTvChannel(match.tvChannel || 'وەرزشی عێراق');
      setStreamUrl(match.streamUrl || '');
      setExternalUrl(match.externalUrl || '');
    }
  }, [selectedMatchId, savedChannels, matches]);

  if (!open) return null;

  const authedHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await resp.json()) as { token?: string; error?: string };
      if (!resp.ok || !data.token) {
        setAuthError(data.error || 'چوونە ژوورەوە سەرکەوتوو نەبوو');
        return;
      }
      setAdminToken(data.token);
      setNeedsSetup(false);
      setPassword('');
      void loadSavedChannels(data.token);
    } catch {
      setAuthError('پەیوەندی بە سێرڤەرەوە پچڕا');
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/logout', { method: 'POST', headers: authedHeaders }).catch(() => undefined);
    setAdminToken('');
    setSavedChannels([]);
  }

  async function addTicker(e: React.FormEvent) {
    e.preventDefault();
    if (!newTicker.trim()) return;
    const resp = await fetch('/api/admin/ticker', {
      method: 'POST',
      headers: authedHeaders,
      body: JSON.stringify({ text: newTicker.trim() }),
    });
    if (resp.ok) {
      setNewTicker('');
      setFeedback('هەواڵی نوێ بۆ شریتی خێرا زیادکرا');
      await onDataUpdated();
    }
  }

  async function deleteTicker(id: string) {
    const resp = await fetch(`/api/admin/ticker/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authedHeaders,
    });
    if (resp.ok) {
      setFeedback('هەواڵ سڕایەوە');
      await onDataUpdated();
    }
  }

  async function addQuote(e: React.FormEvent) {
    e.preventDefault();
    const resp = await fetch('/api/admin/quotes', {
      method: 'POST',
      headers: authedHeaders,
      body: JSON.stringify({ coachName, clubName, quote: quoteText, matchContext: quoteContext }),
    });
    if (resp.ok) {
      setCoachName('');
      setClubName('');
      setQuoteText('');
      setQuoteContext('');
      setFeedback('لێدوانی ڕاهێنەر پاشەکەوتکرا');
      await onDataUpdated();
    }
  }

  async function deleteQuote(id: string) {
    const resp = await fetch(`/api/admin/quotes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authedHeaders,
    });
    if (resp.ok) {
      setFeedback('لێدوان سڕایەوە');
      await onDataUpdated();
    }
  }

  async function saveChannel(e: React.FormEvent) {
    e.preventDefault();
    const targetMatch = matches.find((m) => m.id === Number(selectedMatchId));
    const matchLabel = targetMatch
      ? `${targetMatch.homeTeam.name} × ${targetMatch.awayTeam.name} (${targetMatch.leagueName})`
      : '';
    const resp = await fetch('/api/admin/channels', {
      method: 'POST',
      headers: authedHeaders,
      body: JSON.stringify({
        matchId: Number(selectedMatchId),
        tvChannel: tvChannel.trim() || 'پەخشی ڕاستەوخۆ',
        streamUrl: streamUrl.trim(),
        externalUrl: externalUrl.trim(),
        matchLabel,
      }),
    });
    const data = (await resp.json()) as { error?: string; channels?: AdminChannelConfig[] };
    if (resp.ok) {
      if (data.channels) setSavedChannels(data.channels);
      setFeedback('لینکی پەخشی ڕاستەوخۆ پاشەکەوتکرا و ئێستا لە یاریەکەدا دەکرێتەوە!');
      await onDataUpdated();
    } else {
      setFeedback(data.error || 'هەڵە لە پاشەکەوتکردن');
    }
  }

  async function deleteChannel(matchId: number) {
    const resp = await fetch(`/api/admin/channels/${matchId}`, {
      method: 'DELETE',
      headers: authedHeaders,
    });
    const data = (await resp.json()) as { channels?: AdminChannelConfig[] };
    if (resp.ok) {
      if (data.channels) setSavedChannels(data.channels);
      if (selectedMatchId === matchId) {
        setStreamUrl('');
        setExternalUrl('');
      }
      setFeedback('لینکی پەخشی یاریەکە سڕایەوە');
      await onDataUpdated();
    }
  }

  async function saveHighlight(e: React.FormEvent) {
    e.preventDefault();
    const resp = await fetch('/api/admin/highlights', {
      method: 'POST',
      headers: authedHeaders,
      body: JSON.stringify({ id: selectedHighlightId, youtubeUrl: highlightYoutubeUrl }),
    });
    const data = (await resp.json()) as { error?: string };
    if (resp.ok) {
      setHighlightYoutubeUrl('');
      setFeedback('لینکی یوتیوبی کورتکراوە نوێکرایەوە');
      await onDataUpdated();
    } else {
      setFeedback(data.error || 'هەڵە لە نوێکردنەوە');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-xl bg-white dark:bg-[#0f1613] border border-slate-200 dark:border-[#1f2d25] rounded-t-3xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-[#1c2821]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">پەنێڵی بەڕێوەبەر</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">دانانی پەخشی ڕاستەوخۆ، هەواڵ و لێدوانەکان</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {adminToken && (
              <button
                type="button"
                onClick={handleLogout}
                className="h-9 px-3 rounded-xl bg-rose-500/10 text-rose-500 text-xs font-bold flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>دەرچوون</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="داخستن"
              className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-[#19241e] flex items-center justify-center text-slate-600 dark:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {loadingStatus ? (
            <div className="py-10 text-center text-sm text-slate-500">چاوەڕوان بە...</div>
          ) : !adminToken ? (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {needsSetup
                  ? 'بۆ یەکەم جار وشەی نهێنی بەڕێوەبەر دیاری بکە بۆ پاراستنی پەنێڵی بەڕێوەبردن.'
                  : 'بۆ دانانی لینکی پەخشی یاریەکان، هەواڵە خێراکان و لێدوانەکان وشەی نهێنی بنووسە.'}
              </p>
              <input
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="وشەی نهێنی بەڕێوەبەر"
                className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
              {authError && <div className="text-xs font-semibold text-rose-500">{authError}</div>}
              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors"
              >
                {needsSetup ? 'تۆمارکردن و چوونە ژوورەوە' : 'چوونە ژوورەوە'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Admin Section Switcher */}
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#080c0a]">
                {[
                  { id: 'channels', label: 'پەخشی یاری' },
                  { id: 'ticker', label: 'هەواڵی خێرا' },
                  { id: 'quotes', label: 'لێدوانەکان' },
                  { id: 'highlights', label: 'یوتیوب' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setSection(tab.id as AdminSection);
                      setFeedback('');
                    }}
                    className={`py-2 px-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                      section === tab.id
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {feedback && (
                <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                  {feedback}
                </div>
              )}

              {section === 'channels' && (
                <div className="space-y-5">
                  <form onSubmit={saveChannel} className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        یاریەکە هەڵبژێرە
                      </label>
                      <select
                        value={selectedMatchId}
                        onChange={(e) => setSelectedMatchId(Number(e.target.value))}
                        className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs font-semibold text-slate-900 dark:text-white"
                      >
                        {matches.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.homeTeam.name} × {m.awayTeam.name} — {m.leagueName} ({m.status === 'live' ? 'زیندوو' : m.baghdadTime})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        لینکی پەخشی ڕاستەوخۆ (YouTube / m3u8 / mp4 / embed)
                      </label>
                      <input
                        type="url"
                        value={streamUrl}
                        onChange={(e) => setStreamUrl(e.target.value)}
                        dir="ltr"
                        placeholder="https://... (m3u8, mp4, YouTube Live, or embed link)"
                        className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          ناوی کەناڵ
                        </label>
                        <input
                          type="text"
                          required
                          value={tvChannel}
                          onChange={(e) => setTvChannel(e.target.value)}
                          placeholder="وەک: وەرزشی عێراق"
                          className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          لینکی یەدەگی دەرەکی (ئارەزوومەندانە)
                        </label>
                        <input
                          type="url"
                          value={externalUrl}
                          onChange={(e) => setExternalUrl(e.target.value)}
                          dir="ltr"
                          placeholder="https://..."
                          className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Radio className="w-4 h-4" />
                      <span>پاشەکەوتکردن و چالاککردنی پەخش</span>
                    </button>
                  </form>

                  {/* Saved Active Broadcasts List */}
                  <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-[#1c2821]">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      لینکە چالاکەکان ({savedChannels.length})
                    </div>
                    {savedChannels.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        هێشتا هیچ لینکێکی پەخش بۆ هیچ یاریەک دانەنراوە.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-[#19241e] rounded-xl border border-slate-200 dark:border-[#1f2d25] overflow-hidden">
                        {savedChannels.map((item) => (
                          <div
                            key={item.matchId}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-slate-50 dark:bg-[#080c0a] text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 dark:text-white truncate">
                                {item.matchLabel || `یاری #${item.matchId}`}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate" dir="ltr">
                                {item.tvChannel} · {item.streamUrl || item.externalUrl}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteChannel(item.matchId)}
                              aria-label="سڕینەوەی لینک"
                              className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {section === 'ticker' && (
                <div className="space-y-3">
                  <form onSubmit={addTicker} className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={newTicker}
                      onChange={(e) => setNewTicker(e.target.value)}
                      placeholder="هەواڵێکی نوێی گرنگ بنووسە..."
                      className="flex-1 h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      className="h-10 px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>زیادکردن</span>
                    </button>
                  </form>
                  <div className="space-y-2">
                    {ticker.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-200 dark:border-[#1c2821] text-xs">
                        <span className="text-slate-800 dark:text-slate-200">{item.text}</span>
                        <button type="button" onClick={() => deleteTicker(item.id)} className="text-rose-500 p-1 shrink-0">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section === 'quotes' && (
                <div className="space-y-3">
                  <form onSubmit={addQuote} className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={coachName}
                        onChange={(e) => setCoachName(e.target.value)}
                        placeholder="ناوی ڕاهێنەر"
                        className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={clubName}
                        onChange={(e) => setClubName(e.target.value)}
                        placeholder="یانە"
                        className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={quoteContext}
                      onChange={(e) => setQuoteContext(e.target.value)}
                      placeholder="بۆنەی لێدوان (وەک: دوای یاری)"
                      className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs"
                    />
                    <textarea
                      required
                      rows={3}
                      value={quoteText}
                      onChange={(e) => setQuoteText(e.target.value)}
                      placeholder="دەقی لێدوانەکە..."
                      className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs"
                    />
                    <button type="submit" className="w-full h-10 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                      پاشەکەوتکردنی لێدوان
                    </button>
                  </form>
                  <div className="space-y-2">
                    {quotes.map((q) => (
                      <div key={q.id} className="flex items-start justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-200 dark:border-[#1c2821] text-xs">
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{q.coachName} · {q.clubName}</div>
                          <div className="text-slate-600 dark:text-slate-400 mt-1">{q.quote}</div>
                        </div>
                        <button type="button" onClick={() => deleteQuote(q.id)} className="text-rose-500 p-1 shrink-0">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {section === 'highlights' && (
                <form onSubmit={saveHighlight} className="space-y-3">
                  <select
                    value={selectedHighlightId}
                    onChange={(e) => setSelectedHighlightId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs"
                  >
                    {highlights.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.title}
                      </option>
                    ))}
                  </select>
                  <input
                    type="url"
                    required
                    value={highlightYoutubeUrl}
                    onChange={(e) => setHighlightYoutubeUrl(e.target.value)}
                    placeholder="لینکی یوتیوب (https://www.youtube.com/watch?v=...)"
                    className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#080c0a] border border-slate-300 dark:border-[#1f2d25] text-xs"
                  />
                  <button type="submit" className="w-full h-10 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                    پاشەکەوتکردنی لینکی یوتیوب
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
