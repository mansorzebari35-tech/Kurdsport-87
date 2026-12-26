import {
  Bell,
  Check,
  Clapperboard,
  Copy,
  Download,
  ExternalLink,
  Info,
  Languages,
  Newspaper,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useLocale } from '../contexts/LocaleContext';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

const FEATURES = [
  {
    icon: Trophy,
    title: 'ئەنجامی زیندوو و خولەکان',
    desc: 'خولەکانی عێراق، پریمەرلیگ، لالیگا، سێریا ئەی، چامپیۆنزلیگ و خولە گەورەکانی جیهان.',
  },
  {
    icon: Clapperboard,
    title: 'کورتکراوە و گۆڵەکان',
    desc: 'سەیرکردنی کورتکراوەی یارییە تەواوبووەکان ڕاستەوخۆ لە ناو سایتدا.',
  },
  {
    icon: Sparkles,
    title: 'پێشبینی زیرەکی دەستکرد',
    desc: 'شیکاری خێرا و ئەگەرەکانی بردنەوە لەسەر بنەمای ئاماری ڕاستەقینەی یانەکان.',
  },
  {
    icon: Newspaper,
    title: 'هەواڵ، لێدوان و کۆمێنت',
    desc: 'نوێترین هەواڵ و لێدوانی ڕاهێنەران بە کوردی لەگەڵ لایک و کۆمێنتی بەکارهێنەران.',
  },
  {
    icon: Users,
    title: 'ئامار و وێنەی یاریزانان',
    desc: 'ڕیزبەندی گۆڵکاران، دروستکەرانی گۆڵ، هەڵسەنگاندن و بەراوردی یاریزانان.',
  },
  {
    icon: Bell,
    title: 'ئاگاداری گۆڵ و دڵخوازەکان',
    desc: 'هەڵبژاردنی یانە و یارییە دڵخوازەکانت لەگەڵ ئاگادارکردنەوەی دەستبەجێی گۆڵ.',
  },
];

const CREATOR_TELEGRAM = 'https://t.me/Haron07_44';
const CHANNEL_TELEGRAM = 'https://t.me/KURD_SPORT15';

export function AboutModal({ open, onClose }: AboutModalProps) {
  const { locale, setLocale, t } = useLocale();
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const siteUrl = typeof window !== 'undefined' ? window.location.origin : '';

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(siteUrl || CHANNEL_TELEGRAM);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  async function handleShare() {
    const shareData = {
      title: 'کورد سپۆرت | KurdSport',
      text: 'ئەنجامی ڕاستەوخۆ، هەواڵ و ئاماری تۆپی پێ بە کوردی',
      url: siteUrl || CHANNEL_TELEGRAM,
    };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback to copy if share canceled/unsupported
      }
    }
    await handleCopyLink();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="دەربارەی کورد سپۆرت"
    >
      <div
        className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0d1410] border border-slate-200 dark:border-[#1f2d25] shadow-2xl ks-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3.5 bg-white/95 dark:bg-[#0d1410]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#1c2821]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Info className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                دەربارەی کورد سپۆرت
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                زانیاری گشتی، گەشەپێدەر و کەناڵی فەرمی
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="داخستن"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1a261f] flex items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Brand Hero Banner */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0a264a] via-[#0b1b26] to-[#080f0c] border border-sky-500/25 p-5 text-white space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 ring-2 ring-sky-400/40 shadow-lg shadow-sky-950/60 bg-[#0b4bb3]">
                <img
                  src="/kurdsport-logo.png"
                  alt="کورد سپۆرت"
                  className="w-full h-full object-cover scale-[1.16]"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <h3 className="text-lg font-extrabold tracking-tight">
                  کورد <span className="text-sky-400">سپۆرت</span> · KurdSport
                </h3>
                <p className="text-xs text-slate-300">
                  پلاتفۆرمی وەرزشی کوردی بۆ تۆپی پێی جیهانی و عێراقی
                </p>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {t(
                'کورد سپۆرت سایتێکی سەربەخۆی وەرزشییە کە ئەنجامی ڕاستەوخۆی یارییەکان، خشتەی ڕیزبەندی، ئامار و وێنەی یاریزانان، کورتکراوەی یارییەکان، پێشبینی زیرەکی دەستکرد و دوایین هەواڵە وەرزشییەکان بە زمانی کوردیی ناوەندی دەگەیەنێتە هاندەران.',
                'کورد سپۆرت وێبسایتەکێ سەربەخۆ یێ وەرزشییە کو ئەنجامێن ڕاستەوخۆ یێن یارییان، خشتێ ڕێزبەندیێ، ئامار و وێنێن یاریزانان، کورتکراوەیێن یارییان، پێشبینیا زیرەکییا دەستکرد و نویترین هەوالێن وەرزشی ب کوردی دگەهینتە هاندەران.',
              )}
            </p>
          </div>

          {/* Dialect Switcher (Sorani / Badini) */}
          <div className="rounded-2xl bg-slate-50 dark:bg-[#121c16] border border-slate-200 dark:border-[#1f2d25] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 dark:text-slate-100">
              <Languages className="w-4 h-4 text-emerald-500" />
              <span>{t('شێوەزاری زمان', 'شێوەزارێ زمانی')}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/80 dark:bg-[#080e0b]">
              <button
                type="button"
                onClick={() => setLocale('sorani')}
                className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  locale === 'sorani'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                کوردیا سۆرانی
              </button>
              <button
                type="button"
                onClick={() => setLocale('badini')}
                className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  locale === 'badini'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                کوردیا بادینی
              </button>
            </div>
          </div>

          {/* Creator & Official Telegram Channel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={CREATOR_TELEGRAM}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl bg-slate-50 dark:bg-[#121c16] border border-slate-200 dark:border-[#1f2d25] hover:border-sky-500/50 p-4 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  دروستکراوە لەلایەن
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white group-hover:text-sky-500 transition-colors" dir="ltr">
                  @Haron07_44
                </div>
                <div className="text-[11px] text-sky-600 dark:text-sky-400 font-semibold">
                  کردنەوەی پرۆفایلی تیلیگرام
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
                <Send className="w-4.5 h-4.5" />
              </div>
            </a>

            <a
              href={CHANNEL_TELEGRAM}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl bg-sky-500/10 border border-sky-500/30 hover:bg-sky-500/15 p-4 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                  کەناڵی فەرمی تیلیگرام
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white" dir="ltr">
                  @KURD_SPORT15
                </div>
                <div className="text-[11px] text-sky-600 dark:text-sky-400 font-semibold inline-flex items-center gap-1">
                  <span>جۆینکردن لە کەناڵ</span>
                  <ExternalLink className="w-3 h-3" />
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Send className="w-4.5 h-4.5" />
              </div>
            </a>
          </div>

          {/* Features Grid */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-200 px-0.5">
              تایبەتمەندییەکانی کورد سپۆرت
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl bg-slate-50 dark:bg-[#121c16] border border-slate-200/80 dark:border-[#1f2d25] p-3 flex items-start gap-2.5"
                  >
                    <span className="w-8 h-8 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {item.title}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Share, Copy & Download Logo Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 dark:border-[#1a261f]">
            <button
              type="button"
              onClick={() => void handleShare()}
              className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>هاوبەشکردنی سایت</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="h-10 px-3 rounded-xl bg-slate-100 dark:bg-[#141f19] hover:bg-slate-200 dark:hover:bg-[#1d2b24] text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>بەستەر کۆپی کرا</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>کۆپیکردنی بەستەر</span>
                </>
              )}
            </button>
            <a
              href="/kurdsport-logo.png"
              download="kurdsport-logo.png"
              className="h-10 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>دابەزاندنی لۆگۆ</span>
            </a>
          </div>

          {/* Disclaimer */}
          <div className="rounded-xl bg-amber-500/8 border border-amber-500/20 p-3 flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p>
              زانیاری و ئەنجامەکان بە شێوەی خۆکار لە سەرچاوە وەرزشییەکان نوێ دەکرێنەوە. پێشبینییەکانی زیرەکی دەستکرد تەنها شیکاری ئەگەرین لەسەر بنەمای ئامار و گرەنتی ئەنجامی کۆتایی ناکەن.
            </p>
          </div>

          <div className="text-center text-[11px] text-slate-400 dark:text-slate-500">
            © {new Date().getFullYear()} کورد سپۆرت · هەموو مافەکان پارێزراون
          </div>
        </div>
      </div>
    </div>
  );
}
