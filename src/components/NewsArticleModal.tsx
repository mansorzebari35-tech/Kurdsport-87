import { ArrowRight, Check, Newspaper, RefreshCw, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocale } from '../contexts/LocaleContext';
import type { NewsArticle } from '../types';
import { shareContent } from '../utils/kurdish';
import { NewsEngagementBar } from './NewsEngagementBar';

interface ArticleDetailPayload {
  id: string;
  title: string;
  paragraphs: string[];
  image: string;
  dateLabel: string;
  source: string;
}

interface NewsArticleModalProps {
  article: NewsArticle | null;
  onClose: () => void;
  onRequestAuth: () => void;
}

export function NewsArticleModal({ article, onClose, onRequestAuth }: NewsArticleModalProps) {
  const { t } = useLocale();
  const [detail, setDetail] = useState<ArticleDetailPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [sharedOk, setSharedOk] = useState(false);

  useEffect(() => {
    if (!article) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setDetail(null);
    setLoading(true);
    fetch(`/api/news/article/${encodeURIComponent(article.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { article?: ArticleDetailPayload } | null) => {
        if (!cancelled && data?.article) setDetail(data.article);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [article]);

  if (!article) return null;

  const title = detail?.title || article.title;
  const image = detail?.image || article.image;
  const paragraphs =
    detail && detail.paragraphs.length > 0
      ? detail.paragraphs
      : [article.summary];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="خوێندنەوەی هەواڵ"
    >
      <div
        className="w-full sm:max-w-2xl h-[92vh] sm:h-auto sm:max-h-[90vh] bg-white dark:bg-[#0d1410] border border-slate-200 dark:border-[#1f2d25] rounded-t-3xl sm:rounded-2xl overflow-y-auto shadow-2xl ks-modal-enter flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Reader Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-3 bg-white/95 dark:bg-[#0d1410]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#1c2821]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-[#141f19] hover:bg-slate-200 dark:hover:bg-[#1d2b24] text-xs font-extrabold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 text-emerald-500" />
            <span>{t('گەڕانەوە', 'زڤڕین')}</span>
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
              <Newspaper className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="truncate">{article.leagueName}</span>
            </span>
            <button
              type="button"
              onClick={async () => {
                const res = await shareContent({
                  title: `${title} | کورد سپۆرت`,
                  text: paragraphs[0]?.slice(0, 140) || article.summary,
                });
                if (res === 'copied' || res === 'shared') {
                  setSharedOk(true);
                  window.setTimeout(() => setSharedOk(false), 1800);
                }
              }}
              className="h-9 px-3 rounded-xl bg-emerald-600/12 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
            >
              {sharedOk ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{sharedOk ? t('کۆپی کرا', 'هاتە کۆپیکرن') : t('هاوبەشکردن', 'بەلاڤکرن')}</span>
            </button>
          </div>
        </div>

        {/* Hero Image */}
        {image && (
          <div className="relative aspect-[16/9] w-full bg-slate-900 shrink-0">
            <img
              src={image}
              alt={title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          </div>
        )}

        {/* Full Readable Body */}
        <article className="p-5 sm:p-7 space-y-5 flex-1">
          <header className="space-y-2.5 border-b border-slate-100 dark:border-[#1a261f] pb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="text-emerald-600 dark:text-emerald-400">{article.leagueName}</span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                {detail?.dateLabel || article.publishedLabel}
              </span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="text-slate-500 dark:text-slate-400">{detail?.source || article.source}</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-snug">
              {title}
            </h1>
          </header>

          {loading ? (
            <div className="space-y-3 py-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>بارکردنی تەواوی بابەتەکە...</span>
              </div>
              <div className="h-4 rounded-lg bg-slate-200 dark:bg-[#141f19] ks-shimmer" />
              <div className="h-4 w-11/12 rounded-lg bg-slate-200 dark:bg-[#141f19] ks-shimmer" />
              <div className="h-4 w-4/5 rounded-lg bg-slate-200 dark:bg-[#141f19] ks-shimmer" />
              <div className="h-4 w-full rounded-lg bg-slate-200 dark:bg-[#141f19] ks-shimmer" />
            </div>
          ) : (
            <div className="space-y-4">
              {paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="text-[15px] leading-[1.9] text-slate-700 dark:text-slate-200 font-medium"
                >
                  {p}
                </p>
              ))}
            </div>
          )}

          <NewsEngagementBar
            articleId={article.id}
            onRequestAuth={onRequestAuth}
            showCommentsSection
          />

          <div className="pt-5 border-t border-slate-100 dark:border-[#1a261f] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>سەرچاوەی سەرەکی: {detail?.source || article.source}</span>
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors cursor-pointer"
            >
              داخستن
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
