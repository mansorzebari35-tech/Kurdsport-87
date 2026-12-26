import { BookOpen, Quote, RefreshCw, Search, Share2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLocale } from '../contexts/LocaleContext';
import type { CoachQuote, LeagueInfo, NewsArticle, NewsCategory } from '../types';
import { shareContent } from '../utils/kurdish';
import { NewsArticleModal } from './NewsArticleModal';
import { NewsEngagementBar } from './NewsEngagementBar';

interface NewsTabProps {
  articles: NewsArticle[];
  quotes: CoachQuote[];
  leagues: LeagueInfo[];
  loading: boolean;
  onRefresh: () => void;
  onSwitchToHighlights: () => void;
  onRequestAuth: () => void;
  initialView?: 'news' | 'quotes';
}

export function NewsTab({
  articles,
  quotes,
  leagues,
  loading,
  onRefresh,
  onSwitchToHighlights,
  onRequestAuth,
  initialView = 'news',
}: NewsTabProps) {
  const { t } = useLocale();
  const [subTab, setSubTab] = useState<'news' | 'quotes'>(initialView);
  const [category, setCategory] = useState<NewsCategory>('all');
  const [leagueFilter, setLeagueFilter] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (leagueFilter !== 0 && a.leagueId !== leagueFilter) return false;
      if (q) {
        const hay = `${a.title} ${a.summary} ${a.source} ${a.leagueName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, category, leagueFilter, searchQuery]);

  const leadArticle = subTab === 'news' ? filteredArticles[0] ?? null : null;
  const restArticles = subTab === 'news' ? filteredArticles.slice(1) : [];

  const categoryTabs: Array<{ id: NewsCategory; label: string }> = [
    { id: 'all', label: t('هەمووان', 'هەمی') },
    { id: 'breaking', label: t('هەواڵی گرنگ', 'هەوالێن گرنگ') },
    { id: 'transfers', label: t('گواستنەوە', 'ڤەگوهاستن') },
    { id: 'champions', label: t('چامپیۆنزلیگ', 'چامپیۆنزلیگ') },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {t('دوایین هەواڵ و لێدوانەکان', 'نویترین هەوال و گۆتن')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {t('نوێبوونەوەی خۆکار لە سەرچاوە فەرمییەکان', 'نووکرنا خۆکار ژ ژێدەرێن فەرمی')} · {filteredArticles.length} {t('هەواڵ', 'هەوال')}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{t('نوێکردنەوە', 'نووکرن')}</span>
        </button>
      </div>

      {/* Underline Sub-navigation */}
      <div className="flex items-center border-b border-slate-200 dark:border-[#1c2821] overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setSubTab('news')}
          className={`relative px-5 py-3 text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
            subTab === 'news'
              ? 'text-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t('هەواڵەکان', 'نوچە و هەوال')}
          {subTab === 'news' && (
            <span className="absolute bottom-0 inset-x-3 h-[2.5px] bg-emerald-500 rounded-t-full" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('quotes')}
          className={`relative px-5 py-3 text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
            subTab === 'quotes'
              ? 'text-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t('لێدوانی ڕاهێنەران', 'گۆتنێن ڕاهێنەران')}
          {subTab === 'quotes' && (
            <span className="absolute bottom-0 inset-x-3 h-[2.5px] bg-emerald-500 rounded-t-full" />
          )}
        </button>
        <button
          type="button"
          onClick={onSwitchToHighlights}
          className="px-5 py-3 text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 transition-colors"
        >
          {t('کورتکراوەکان', 'کورتکراوە')}
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#101713] overflow-x-auto no-scrollbar">
          {categoryTabs.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setCategory(p.id)}
              className={`shrink-0 h-9 px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                category === p.id
                  ? 'bg-white dark:bg-[#1d2b24] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 md:mr-auto">
          <select
            value={leagueFilter}
            onChange={(e) => setLeagueFilter(Number(e.target.value))}
            className="h-10 px-3 rounded-xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] text-xs font-semibold text-slate-800 dark:text-slate-100"
          >
            <option value={0}>{t('هەموو خولەکان', 'هەمی خول')}</option>
            {leagues.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          <div className="relative flex-1 sm:w-52">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('گەڕان...', 'گەڕیان...')}
              className="w-full h-10 pr-9 pl-3 rounded-xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] text-xs text-slate-900 dark:text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Editorial News Layout */}
      {subTab === 'news' && (
        <div className="space-y-6">
          {/* Lead Featured Story (2-column split on desktop) */}
          {leadArticle && (
            <article className="rounded-2xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] overflow-hidden grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] items-stretch">
              <button
                type="button"
                onClick={() => setSelectedArticle(leadArticle)}
                className="relative aspect-[16/10] lg:aspect-auto lg:h-full bg-slate-900 overflow-hidden min-h-[220px] text-right cursor-pointer group"
              >
                <img
                  src={leadArticle.image}
                  alt={leadArticle.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </button>
              <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                    <span>{leadArticle.leagueName}</span>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{leadArticle.publishedLabel}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(leadArticle)}
                    className="text-right block w-full hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  >
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                      {leadArticle.title}
                    </h2>
                  </button>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-4">
                    {leadArticle.summary}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-[#1a261f] text-xs">
                  <NewsEngagementBar
                    articleId={leadArticle.id}
                    onRequestAuth={onRequestAuth}
                    onOpenComments={() => setSelectedArticle(leadArticle)}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void shareContent({
                          title: `${leadArticle.title} | کورد سپۆرت`,
                          text: leadArticle.summary.slice(0, 140),
                        })
                      }
                      aria-label={t('هاوبەشکردن', 'بەلاڤکرن')}
                      title={t('هاوبەشکردن', 'بەلاڤکرن')}
                      className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#141f19] hover:bg-emerald-500/15 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedArticle(leadArticle)}
                      className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{t('خوێندنەوە', 'خواندن')}</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Secondary Story Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {restArticles.map((article) => (
              <article
                key={article.id}
                className="rounded-2xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] overflow-hidden flex flex-col ks-card-enter"
              >
                <button
                  type="button"
                  onClick={() => setSelectedArticle(article)}
                  className="relative aspect-[16/10] bg-slate-900 overflow-hidden cursor-pointer group"
                >
                  <img
                    src={article.image}
                    alt={article.title}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      {article.leagueName}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedArticle(article)}
                      className="text-right block w-full hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {article.title}
                      </h3>
                    </button>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                      {article.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-[#1a261f]">
                    <NewsEngagementBar
                      articleId={article.id}
                      onRequestAuth={onRequestAuth}
                      onOpenComments={() => setSelectedArticle(article)}
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void shareContent({
                            title: `${article.title} | کورد سپۆرت`,
                            text: article.summary.slice(0, 140),
                          })
                        }
                        aria-label={t('هاوبەشکردن', 'بەلاڤکرن')}
                        title={t('هاوبەشکردن', 'بەلاڤکرن')}
                        className="w-7 h-7 rounded-lg text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-500/10 inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedArticle(article)}
                        className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold hover:underline shrink-0 cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>{t('خوێندنەوە', 'خواندن')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Coach Quotes */}
      {subTab === 'quotes' && (
        quotes.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#101713] border border-slate-200 dark:border-[#1f2d25] p-10 text-center space-y-3">
            <Quote className="w-8 h-8 text-emerald-500 mx-auto" />
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
              {loading
                ? t('بارکردنی نوێترین لێدوانەکان...', 'بارکرنا نویترین گۆتنان...')
                : t('هێشتا لێدوانی نوێ ئامادە نییە', 'هێشتا گۆتنێن نوی بەردەست نینن')}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {t(
                'لێدوانی ڕاهێنەران و ئەستێرەکانی تۆپی پێ بە شێوەی خۆکار لە 365Scores دەهێنرێن.',
                'گۆتنێن ڕاهێنەران و ستێرێن تەپا پێی ب شێوێ خۆکار ژ 365Scores دهێنە ئینان.',
              )}
            </p>
            <button
              type="button"
              onClick={onRefresh}
              className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{t('نوێکردنەوە', 'نووکرن')}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {quotes.map((q) => (
              <div key={q.id} className="ks-card-enter">
                <div
                  className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-gradient-to-br from-[#0f1f18] via-[#0a120e] to-[#080c0a] text-white flex flex-col justify-between p-5 border border-slate-200/15 dark:border-[#1f2d25]"
                >
                  {q.backdropImage && (
                    <img
                      src={q.backdropImage}
                      alt={q.coachName}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="absolute inset-0 w-full h-full object-cover opacity-45"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080c0a] via-[#080c0a]/75 to-[#080c0a]/45" />

                  <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-emerald-400 shrink-0">کورد سپۆرت</span>
                    <span className="text-slate-300 truncate">{q.clubName} · {q.dateLabel}</span>
                  </div>

                  <div className="relative z-10 space-y-2">
                    <Quote className="w-6 h-6 text-amber-400" />
                    <p className="text-sm sm:text-base font-bold leading-relaxed text-white line-clamp-4">
                      «{q.quote}»
                    </p>
                  </div>

                  <div className="relative z-10 flex items-center justify-between pt-3 border-t border-white/15 gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white line-clamp-1">{q.coachName}</div>
                      <div className="text-[11px] text-slate-300 truncate">{q.matchContext}</div>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-300 shrink-0">KurdSport</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      <NewsArticleModal
        article={selectedArticle}
        onClose={() => setSelectedArticle(null)}
        onRequestAuth={onRequestAuth}
      />
    </div>
  );
}
