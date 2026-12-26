import { Check, Info, Languages, Lock, LogIn, Menu, Moon, Pause, Play, Search, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLocale } from '../contexts/LocaleContext';
import type { TabId, TickerItem } from '../types';

interface HeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  liveCount: number;
  ticker: TickerItem[];
  onOpenSearch: () => void;
  onOpenAuth: () => void;
  onOpenAbout: () => void;
  onOpenAdmin: () => void;
  onClickBrand: () => void;
}

const DESKTOP_NAV: Array<{ id: TabId; sorani: string; badini: string }> = [
  { id: 'matches', sorani: 'یاریەکان', badini: 'یاری' },
  { id: 'live', sorani: 'زیندوو', badini: 'زیندوو' },
  { id: 'standings', sorani: 'ڕیزبەندی', badini: 'ڕێزبەندی' },
  { id: 'players', sorani: 'یاریزانان', badini: 'یاریزان' },
  { id: 'highlights', sorani: 'ڤیدیۆ', badini: 'ڤیدیۆ' },
  { id: 'news', sorani: 'هەواڵ', badini: 'هەوال' },
];

export function Header({
  isDark,
  onToggleTheme,
  activeTab,
  onSelectTab,
  liveCount,
  ticker,
  onOpenSearch,
  onOpenAuth,
  onOpenAbout,
  onOpenAdmin,
  onClickBrand,
}: HeaderProps) {
  const { user, displayName } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const [tickerPaused, setTickerPaused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [menuOpen]);

  const tickerText =
    ticker.length > 0
      ? ticker
      : [
          {
            id: 'fallback',
            text: t(
              'کورد سپۆرت — ئەنجامی ڕاستەوخۆ و هەواڵی تۆپی پێ بە کوردی',
              'کورد سپۆرت — ئەنجامێن ڕاستەوخۆ و هەوالێن تەپاپێی ب کوردی',
            ),
            createdAt: '',
          },
        ];

  return (
    <div className="sticky top-0 z-40">
      {/* Uncluttered 3-Zone Editorial Top Navigation Bar */}
      <header className="bg-white dark:bg-[#0a0f0c] border-b border-slate-200 dark:border-[#1c2821]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 md:gap-8">
          {/* Zone 1: Brand Logo & Wordmark */}
          <button
            type="button"
            onClick={onClickBrand}
            className="flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl py-1 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 ring-1 ring-sky-400/35 shadow-sm shadow-sky-900/30 bg-[#0b4bb3]">
              <img
                src="/kurdsport-logo.png"
                alt="کورد سپۆرت"
                className="w-full h-full object-cover scale-[1.16]"
              />
            </div>
            <span className="text-[15px] sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              کورد <span className="text-emerald-600 dark:text-emerald-400">سپۆرت</span>
            </span>
          </button>

          {/* Zone 2: Clean Desktop Primary Navigation Links */}
          <nav
            aria-label={t('گەڕانی سەرەکی', 'گەڕیانا سەرەکی')}
            className="hidden md:flex items-center gap-6 h-full"
          >
            {DESKTOP_NAV.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative h-full px-1 text-sm font-bold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span>{locale === 'badini' ? item.badini : item.sorani}</span>
                    {item.id === 'live' && liveCount > 0 && (
                      <span className="text-xs font-extrabold text-rose-500 tabular-nums">
                        ({liveCount})
                      </span>
                    )}
                  </span>
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-emerald-500 rounded-t-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Minimal Action Group (Search · Theme · Login · More Menu) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label={t('گەڕان بۆ یانە و یاریزان', 'گەڕیان بو یانە و یاریزان')}
              className="h-10 px-2.5 sm:px-3.5 rounded-xl bg-slate-100 dark:bg-[#131d17] border border-transparent dark:border-[#1e2d24] hover:bg-slate-200 dark:hover:bg-[#1b2920] text-slate-700 dark:text-slate-200 flex items-center gap-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="hidden sm:inline lg:hidden">{t('گەڕان', 'گەڕیان')}</span>
              <span className="hidden lg:inline">{t('گەڕان بۆ یانە و یاریزان', 'گەڕیان بو یانە و یاریزان')}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? t('دۆخی ڕووناک', 'شێوازێ ڕوناهیێ') : t('دۆخی تاریک', 'شێوازێ تاری')}
              title={isDark ? t('دۆخی ڕووناک', 'شێوازێ ڕوناهیێ') : t('دۆخی تاریک', 'شێوازێ تاری')}
              className="w-10 h-10 rounded-xl hover:bg-slate-100 dark:hover:bg-[#131d17] flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="w-[18px] h-[18px] text-amber-400" /> : <Moon className="w-[18px] h-[18px] text-slate-700" />}
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              aria-label={user ? t('هەژمارەکەت', 'هژمارا تە') : t('چوونەژوورەوە', 'چووناژوور')}
              title={user ? displayName : t('چوونەژوورەوە', 'چووناژوور')}
              className={`h-10 rounded-xl flex items-center gap-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                user
                  ? 'px-2 sm:px-3 bg-emerald-500/12 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                  : 'px-2.5 sm:px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {user ? (
                <>
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      {(displayName || 'ک').slice(0, 1)}
                    </div>
                  )}
                  <span className="hidden sm:inline max-w-[90px] truncate">{displayName}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">{t('چوونەژوورەوە', 'چووناژوور')}</span>
                </>
              )}
            </button>

            {/* Clean More Menu Dropdown (Dialect, About, Admin Panel) */}
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-label={t('مێنوی زیاتر', 'مێنوویا زێدەتر')}
                title={t('مێنوی زیاتر', 'مێنوویا زێدەتر')}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  menuOpen
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-100/80 dark:bg-[#131d17] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-[#1b2920]'
                }`}
              >
                {menuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute left-0 mt-2 w-60 rounded-2xl bg-white dark:bg-[#0f1713] border border-slate-200 dark:border-[#24362d] shadow-2xl p-2 space-y-1 z-50 ks-modal-enter"
                >
                  {/* Dialect Switcher */}
                  <div className="px-2.5 pt-2 pb-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Languages className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{t('شێوەزاری زمان', 'شێوەزارێ زمانی')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#080d0a]">
                    <button
                      type="button"
                      onClick={() => {
                        setLocale('sorani');
                        setMenuOpen(false);
                      }}
                      className={`h-8 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                        locale === 'sorani'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {locale === 'sorani' && <Check className="w-3 h-3" />}
                      <span>سۆرانی</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLocale('badini');
                        setMenuOpen(false);
                      }}
                      className={`h-8 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                        locale === 'badini'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {locale === 'badini' && <Check className="w-3 h-3" />}
                      <span>بادینی</span>
                    </button>
                  </div>

                  <div className="h-px bg-slate-100 dark:bg-[#1d2b24] my-1.5" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAbout();
                    }}
                    className="w-full h-10 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-[#17231d] text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Info className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{t('دەربارەی کورد سپۆرت', 'دەربارەی کورد سپۆرت')}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAdmin();
                    }}
                    className="w-full h-10 px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-[#17231d] text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>{t('پانێڵی بەڕێوەبەر', 'پانێلا رێڤەبرنێ')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Slim Editorial Breaking News Strip */}
      <div className="bg-slate-900 dark:bg-[#060907] border-b border-slate-800 dark:border-[#18231c] h-9 flex items-center overflow-hidden">
        <div className="max-w-6xl mx-auto w-full flex items-center px-4 sm:px-6 gap-3">
          <span className="shrink-0 text-xs font-extrabold text-amber-400 whitespace-nowrap">
            {t('نوێترین هەواڵ', 'نویترین هەوال')}
          </span>
          <span className="w-px h-3.5 bg-slate-700 shrink-0" aria-hidden="true" />
          <div className="flex-1 overflow-hidden relative">
            <div className={`animate-marquee-rtl ${tickerPaused ? 'animate-marquee-paused' : ''}`}>
              {[0, 1].map((dupIdx) => (
                <div
                  key={dupIdx}
                  className="flex items-center gap-7 px-4 text-xs font-medium text-slate-100 whitespace-nowrap"
                >
                  {tickerText.map((item) => (
                    <span key={`${dupIdx}-${item.id}`} className="inline-flex items-center gap-4">
                      <span>{item.text}</span>
                      <span className="text-emerald-400" aria-hidden="true">·</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTickerPaused((p) => !p)}
            aria-label={tickerPaused ? t('دەستپێکردنەوە', 'دەستپێکرن') : t('وەستاندن', 'راوەستاندن')}
            className="shrink-0 w-7 h-7 rounded-md text-slate-200 hover:text-white hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            {tickerPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
