import { CalendarDays, Clapperboard, Newspaper, Radio, Trophy, Users } from 'lucide-react';
import { useLocale } from '../contexts/LocaleContext';
import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  liveCount: number;
}

const NAV_ITEMS: Array<{ id: TabId; sorani: string; badini: string; icon: typeof CalendarDays }> = [
  { id: 'matches', sorani: 'یاریەکان', badini: 'یاری', icon: CalendarDays },
  { id: 'live', sorani: 'زیندوو', badini: 'زیندوو', icon: Radio },
  { id: 'standings', sorani: 'ڕیزبەندی', badini: 'ڕێزبەندی', icon: Trophy },
  { id: 'players', sorani: 'یاریزانان', badini: 'یاریزان', icon: Users },
  { id: 'highlights', sorani: 'ڤیدیۆ', badini: 'ڤیدیۆ', icon: Clapperboard },
  { id: 'news', sorani: 'هەواڵ', badini: 'هەوال', icon: Newspaper },
];

export function BottomNav({ activeTab, onSelectTab, liveCount }: BottomNavProps) {
  const { locale } = useLocale();
  return (
    <nav
      aria-label="گەڕانی مۆبایل"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-[#0a0f0c] border-t border-slate-200 dark:border-[#1c2821] pb-safe"
    >
      <div className="grid grid-cols-6 items-center h-[62px] px-1">
        {NAV_ITEMS.map(({ id, sorani, badini, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative flex flex-col items-center justify-center h-full min-h-[44px] transition-colors focus-visible:outline-none ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400 font-extrabold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-3 h-[2.5px] bg-emerald-500 rounded-b-full" />
              )}
              <div className="relative">
                <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2.4 : 1.8} />
                {id === 'live' && liveCount > 0 && (
                  <span className="absolute -top-1.5 -left-2 text-[10px] font-extrabold text-rose-500 tabular-nums">
                    {liveCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] leading-tight mt-1 truncate max-w-full">
                {locale === 'badini' ? badini : sorani}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
