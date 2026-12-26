import { AlertCircle, ArrowUp, BarChart2, Info, RefreshCw, Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { AdminModal } from './components/AdminModal';
import { AnalyticsModal } from './components/AnalyticsModal';
import { AuthModal } from './components/AuthModal';
import { BottomNav } from './components/BottomNav';
import { ClubProfileModal } from './components/ClubProfileModal';
import { ClubSearchModal } from './components/ClubSearchModal';
import { Header } from './components/Header';
import { HighlightsTab } from './components/HighlightsTab';
import { LiveTrackerTab } from './components/LiveTrackerTab';
import { MatchDetailModal, type MatchDetailTab } from './components/MatchDetailModal';
import { MatchesTab } from './components/MatchesTab';
import { NewsTab } from './components/NewsTab';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { PlayersTab } from './components/PlayersTab';
import { PredictionModal } from './components/PredictionModal';
import { StandingsTab } from './components/StandingsTab';
import { ToastHost, type ToastItem } from './components/ToastHost';
import { useLocale } from './contexts/LocaleContext';
import type {
  AnalyticsSnapshot,
  CoachQuote,
  HighlightItem,
  LeagueInfo,
  MatchItem,
  NewsArticle,
  TabId,
  TickerItem,
} from './types';
import { getBaghdadDateKeyClient, getFastCache, setFastCache } from './utils/fastCache';
import {
  type AlertMode,
  getOrCreateVisitorSessionId,
  isMobileViewport,
  loadAlertMode,
  loadFavoriteClubs,
  loadFavorites,
  saveAlertMode,
  saveFavoriteClubs,
  saveFavorites,
} from './utils/kurdish';
import { playGoalSound } from './utils/sound';

export default function App() {
  const { t } = useLocale();
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('kurdsport_theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  const [todayDate, setTodayDate] = useState<string>(() => getBaghdadDateKeyClient(0));
  const [yesterdayDate, setYesterdayDate] = useState<string>(() => getBaghdadDateKeyClient(-1));
  const [tomorrowDate, setTomorrowDate] = useState<string>(() => getBaghdadDateKeyClient(1));
  const [selectedDate, setSelectedDate] = useState<string>(() => getBaghdadDateKeyClient(0));

  const [activeTab, setActiveTab] = useState<TabId>('matches');
  const [newsInitialView, setNewsInitialView] = useState<'news' | 'quotes'>('news');
  const [selectedLiveMatchId, setSelectedLiveMatchId] = useState<number | null>(null);

  const [leagues, setLeagues] = useState<LeagueInfo[]>([]);
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [ticker, setTicker] = useState<TickerItem[]>([]);
  const [quotes, setQuotes] = useState<CoachQuote[]>([]);
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot | null>(null);
  const [liveCount, setLiveCount] = useState<number>(0);

  const [favorites, setFavorites] = useState<number[]>(() => loadFavorites());
  const [favoriteClubs, setFavoriteClubs] = useState<number[]>(() => loadFavoriteClubs());
  const [alertMode, setAlertMode] = useState<AlertMode>(() => loadAlertMode());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [loadingNews, setLoadingNews] = useState(false);
  const [initialBootDone, setInitialBootDone] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedClubId, setSelectedClubId] = useState<number | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [predictMatch, setPredictMatch] = useState<MatchItem | null>(null);
  const [detailMatch, setDetailMatch] = useState<MatchItem | null>(null);
  const [detailInitialTab, setDetailInitialTab] = useState<MatchDetailTab | undefined>(undefined);

  const activeDateRef = useRef(selectedDate);
  activeDateRef.current = selectedDate;
  const prevScoresRef = useRef<Map<number, { h: number; a: number }>>(new Map());
  const matchesRef = useRef<MatchItem[]>(matches);
  matchesRef.current = matches;

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (item: Omit<ToastItem, 'id'>) => {
      const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ ...item, id }, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, item.kind === 'goal' ? 6500 : 3200);
    },
    [],
  );

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem('kurdsport_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  const fetchBootstrap = useCallback(async () => {
    try {
      const resp = await fetch('/api/bootstrap');
      if (!resp.ok) return;
      const data = await resp.json();
      if (data.leagues?.length) setLeagues(data.leagues);
      if (data.ticker?.length) setTicker(data.ticker);
      if (data.quotes?.length) setQuotes(data.quotes);
      if (data.highlights?.length) setHighlights(data.highlights);
      setLiveCount(data.liveCount ?? 0);
      if (data.todayDate) setTodayDate(data.todayDate);
      if (data.yesterdayDate) setYesterdayDate(data.yesterdayDate);
      if (data.tomorrowDate) setTomorrowDate(data.tomorrowDate);
      if (data.analytics) setAnalytics(data.analytics);
      setConnectionError(null);
    } catch {
      setConnectionError('پەیوەندی لەگەڵ سێرڤەر کێشەی هەیە. دووبارە هەوڵ دەدرێتەوە...');
    }
  }, []);

  const fetchMatches = useCallback(
    async (dateKey: string, opts?: { refresh?: boolean; silent?: boolean }) => {
      const cacheKey = `matches:${dateKey}`;
      let hadCache = false;
      if (!opts?.refresh) {
        const cached = getFastCache<{ matches: MatchItem[]; liveCount: number }>(cacheKey, 25_000);
        if (cached && activeDateRef.current === dateKey) {
          hadCache = true;
          const strictCached =
            dateKey && dateKey !== 'all'
              ? cached.matches.filter((m) => m.dateKey === dateKey)
              : cached.matches;
          setMatches(strictCached);
          if (dateKey === 'all' || dateKey === todayDate) setLiveCount(cached.liveCount);
        } else if (!opts?.silent && activeDateRef.current === dateKey) {
          setMatches([]);
        }
      }

      if (!opts?.silent && !hadCache) setLoadingMatches(true);
      try {
        const q = new URLSearchParams();
        if (dateKey) q.set('date', dateKey);
        if (opts?.refresh) q.set('refresh', '1');
        const resp = await fetch(`/api/matches?${q.toString()}`);
        if (!resp.ok) {
          if (!opts?.silent) setConnectionError('نەتوانرا یارییەکان نوێ بکرێنەوە. تکایە دووبارە هەوڵ بدە.');
          return;
        }
        const data = (await resp.json()) as {
          matches: MatchItem[];
          leagues?: LeagueInfo[];
          liveCount: number;
        };
        const rawMatches = data.matches || [];
        const strictMatches =
          dateKey && dateKey !== 'all'
            ? rawMatches.filter((m) => m.dateKey === dateKey)
            : rawMatches;
        setConnectionError(null);
        setFastCache(cacheKey, {
          matches: strictMatches,
          liveCount: data.liveCount ?? 0,
        });
        if (activeDateRef.current === dateKey) {
          setMatches(strictMatches);
        }
        if (data.leagues && data.leagues.length > 0) setLeagues(data.leagues);
        if (dateKey === 'all' || dateKey === todayDate) {
          setLiveCount(data.liveCount ?? 0);
        }
      } catch {
        if (!opts?.silent) setConnectionError('پەیوەندی لەگەڵ سێرڤەر پچڕا. تکایە دووبارە هەوڵ بدە.');
      } finally {
        if (!opts?.silent) setLoadingMatches(false);
        setInitialBootDone(true);
      }
    },
    [todayDate],
  );

  const fetchNews = useCallback(async (refresh = false, silent = false) => {
    if (!refresh) {
      const cached = getFastCache<NewsArticle[]>('news', 60_000);
      if (cached) setArticles(cached);
    }
    if (!silent) setLoadingNews(true);
    try {
      const resp = await fetch(`/api/news${refresh ? '?refresh=1' : ''}`);
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        articles: NewsArticle[];
        quotes: CoachQuote[];
        highlights: HighlightItem[];
      };
      if (data.articles?.length) {
        setFastCache('news', data.articles);
        setArticles(data.articles);
      }
      if (data.quotes) setQuotes(data.quotes);
      if (data.highlights) setHighlights(data.highlights);
    } catch {
      // keep existing articles visible
    } finally {
      if (!silent) setLoadingNews(false);
    }
  }, []);

  const fetchAnalytics = useCallback(async () => {
    try {
      const resp = await fetch('/api/analytics');
      if (!resp.ok) return;
      const data = (await resp.json()) as { analytics: AnalyticsSnapshot };
      setAnalytics(data.analytics);
    } catch {
      // ignore
    }
  }, []);

  // Parallel frame-1 startup
  useEffect(() => {
    void fetchBootstrap();
    void fetchMatches(todayDate, { silent: false });
    const newsTimer = window.setTimeout(() => void fetchNews(false, true), 120);

    const sessionId = getOrCreateVisitorSessionId();
    fetch('/api/analytics/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, isMobile: isMobileViewport() }),
    })
      .then((r) => r.json())
      .then((d: { analytics?: AnalyticsSnapshot }) => {
        if (d.analytics) setAnalytics(d.analytics);
      })
      .catch(() => undefined);

    // Failsafe so splash screen never lingers even on slow networks
    const bootGuard = window.setTimeout(() => setInitialBootDone(true), 3200);

    return () => {
      window.clearTimeout(newsTimer);
      window.clearTimeout(bootGuard);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Silent real-time match polling (every 7s in Live Tracker, 15s elsewhere)
  useEffect(() => {
    const intervalMs = activeTab === 'live' ? 7000 : 15000;
    const timer = window.setInterval(() => {
      void fetchMatches(activeDateRef.current || todayDate || 'all', { silent: true });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [activeTab, todayDate, fetchMatches]);

  // Automatic background news polling every 5 minutes so fresh 365Scores news arrives seamlessly
  useEffect(() => {
    const timer = window.setInterval(() => {
      void fetchNews(false, true);
    }, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [fetchNews]);

  // Show subtle scroll-to-top button after scrolling down
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function handleSelectTab(tab: TabId) {
    if (tab === 'news') {
      setNewsInitialView('news');
      void fetchNews(false, true);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectDate(dateKey: string) {
    setSelectedDate(dateKey);
    activeDateRef.current = dateKey;
    void fetchMatches(dateKey, { silent: false });
  }

  // Live goal alert detector across polls
  useEffect(() => {
    const prevMap = prevScoresRef.current;
    for (const m of matches) {
      if (m.status !== 'live' && m.status !== 'finished') continue;
      const h = m.homeScore ?? 0;
      const a = m.awayScore ?? 0;
      const prev = prevMap.get(m.id);
      if (prev && (h > prev.h || a > prev.a) && alertMode === 'favorites') {
        const isWatched =
          favorites.includes(m.id) ||
          favoriteClubs.includes(m.homeTeam.id) ||
          favoriteClubs.includes(m.awayTeam.id);
        if (isWatched) {
          const scorerSide = h > prev.h ? m.homeTeam.name : m.awayTeam.name;
          const title = t(`گۆڵ! ${scorerSide}`, `گۆل! ${scorerSide}`);
          const subtitle = `${m.homeTeam.name} ${h} - ${a} ${m.awayTeam.name}`;
          pushToast({ kind: 'goal', title, subtitle, matchId: m.id });
          playGoalSound();
          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted' &&
            document.hidden
          ) {
            try {
              new Notification(title, { body: subtitle });
            } catch {
              // ignore iframe notification restrictions
            }
          }
        }
      }
      prevMap.set(m.id, { h, a });
    }
  }, [matches, alertMode, favorites, favoriteClubs, pushToast, t]);

  function handleToggleFavorite(matchId: number) {
    setFavorites((prev) => {
      const adding = !prev.includes(matchId);
      const next = adding ? [...prev, matchId] : prev.filter((id) => id !== matchId);
      saveFavorites(next);
      pushToast({
        kind: 'info',
        title: adding
          ? t('یاری زیادکرا بۆ دڵخوازەکان', 'یاری هاتە زێدەکرن بو دلخوازان')
          : t('یاری لابرا لە دڵخوازەکان', 'یاری ژ دلخوازان هاتە لابرن'),
      });
      return next;
    });
  }

  function handleToggleFavoriteClub(clubId: number, clubName: string) {
    setFavoriteClubs((prev) => {
      const adding = !prev.includes(clubId);
      const next = adding ? [...prev, clubId] : prev.filter((id) => id !== clubId);
      saveFavoriteClubs(next);
      pushToast({
        kind: adding ? 'success' : 'info',
        title: adding
          ? t(`${clubName} زیادکرا بۆ دڵخوازەکان`, `${clubName} هاتە زێدەکرن بو دلخوازان`)
          : t(`${clubName} لابرا لە دڵخوازەکان`, `${clubName} ژ دلخوازان هاتە لابرن`),
      });
      return next;
    });
  }

  function handleCycleAlertMode() {
    setAlertMode((prev) => {
      const next: AlertMode = prev === 'favorites' ? 'off' : 'favorites';
      saveAlertMode(next);
      if (next === 'favorites' && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => undefined);
      }
      pushToast({
        kind: 'info',
        title:
          next === 'favorites'
            ? t('ئاگاداری تەنها بۆ یانە دڵخوازەکان چالاک کرا', 'ئاگەهداری بتنێ بو یانێن دلخواز هاتە چالاککرن')
            : t('ئاگاداری گۆڵ ناچالاک کرا', 'ئاگەهداریا گۆلان هاتە گرتن'),
      });
      return next;
    });
  }

  function handleOpenLiveMatch(matchId: number) {
    setSelectedLiveMatchId(matchId);
    setActiveTab('live');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleAdminDataUpdated() {
    await Promise.all([fetchBootstrap(), fetchMatches(selectedDate, { refresh: true }), fetchNews(true)]);
  }

  return (
    <div dir="rtl" className="min-h-screen overflow-x-hidden bg-[#f5f6f4] dark:bg-[#080c0a] text-slate-900 dark:text-slate-100 flex flex-col">
      {!initialBootDone && matches.length === 0 && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07110c] text-white gap-5 px-6"
        >
          <div className="relative">
            <div className="w-24 h-24 rounded-3xl overflow-hidden ring-2 ring-emerald-400/50 shadow-2xl shadow-emerald-900/50 bg-[#0b4bb3]">
              <img
                src="/kurdsport-logo.png"
                alt="کورد سپۆرت"
                className="w-full h-full object-cover scale-[1.16]"
              />
            </div>
            <div className="absolute -inset-2 rounded-[28px] border-2 border-emerald-400/35 border-t-emerald-400 animate-spin" />
          </div>
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight">
              کورد <span className="text-emerald-400">سپۆرت</span>
            </h1>
            <p className="text-xs text-slate-300">
              {t('ئەنجامی ڕاستەوخۆ و هەواڵی تۆپی پێ بە کوردی', 'ئەنجامێن ڕاستەوخۆ و هەوالێن تەپا پێی ب کوردی')}
            </p>
          </div>
          <div className="w-44 h-1 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
        </div>
      )}
      <Header
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        liveCount={liveCount}
        ticker={ticker}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onClickBrand={() => handleSelectTab('matches')}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12 space-y-4">
        {connectionError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-700 dark:text-rose-300"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{connectionError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                void fetchBootstrap();
                void fetchMatches(selectedDate, { refresh: true });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500 text-white hover:bg-rose-600 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t('دووبارە هەوڵبدە', 'دووبارە هەول بدە')}</span>
            </button>
          </div>
        )}

        {activeTab === 'matches' && (
          <MatchesTab
            matches={matches}
            leagues={leagues}
            favorites={favorites}
            favoriteClubs={favoriteClubs}
            alertMode={alertMode}
            onCycleAlertMode={handleCycleAlertMode}
            onToggleFavorite={handleToggleFavorite}
            selectedDate={selectedDate}
            todayDate={todayDate}
            yesterdayDate={yesterdayDate}
            tomorrowDate={tomorrowDate}
            onSelectDate={handleSelectDate}
            onRefresh={() => void fetchMatches(selectedDate, { refresh: true })}
            loading={loadingMatches}
            onGoHighlights={() => handleSelectTab('highlights')}
            onOpenLiveMatch={handleOpenLiveMatch}
            onPredictMatch={setPredictMatch}
            onOpenMatchDetail={(m, tab) => {
              setDetailInitialTab(tab);
              setDetailMatch(m);
            }}
          />
        )}

        {activeTab === 'highlights' && (
          <HighlightsTab
            highlights={highlights}
            leagues={leagues}
            onRefresh={() => void fetchNews(true)}
            onSwitchToQuotes={() => {
              setNewsInitialView('quotes');
              setActiveTab('news');
            }}
            onSwitchToNews={() => handleSelectTab('news')}
          />
        )}

        {activeTab === 'live' && (
          <LiveTrackerTab
            matches={matches}
            selectedMatchId={selectedLiveMatchId}
            onSelectMatchId={setSelectedLiveMatchId}
            onRefresh={() => void fetchMatches(todayDate || selectedDate, { refresh: true })}
            onPredictMatch={setPredictMatch}
            onOpenPlayerProfile={(id) => setSelectedPlayerId(id)}
          />
        )}

        {activeTab === 'standings' && (
          <StandingsTab leagues={leagues} onSelectClub={(id) => setSelectedClubId(id)} />
        )}

        {activeTab === 'players' && (
          <PlayersTab leagues={leagues} onOpenPlayerProfile={(id) => setSelectedPlayerId(id)} />
        )}

        {activeTab === 'news' && (
          <NewsTab
            articles={articles}
            quotes={quotes}
            leagues={leagues}
            loading={loadingNews}
            onRefresh={() => void fetchNews(true)}
            onSwitchToHighlights={() => handleSelectTab('highlights')}
            onRequestAuth={() => setAuthOpen(true)}
            initialView={newsInitialView}
          />
        )}
      </main>

      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-20 md:pb-8 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-[#1c2821] pt-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-2 font-semibold">
              <span className="w-6 h-6 rounded-lg overflow-hidden shrink-0 ring-1 ring-sky-400/30 bg-[#0b4bb3]">
                <img
                  src="/kurdsport-logo.png"
                  alt="کورد سپۆرت"
                  className="w-full h-full object-cover scale-[1.16]"
                />
              </span>
              <span>
                کورد <span className="text-emerald-600 dark:text-emerald-400">سپۆرت</span>
              </span>
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span>
              {t('دروستکراوە لەلایەن', 'هاتیە دروستکرن ژ لایێ')}{' '}
              <a
                href="https://t.me/Haron07_44"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-sky-600 dark:text-sky-400 hover:underline"
                dir="ltr"
              >
                @Haron07_44
              </a>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://t.me/KURD_SPORT15"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-bold text-sky-600 dark:text-sky-400 hover:underline"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{t('تیلیگرام', 'تێلیگرام')}</span>
            </a>
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" />
              <span>{t('دەربارە', 'دەربارەی')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void fetchAnalytics();
                setAnalyticsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>{t('ئاماری سەردانیکەران', 'ئامارێن سەردانکەران')}</span>
            </button>
          </div>
        </div>
      </footer>

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="گەڕانەوە بۆ سەرەوە"
          title="گەڕانەوە بۆ سەرەوە"
          className="fixed bottom-20 md:bottom-6 left-4 z-30 w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-950/40 flex items-center justify-center transition-transform hover:scale-105 ks-card-enter cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        liveCount={liveCount}
      />

      <AnalyticsModal
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
        analytics={analytics}
        onRefresh={() => void fetchAnalytics()}
      />

      <AdminModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        ticker={ticker}
        quotes={quotes}
        highlights={highlights}
        matches={matches}
        onDataUpdated={handleAdminDataUpdated}
      />

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />

      <PredictionModal
        match={predictMatch}
        onClose={() => setPredictMatch(null)}
      />

      <MatchDetailModal
        match={detailMatch}
        highlights={highlights}
        initialTab={detailInitialTab}
        onClose={() => {
          setDetailMatch(null);
          setDetailInitialTab(undefined);
        }}
        onPredict={(m) => {
          setDetailMatch(null);
          setDetailInitialTab(undefined);
          setPredictMatch(m);
        }}
        onOpenPlayerProfile={(id) => {
          setDetailMatch(null);
          setDetailInitialTab(undefined);
          setSelectedPlayerId(id);
        }}
        onSelectClub={(id) => {
          setDetailMatch(null);
          setDetailInitialTab(undefined);
          setSelectedClubId(id);
        }}
        onNotify={(kind, title, subtitle) => pushToast({ kind, title, subtitle })}
      />

      <ClubSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectClub={(id) => {
          setSearchOpen(false);
          setSelectedClubId(id);
        }}
        onSelectPlayer={(id) => {
          setSearchOpen(false);
          setSelectedPlayerId(id);
        }}
      />

      <ClubProfileModal
        clubId={selectedClubId}
        onClose={() => setSelectedClubId(null)}
        onOpenMatchDetail={(m) => {
          setSelectedClubId(null);
          setDetailMatch(m);
        }}
        isFavoriteClub={selectedClubId !== null && favoriteClubs.includes(selectedClubId)}
        onToggleFavoriteClub={handleToggleFavoriteClub}
      />

      <PlayerProfileModal
        playerId={selectedPlayerId}
        onClose={() => setSelectedPlayerId(null)}
        onSelectClub={(id) => {
          setSelectedPlayerId(null);
          setSelectedClubId(id);
        }}
      />

      <ToastHost
        toasts={toasts}
        onDismiss={dismissToast}
        onOpenMatch={(matchId) => {
          const found = matchesRef.current.find((m) => m.id === matchId);
          if (found) setDetailMatch(found);
        }}
      />
    </div>
  );
}
