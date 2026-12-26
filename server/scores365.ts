import type {
  ClubProfile,
  ClubSearchResult,
  ClubSquadPlayer,
  H2HGame,
  H2HSummary,
  LeagueInfo,
  MatchDetailEvent,
  MatchDetailLineupPlayer,
  MatchDetailLineupPlayerStat,
  MatchDetailStat,
  MatchFullDetail,
  MatchItem,
  NewsArticle,
  PlayerCompetitionStat,
  PlayerProfile,
  PlayerRecentMatch,
  PlayerSearchResult,
  PlayerStat,
  StandingRow,
} from '../src/types.ts';

const SCORES365_BASE = 'https://webws.365scores.com/web';
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// The 9 curated leagues: Iraq Stars League, Turkish Süper Lig,
// Saudi Pro League, American MLS, and the top 5 European leagues.
export const SCORES365_COMP_MAP: Record<number, number> = {
  542: 6822, // Iraq Stars League
  203: 78,   // Turkish Süper Lig
  307: 649,  // Saudi Pro League
  253: 104,  // American MLS
  140: 11,   // La Liga
  39: 7,     // Premier League
  135: 17,   // Serie A
  78: 25,    // Bundesliga
  61: 35,    // Ligue 1
};

const ALLOWED_365_COMP_IDS = Object.values(SCORES365_COMP_MAP);

const COMP_TO_KURD_LEAGUE = new Map<number, number>(
  Object.entries(SCORES365_COMP_MAP).map(([kurdId, compId]) => [compId, Number(kurdId)]),
);

export function toAppLeagueId(comp365Id: number): number | null {
  return COMP_TO_KURD_LEAGUE.get(comp365Id) ?? null;
}

export function to365CompId(appLeagueId: number): number | null {
  return SCORES365_COMP_MAP[appLeagueId] ?? null;
}

// Priority ordering for the 9 allowed leagues
const FEATURED_COMP_PRIORITY: Record<number, number> = {
  6822: 1, // Iraq Stars League
  78: 2,   // Turkish Süper Lig
  11: 3,   // La Liga
  7: 4,    // Premier League
  17: 5,   // Serie A
  25: 6,   // Bundesliga
  35: 7,   // Ligue 1
  649: 8,  // Saudi Pro League
  104: 9,  // American MLS
};

// Kurdish Sorani display names for major Iraqi & European clubs
const CLUB_NAMES_KU: Record<string, string> = {
  'أربيل': 'هەولێر',
  'الشرطة': 'شورتە',
  'الزوراء': 'زەوڕا',
  'القوة الجوية': 'قوە جەوییە',
  'الطلبة': 'تەڵەبە',
  'دهوك': 'دهۆک',
  'زاخو': 'زاخۆ',
  'نوروز': 'نەورۆز',
  'الكرمة': 'کەرمە',
  'النفط': 'نەفت',
  'الميناء': 'مینا',
  'نفط البصرة': 'نەفتی بەسرە',
  'نفط ميسان': 'نەفتی مەیسان',
  'النجف': 'نەجەف',
  'الكرخ': 'کەرخ',
  'الكهرباء': 'کەهرەبا',
  'الحدود': 'حدوود',
  'القاسم': 'قاسم',
  'كربلاء': 'کەربەلا',
  'ديالى': 'دیالە',
  'الموصل': 'موسڵ',
  'الغراف': 'غەڕاف',
  'الجولان': 'جۆلان',
  'غاز الشمال': 'غازی باکوور',
  'أمانة بغداد': 'ئەمانەی بەغداد',
  'سامراء': 'سامەڕا',
  'برشلونة': 'بەرشەلۆنە',
  'ريال مدريد': 'ڕیاڵ مەدرید',
  'أتلتيكو مدريد': 'ئەتلەتیکۆ مەدرید',
  'أتلتيك بيلباو': 'ئەتلەتیک بیلباو',
  'فياريال': 'ڤیاڕیاڵ',
  'ريال بيتيس': 'ڕیاڵ بێتیس',
  'ريال سوسيداد': 'ڕیاڵ سۆسیداد',
  'إشبيلية': 'سێڤییا',
  'فالنسيا': 'ڤالێنسیا',
  'جيرونا': 'جیرۆنا',
  'أوساسونا': 'ئۆساسونا',
  'سيلتا فيغو': 'سێلتا ڤیگۆ',
  'مايوركا': 'مایۆرکا',
  'خيتافي': 'خێتافی',
  'رايو فاليكانو': 'ڕایۆ ڤایکانۆ',
  'لاس بالماس': 'لاس پاڵماس',
  'إسبانيول': 'ئیسپانیۆل',
  'ديبورتيفو ألافيس': 'ئالاڤێس',
  'ألافيس': 'ئالاڤێس',
  'ليغانيس': 'لێگانێس',
  'بلد الوليد': 'ڤایادۆلید',
  'ليفربول': 'لیڤەرپوول',
  'أرسنال': 'ئارسناڵ',
  'مانشستر سيتي': 'مانچستەر سیتی',
  'تشيلسي': 'چێڵسی',
  'مانشستر يونايتد': 'مانچستەر یونایتد',
  'توتنهام': 'تۆتێنهام',
  'توتنهام هوتسبر': 'تۆتێنهام',
  'نيوكاسل': 'نیوکاسڵ',
  'نيوكاسل يونايتد': 'نیوکاسڵ',
  'هال سيتي': 'هال سیتی',
  'كوفنتري سيتي': 'کۆڤێنتری',
  'أستون فيلا': 'ئاستۆن ڤێلا',
  'برايتون': 'برایتۆن',
  'نوتنغهام فورست': 'نۆتینگهام فۆڕێست',
  'فولهام': 'فولهام',
  'برينتفورد': 'برێنتفۆرد',
  'وست هام': 'وێستهام',
  'بورنموث': 'بۆرنمۆس',
  'كريستال بالاس': 'کریستاڵ پاڵاس',
  'إيفرتون': 'ئێڤەرتۆن',
  'وولفرهامبتون': 'وڵڤەرهامپتۆن',
  'ليستر سيتي': 'لێستەر سیتی',
  'إبسويتش تاون': 'ئێپسویچ تاون',
  'ساوثهامبتون': 'ساوسهامپتۆن',
  'ليدز يونايتد': 'لیدز یونایتد',
  'سندرلاند': 'سەندەرلاند',
  'بيرنلي': 'بێرنلی',
  'آمد سبور': 'ئامەد سپۆر',
  'إنتر ميلان': 'ئینتەر میلان',
  'الإنتر': 'ئینتەر میلان',
  'نابولي': 'ناپۆلی',
  'ميلان': 'ئەی سی میلان',
  'إي سي ميلان': 'ئەی سی میلان',
  'يوفنتوس': 'یوڤێنتۆس',
  'أتالانتا': 'ئەتەڵانتا',
  'لاتسيو': 'لاتسیۆ',
  'روما': 'ڕۆما',
  'فيورنتينا': 'فیۆرێنتینا',
  'بولونيا': 'بۆلۆنیا',
  'تورينو': 'تۆرینۆ',
  'أودينيزي': 'ئودینێزی',
  'جنوى': 'جێنەوا',
  'كومو': 'کۆمۆ',
  'بارما': 'پارما',
  'كالياري': 'کالیاری',
  'هيلاس فيرونا': 'ڤێرۆنا',
  'ليتشي': 'لێچی',
  'باريس سان جيرمان': 'پاریس سان جێرمان',
  'مارسيليا': 'مارسیلیا',
  'موناكو': 'مۆناکۆ',
  'ليون': 'لیۆن',
  'ليل': 'لیل',
  'نيس': 'نیس',
  'لانس': 'لێنس',
  'رين': 'ڕێن',
  'بريست': 'برێست',
  'ستراسبورغ': 'ستراسبۆرگ',
  'تولوز': 'تولوز',
  'نانت': 'نانت',
  'رانس': 'ڕێیمس',
  'أوكسير': 'ئۆکسێر',
  'بايرن ميونخ': 'بایەرن میونشن',
  'باير ليفركوزن': 'بایەر لیڤەرکوزن',
  'بوروسيا دورتموند': 'بروسیا دۆرتمۆند',
  'لايبزيغ': 'لایبزیگ',
  'شتوتغارت': 'شتوتگارت',
  'آينتراخت فرانكفورت': 'فرانکفۆرت',
  'أينتراخت فرانكفورت': 'فرانکفۆرت',
  'فرايبورغ': 'فرایبۆرگ',
  'فولفسبورغ': 'وڵفسبۆرگ',
  'فيردر بريمن': 'ڤێردەر برێمەن',
  'بوروسيا مونشنغلادباخ': 'مۆنشنگلادباخ',
  'هوفنهايم': 'هۆفێنهایم',
  'ماينز': 'ماینز',
  'أوغسبورغ': 'ئاوگسبۆرگ',
  'بوخوم': 'بۆخوم',
  'هايدنهايم': 'هایدنهایم',
  'يونيون برلين': 'یونیۆن بەرلین',
  'سانت باولي': 'سانت پاولی',
  'جلطة سراي': 'گالاتاسارای',
  'غلطة سراي': 'گالاتاسارای',
  'فنربخشة': 'فەنەرباخچە',
  'فنربخشه': 'فەنەرباخچە',
  'بشكتاش': 'بێشیکتاش',
  'طرابزون سبور': 'ترابزۆن سپۆر',
  'باشاك شهير': 'باشاک شەهیر',
  'أضنة ديمير سبور': 'ئادانا دێمیرسپۆر',
  'قاسم باشا': 'قاسم پاشا',
  'قونيا سبور': 'کۆنیا سپۆر',
  'سامسون سبور': 'سامسۆن سپۆر',
  'جوزتيبي': 'گۆزتێپێ',
  'أيوب سبور': 'ئەیوب سپۆر',
  'سيفاس سبور': 'سیڤاس سپۆر',
  'أنطاليا سبور': 'ئەنتالیا سپۆر',
  'ألانيا سبور': 'ئالانیا سپۆر',
  'غازي عنتاب': 'غازی عەنتاب',
  'تشيكور ريزا سبور': 'ڕیزە سپۆر',
  'هاتاي سبور': 'هاتای سپۆر',
  'قيصري سبور': 'قەیسەری سپۆر',
  // Saudi Pro League
  'الهلال': 'هیلال',
  'النصر': 'نەسر',
  'الاتحاد': 'ئیتیحاد',
  'الأهلي': 'ئەهلی',
  'الشباب': 'شەباب',
  'الاتفاق': 'ئیتفاق',
  'القادسية': 'قادسیا',
  'التعاون': 'تەعاون',
  'الفتح': 'فەتح',
  'الرائد': 'ڕائید',
  'ضمك': 'زەمەک',
  'الوحدة': 'وەحدە',
  'الفيحاء': 'فەیحا',
  'الأخدود': 'ئەخدوود',
  'الرياض': 'ڕیاز',
  'الخليج': 'خەلیج',
  'العروبة': 'عورووبە',
  'الخلود': 'خلوود',
  // American MLS
  'إنتر ميامي': 'ئینتەر میامی',
  'انتر ميامي': 'ئینتەر میامی',
  'لوس أنجلوس إف سي': 'لۆس ئەنجلس',
  'لوس أنجلوس': 'لۆس ئەنجلس',
  'لوس أنجلوس غالاكسي': 'ئێڵ ئەی گالاکسی',
  'لوس أنجلوس جالاكسي': 'ئێڵ ئەی گالاکسی',
  'نيويورك سيتي': 'نیویۆرک سیتی',
  'نيويورك ريد بولز': 'نیویۆرک ڕێد بوڵز',
  'أتلانتا يونايتد': 'ئەتلانتا یونایتد',
  'سياتل ساوندرز': 'سیاتڵ ساوندەرز',
  'كولومبوس كرو': 'کۆڵۆمبۆس کرو',
  'سينسيناتي': 'سینسیناتی',
  'أورلاندو سيتي': 'ئۆرلاندۆ سیتی',
  'فيلادلفيا يونيون': 'فیلادێلفیا یونیۆن',
  'سان دييغو': 'سان دیێگۆ',
};

export function toKurdishFrom365(name: string): string {
  const clean = (name || '').trim();
  if (CLUB_NAMES_KU[clean]) return CLUB_NAMES_KU[clean];
  return clean
    .replace(/يونايتد/g, 'یونایتد')
    .replace(/سيتي/g, 'سیتی')
    .replace(/سبور/g, 'سپۆر')
    .replace(/ك/g, 'ک')
    .replace(/ى/g, 'ی')
    .replace(/ة$/g, 'ە');
}

export function defaultTvChannelForLeague(appLeagueId: number): string {
  switch (appLeagueId) {
    case 542:
      return 'وەرزشی عێراق';
    case 39:
    case 140:
    case 78:
    case 61:
    case 2:
      return 'beIN Sports';
    case 135:
      return 'ئەبوزەبی سپۆرت';
    case 203:
      return 'beIN Sports TR';
    case 307:
      return 'SSC سپۆرت';
    case 253:
      return 'Apple TV';
    default:
      return 'beIN Sports';
  }
}

function competitorLogoUrl(id?: number, imageVersion = 1): string | undefined {
  if (!id) return undefined;
  return `https://imagecache.365scores.com/image/upload/f_png,w_80,h_80,c_limit,q_auto:eco,dpr_2,d_Competitors:default1.png/v${imageVersion || 1}/Competitors/${id}`;
}

function leagueLogoUrl(id?: number, imageVersion = 1): string | undefined {
  if (!id) return undefined;
  return `https://imagecache.365scores.com/image/upload/f_png,w_80,h_80,c_limit,q_auto:eco,dpr_2/v${imageVersion || 1}/Competitions/${id}`;
}

function normalizeHex(color?: string, fallback = '#0ea5e9'): string {
  if (!color) return fallback;
  const c = color.replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(c)) return `#${c}`;
  return fallback;
}

function to365Date(yyyyMmDd: string): string {
  const [y, m, d] = yyyyMmDd.split('-');
  if (!y || !m || !d) return '';
  return `${d}/${m}/${y}`;
}

function formatBaghdad(iso: string): { dateKey: string; timeStr: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { dateKey: '', timeStr: '00:00' };
  try {
    const dateKey = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Baghdad',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
    const timeStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Baghdad',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
    return { dateKey, timeStr };
  } catch {
    return { dateKey: iso.slice(0, 10), timeStr: iso.slice(11, 16) || '00:00' };
  }
}

interface S365Competitor {
  id: number;
  name: string;
  symbolicName?: string;
  score?: number;
  imageVersion?: number;
  color?: string;
  awayColor?: string;
}

interface S365Competition {
  id: number;
  name: string;
  countryId?: number;
  color?: string;
  imageVersion?: number;
  hasStandings?: boolean;
  totalGames?: number;
  liveGames?: number;
  popularityRank?: number;
}

interface S365Country {
  id: number;
  name: string;
}

interface S365Game {
  id: number;
  competitionId: number;
  competitionDisplayName?: string;
  roundName?: string;
  roundNum?: number;
  startTime: string;
  statusGroup: number; // 2=scheduled, 3=live, 4=finished
  statusText?: string;
  gameTime?: number;
  gameTimeDisplay?: string;
  homeCompetitor: S365Competitor;
  awayCompetitor: S365Competitor;
  venue?: { name?: string };
  tvNetworks?: Array<{ name?: string }>;
}

function mapStatusLabel(g: S365Game, timeStr: string): { status: 'live' | 'upcoming' | 'finished'; statusLabel: string; minute?: number } {
  if (g.statusGroup === 3) {
    const txt = (g.statusText || '').trim();
    const clk = (g.gameTimeDisplay || '').trim();
    const statusLabel =
      txt.includes('بين الشوطين') || txt.includes('استراحة')
        ? 'پشووی گێم'
        : clk || (g.gameTime && g.gameTime > 0 ? `${g.gameTime}'` : 'زیندوو');
    return { status: 'live', statusLabel, minute: g.gameTime && g.gameTime > 0 ? g.gameTime : undefined };
  }
  if (g.statusGroup === 4) {
    return { status: 'finished', statusLabel: 'کۆتاییهاتوو', minute: 90 };
  }
  return { status: 'upcoming', statusLabel: timeStr };
}

export function getDiscovered365Leagues(baseLeagues: LeagueInfo[]): LeagueInfo[] {
  return [...baseLeagues]
    .map((l) => {
      const compId = SCORES365_COMP_MAP[l.id];
      return {
        ...l,
        logo: l.logo || (compId ? leagueLogoUrl(compId, 1) : undefined),
      };
    })
    .sort((a, b) => {
      const ca = to365CompId(a.id) ?? 999999;
      const cb = to365CompId(b.id) ?? 999999;
      const pa = FEATURED_COMP_PRIORITY[ca] ?? 999;
      const pb = FEATURED_COMP_PRIORITY[cb] ?? 999;
      if (pa !== pb) return pa - pb;
      return a.name.localeCompare(b.name);
    });
}

function mapS365Games(
  games: S365Game[],
  baseLeagues: LeagueInfo[],
  compMap: Map<number, S365Competition>,
  countryMap: Map<number, string>,
): MatchItem[] {
  const results: MatchItem[] = [];
  const basePlayers = [
    { num: 1, name: 'گۆڵپارێز', x: 6, y: 50 },
    { num: 2, name: 'بەرگریکار', x: 20, y: 18 },
    { num: 4, name: 'بەرگریکار', x: 18, y: 39 },
    { num: 5, name: 'بەرگریکار', x: 18, y: 61 },
    { num: 3, name: 'بەرگریکار', x: 20, y: 82 },
    { num: 8, name: 'ناوەڕاست', x: 35, y: 24 },
    { num: 6, name: 'ناوەڕاست', x: 34, y: 50 },
    { num: 10, name: 'ناوەڕاست', x: 35, y: 76 },
    { num: 7, name: 'هێرشبەر', x: 46, y: 26 },
    { num: 9, name: 'هێرشبەر', x: 49, y: 50 },
    { num: 11, name: 'هێرشبەر', x: 46, y: 74 },
  ];

  for (const g of games) {
    // Strictly keep only the 7 requested leagues!
    const appLeagueId = toAppLeagueId(g.competitionId);
    if (appLeagueId === null) continue;

    const comp = compMap.get(g.competitionId);
    const knownMeta = baseLeagues.find((l) => l.id === appLeagueId);
    const countryName = knownMeta?.country || (comp?.countryId ? countryMap.get(comp.countryId) || 'جیهانی' : 'جیهانی');
    const leagueName = knownMeta?.name || comp?.name || g.competitionDisplayName || 'خولی تۆپی پێ';
    const leagueColor = knownMeta?.color || normalizeHex(comp?.color, '#0ea5e9');
    const leagueLogo = knownMeta?.logo || leagueLogoUrl(g.competitionId, comp?.imageVersion || 1);

    const { dateKey, timeStr } = formatBaghdad(g.startTime);
    const { status, statusLabel, minute } = mapStatusLabel(g, timeStr);
    const hScore = typeof g.homeCompetitor.score === 'number' && g.homeCompetitor.score >= 0 ? g.homeCompetitor.score : null;
    const aScore = typeof g.awayCompetitor.score === 'number' && g.awayCompetitor.score >= 0 ? g.awayCompetitor.score : null;

    const homeName = toKurdishFrom365(g.homeCompetitor.name);
    const awayName = toKurdishFrom365(g.awayCompetitor.name);

    results.push({
      id: g.id,
      leagueId: appLeagueId,
      leagueName,
      leagueCountry: countryName,
      leagueLogo,
      leagueColor,
      isCup: knownMeta?.isCup ?? /كأس|cup|جام/i.test(leagueName),
      round: g.roundNum ? `گەڕی ${g.roundNum}` : g.roundName || leagueName,
      dateKey,
      isoTime: g.startTime,
      baghdadTime: timeStr,
      status,
      statusLabel,
      minute,
      homeTeam: {
        id: g.homeCompetitor.id,
        name: homeName,
        shortName: (g.homeCompetitor.symbolicName || homeName.slice(0, 3)).slice(0, 3),
        logo: competitorLogoUrl(g.homeCompetitor.id, g.homeCompetitor.imageVersion),
        primaryColor: normalizeHex(g.homeCompetitor.color, '#0ea5e9'),
        secondaryColor: normalizeHex(g.homeCompetitor.awayColor, '#0f172a'),
      },
      awayTeam: {
        id: g.awayCompetitor.id,
        name: awayName,
        shortName: (g.awayCompetitor.symbolicName || awayName.slice(0, 3)).slice(0, 3),
        logo: competitorLogoUrl(g.awayCompetitor.id, g.awayCompetitor.imageVersion),
        primaryColor: normalizeHex(g.awayCompetitor.color, '#ef4444'),
        secondaryColor: normalizeHex(g.awayCompetitor.awayColor, '#0f172a'),
      },
      homeScore: status === 'upcoming' ? null : (hScore ?? 0),
      awayScore: status === 'upcoming' ? null : (aScore ?? 0),
      stadium: g.venue?.name || '',
      referee: 'دیارینەکراوە',
      tvChannel: g.tvNetworks?.[0]?.name?.trim() || defaultTvChannelForLeague(appLeagueId),
      events: [],
      tracker:
        status === 'live'
          ? {
              ballX: 50,
              ballY: 50,
              possessionHome: 50,
              shotsHome: 0,
              shotsAway: 0,
              cornersHome: 0,
              cornersAway: 0,
              xgHome: 0,
              xgAway: 0,
              pressureLabel: `${statusLabel} · ${leagueName}`,
              lastAlert: `${homeName} ${hScore ?? 0} - ${aScore ?? 0} ${awayName}`,
              lastAlertType: 'attack',
              homePlayers: basePlayers,
              awayPlayers: basePlayers.map((p) => ({
                num: p.num + 11,
                name: p.name,
                x: 100 - p.x,
                y: 100 - p.y,
              })),
            }
          : undefined,
    });
  }
  return results;
}

/**
 * Fetches real football matches from 365Scores strictly for the 7 allowed leagues.
 */
export async function fetch365Matches(
  leagues: LeagueInfo[],
  dateParam?: string,
  todayDate?: string,
): Promise<MatchItem[]> {
  try {
    const isExactDate = Boolean(dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam));
    let startDate = '';
    let endDate = '';

    if (isExactDate) {
      startDate = to365Date(dateParam!);
      endDate = startDate;
    } else {
      const base = todayDate && /^\d{4}-\d{2}-\d{2}$/.test(todayDate)
        ? new Date(`${todayDate}T12:00:00Z`)
        : new Date();
      // Window of recent + upcoming games across the 7 leagues so active fixtures always show
      const s = new Date(base.getTime() - 5 * 86400_000);
      const e = new Date(base.getTime() + 12 * 86400_000);
      const fmt = (dt: Date) =>
        `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}/${dt.getUTCFullYear()}`;
      startDate = fmt(s);
      endDate = fmt(e);
    }

    const compFilter = ALLOWED_365_COMP_IDS.join(',');
    const url = `${SCORES365_BASE}/games/allscores/?appTypeId=5&langId=27&timezoneName=Asia/Baghdad&userCountryId=114&sports=1&competitions=${compFilter}&startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`;

    let resp: Response | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        resp = await fetch(url, {
          headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(attempt === 0 ? 5500 : 7500),
        });
        if (resp.ok) break;
      } catch {
        if (attempt === 1) throw new Error('365Scores matches request timed out');
      }
    }
    if (!resp || !resp.ok) {
      console.warn(`[KurdSport] 365Scores HTTP ${resp?.status ?? 0} for matches`);
      return [];
    }
    const data = (await resp.json()) as {
      games?: S365Game[];
      competitions?: S365Competition[];
      countries?: S365Country[];
    };
    const compMap = new Map<number, S365Competition>();
    for (const c of data.competitions || []) compMap.set(c.id, c);
    const countryMap = new Map<number, string>();
    for (const c of data.countries || []) countryMap.set(c.id, c.name);

    const mapped = mapS365Games(data.games || [], leagues, compMap, countryMap);
    const byId = new Map<number, MatchItem>();
    for (const m of mapped) {
      if (isExactDate && m.dateKey !== dateParam) continue;
      byId.set(m.id, m);
    }

    const list = Array.from(byId.values()).sort((a, b) => {
      // Live games ALWAYS first, then upcoming, then finished; within each, favorite leagues first!
      const rank = (s: MatchItem['status']) => (s === 'live' ? 0 : s === 'upcoming' ? 1 : 2);
      const rDiff = rank(a.status) - rank(b.status);
      if (rDiff !== 0) return rDiff;
      const pa = FEATURED_COMP_PRIORITY[to365CompId(a.leagueId) ?? 999999] ?? 999;
      const pb = FEATURED_COMP_PRIORITY[to365CompId(b.leagueId) ?? 999999] ?? 999;
      if (pa !== pb) return pa - pb;
      return a.isoTime.localeCompare(b.isoTime);
    });

    console.log(`[KurdSport] 365Scores 7-league feed fetched ${list.length} matches (${isExactDate ? dateParam : `${startDate}..${endDate}`}).`);
    return list;
  } catch (err) {
    console.error('[KurdSport] 365Scores matches failed:', err instanceof Error ? err.message : err);
    return [];
  }
}

interface S365StandingRow {
  position: number;
  gamePlayed: number;
  gamesWon: number;
  gamesEven: number;
  gamesLost: number;
  for: number;
  against: number;
  ratio: number;
  points: number;
  recentForm?: number[];
  competitor: S365Competitor;
}

export async function fetch365Standings(appLeagueId: number): Promise<StandingRow[] | null> {
  const compId = to365CompId(appLeagueId);
  if (!compId) return null;

  try {
    const url = `${SCORES365_BASE}/standings/?appTypeId=5&langId=27&timezoneName=Asia/Baghdad&userCountryId=114&competitions=${compId}`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      standings?: Array<{ rows?: S365StandingRow[] }>;
    };
    const rows = data.standings?.[0]?.rows;
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const total = rows.length;
    const mapped: StandingRow[] = rows.map((r) => {
      const name = toKurdishFrom365(r.competitor.name);
      const form: Array<'W' | 'D' | 'L'> = (r.recentForm || [])
        .map((n): 'W' | 'D' | 'L' | null => (n === 1 ? 'W' : n === 2 ? 'D' : n === 0 ? 'L' : null))
        .filter((x): x is 'W' | 'D' | 'L' => x !== null)
        .slice(-5);

      return {
        rank: r.position,
        team: {
          id: r.competitor.id,
          name,
          shortName: (r.competitor.symbolicName || name.slice(0, 3)).slice(0, 3),
          logo: competitorLogoUrl(r.competitor.id, r.competitor.imageVersion),
          primaryColor: normalizeHex(r.competitor.color, '#0ea5e9'),
          secondaryColor: normalizeHex(r.competitor.awayColor, '#0f172a'),
        },
        played: r.gamePlayed ?? 0,
        win: r.gamesWon ?? 0,
        draw: r.gamesEven ?? 0,
        loss: r.gamesLost ?? 0,
        goalsFor: r.for ?? 0,
        goalsAgainst: r.against ?? 0,
        goalsDiff: r.ratio ?? (r.for - r.against),
        points: r.points ?? 0,
        form,
        zone:
          r.position <= 4
            ? 'champions'
            : r.position === 5
              ? 'europa'
              : r.position >= total - 2 && total >= 10
                ? 'relegation'
                : 'none',
      };
    });

    mapped.sort((a, b) => a.rank - b.rank);
    console.log(`[KurdSport] 365Scores standings fetched ${mapped.length} rows for comp ${compId}.`);
    return mapped;
  } catch (err) {
    console.error(`[KurdSport] 365Scores standings failed for ${appLeagueId}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

export type {
  MatchDetailEvent,
  MatchDetailLineupPlayer,
  MatchDetailStat,
  MatchFullDetail,
};

function toKurdishStatName(raw: string): string {
  const s = (raw || '').trim();
  const map: Record<string, string> = {
    'الاستحواذ': 'خاوەندارێتی تۆپ',
    'إجمالي التسديدات': 'کۆی لێدانەکان',
    'تسديدات على المرمى': 'لێدان بۆ گۆڵ',
    'تسديدات خارج المرمى': 'لێدانی دەرەوەی گۆڵ',
    'تسديدات تم التصدي لها': 'لێدانی بەرگەگیراو',
    'الضربات الركنية': 'کۆرنەرەکان',
    'الركنيات': 'کۆرنەرەکان',
    'الأخطاء': 'هەڵەکان',
    'أخطاء': 'هەڵەکان',
    'البطاقات الصفراء': 'کارتی زەرد',
    'البطاقات الحمراء': 'کارتی سوور',
    'التسللات': 'ئۆفسایدەکان',
    'التسلل': 'ئۆفساید',
    'التصديات': 'گێڕانەوەکانی گۆڵپارێز',
    'حراسة المرمى': 'گێڕانەوەکانی گۆڵپارێز',
    'التمريرات': 'پاسەکان',
    'إجمالي التمريرات': 'کۆی پاسەکان',
    'التمريرات الدقيقة': 'پاسە دروستەکان',
    'تمريرات ناجحة': 'پاسە دروستەکان',
    'هجمات خطيرة': 'هێرشی مەترسیدار',
    'الفرص الخطيرة': 'هەلە مەترسیدارەکان',
    'فرص خطيرة': 'هەلە مەترسیدارەکان',
    'الأهداف المتوقعة': 'گۆڵی چاوەڕوانکراو (xG)',
    'ضربات حرة': 'لێدانی ئازاد',
    'رميات التماس': 'هاویشتنی دەرەوە',
    'ضربات المرمى': 'لێدانی گۆڵ',
  };
  if (map[s]) return map[s];
  return s;
}

function toKurdishEventTypeName(type: MatchDetailEvent['type'], raw: string): string {
  if (type === 'goal') return 'گۆڵ';
  if (type === 'yellow') return 'کارتی زەرد';
  if (type === 'red') return 'کارتی سوور';
  if (type === 'sub') return 'گۆڕانکاری';
  const s = (raw || '').trim();
  if (/ضربة جزاء|ركلة جزاء/.test(s)) return 'پێناڵتی';
  if (/ضائعة|مهدرة/.test(s)) return 'هەلی لەدەستچوو';
  return s || 'ڕووداو';
}

function toKurdishLineupPosition(raw: string): string {
  const s = (raw || '').trim();
  if (/حارس/.test(s)) return 'گۆڵپارێز';
  if (/دفاع|ظهير|مدافع/.test(s)) return 'بەرگریکار';
  if (/وسط|ارتكاز|محور|صانع/.test(s)) return 'ناوەڕاست';
  if (/هجوم|مهاجم|جناح/.test(s)) return 'هێرشبەر';
  return s;
}

function toKurdishStatusText(raw: string): string {
  const s = (raw || '').trim();
  if (/انتهت/.test(s)) return 'کۆتاییهاتوو';
  if (/استراحة|بين الشوطين/.test(s)) return 'پشوو';
  if (/الشوط الأول/.test(s)) return 'گێمی یەکەم';
  if (/الشوط الثاني/.test(s)) return 'گێمی دووەم';
  if (/إضافي/.test(s)) return 'کاتی زیادکراو';
  if (/ترجيح/.test(s)) return 'پێناڵتی';
  if (/لم تبدأ/.test(s)) return 'دەستی پێنەکردووە';
  if (/مؤجلة/.test(s)) return 'دواخراوە';
  return s;
}

async function fetchJsonDataWithRetry<T>(url: string, timeoutMs = 10000): Promise<T | null> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const resp = await fetch(url, {
        headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (resp.status >= 400 && resp.status < 500) return null;
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      return (await resp.json()) as T;
    } catch {
      if (attempt === 2) return null;
      await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
    }
  }
  return null;
}

function athletePhotoUrl(athleteId?: number, imageVersion = 1): string | undefined {
  if (!athleteId) return undefined;
  return `https://imagecache.365scores.com/image/upload/f_png,w_128,h_128,c_limit,q_auto:eco,dpr_2,d_Athletes:default.png/v${imageVersion || 1}/Athletes/${athleteId}`;
}

function toKurdishTacticalRole(rawShort?: string, rawAr?: string, posId?: number): string {
  const s = (rawShort || '').trim().toLowerCase();
  const map: Record<string, string> = {
    'goalkeeper': 'گۆڵپارێز',
    'centre back': 'بەرگریکاری ناوەند',
    'center back': 'بەرگریکاری ناوەند',
    'left back': 'بەرگریکاری چەپ',
    'right back': 'بەرگریکاری ڕاست',
    'left wing back': 'باڵی بەرگری چەپ',
    'right wing back': 'باڵی بەرگری ڕاست',
    'defensive midfield': 'ناوەڕاستی بەرگریکار',
    'central midfield': 'ناوەڕاست',
    'left midfield': 'ناوەڕاستی چەپ',
    'right midfield': 'ناوەڕاستی ڕاست',
    'attacking midfield': 'ناوەڕاستی هێرشبەر',
    'left winger': 'باڵی چەپ',
    'right winger': 'باڵی ڕاست',
    'left forward': 'هێرشبەری چەپ',
    'right forward': 'هێرشبەری ڕاست',
    'centre forward': 'هێرشبەری ناوەند',
    'striker': 'هێرشبەر',
    'second striker': 'هێرشبەری دووەم',
    'coach': 'ڕاهێنەر',
  };
  if (map[s]) return map[s];
  if (posId === 1) return 'گۆڵپارێز';
  if (posId === 2) return 'بەرگریکار';
  if (posId === 3) return 'ناوەڕاست';
  if (posId === 4) return 'هێرشبەر';
  return toKurdishLineupPosition(rawAr || '');
}

function toKurdishPlayerStatLabel(rawName: string): string {
  const s = (rawName || '').trim();
  const map: Record<string, string> = {
    'الدقائق': 'خولەک',
    'الأهداف': 'گۆڵ',
    'صناعة': 'ئەسیست',
    'أهداف متوقعة': 'xG',
    'صناعة أهداف متوقعة': 'xA',
    'إجمالي التسديدات': 'لێدان',
    'تسديدات على المرمى': 'لێدان بۆ گۆڵ',
    'تمريرات صحيحة': 'پاسی دروست',
    'صناعة فرص': 'دروستکردنی هەل',
    'اللمسات': 'لێدان لە تۆپ',
    'تدخلات ناجحة': 'تەدەخول',
    'اعتراضات': 'بڕینی تۆپ',
    'تشتيت كرات': 'پاککردنەوە',
    'استعادة الكرة': 'وەرگرتنەوەی تۆپ',
    'التصديات': 'گێڕانەوە',
    'كسب التحامات هوائية': 'بەرکەوتنی ئاسمانی',
    'كسب التحامات أرضية': 'بەرکەوتنی زەوی',
    'مراوغات ناجحة': 'دریبڵینگ',
    'أخطاء ارتُكبت': 'هەڵە',
    'أخطاء حصل عليها': 'فۆڵی وەرگیراو',
  };
  return map[s] || '';
}

function toPositionGroup(
  posId: number | undefined,
  status: number | undefined,
  rawPos: string,
): MatchDetailLineupPlayer['positionGroup'] {
  if (status === 4) return 'coach';
  if (posId === 1 || /حارس|goalkeeper/i.test(rawPos)) return 'gk';
  if (posId === 2 || /دفاع|مدافع|defender|back/i.test(rawPos)) return 'def';
  if (posId === 3 || /وسط|ارتكاز|محور|صانع|midfield/i.test(rawPos)) return 'mid';
  return 'fwd';
}

interface S365LineupMember {
  id: number;
  status?: number;
  statusText?: string;
  jerseyNumber?: number;
  ranking?: number;
  position?: { id?: number; name?: string; shortName?: string };
  formation?: { id?: number; name?: string; shortName?: string };
  yardFormation?: {
    line?: number;
    fieldPosition?: number;
    fieldLine?: number;
    fieldSide?: number;
  };
  heatMap?: string;
  stats?: Array<{ type?: number; value?: string; name?: string; isTop?: boolean }>;
}

/**
 * Fetches full live match detail (events, stats, tactical lineups with photos & ratings, venue) from 365Scores.
 */
export async function fetch365MatchDetail(gameId: number): Promise<MatchFullDetail | null> {
  try {
    type GameDetailPayload = {
      game?: {
        id: number;
        statusGroup?: number;
        statusText?: string;
        gameTimeDisplay?: string;
        venue?: { name?: string };
        homeCompetitor?: {
          id: number;
          score?: number;
          lineups?: { status?: string; formation?: string; members?: S365LineupMember[] };
        };
        awayCompetitor?: {
          id: number;
          score?: number;
          lineups?: { status?: string; formation?: string; members?: S365LineupMember[] };
        };
        members?: Array<{
          id: number;
          athleteId?: number;
          name?: string;
          shortName?: string;
          jerseyNumber?: number;
          imageVersion?: number;
        }>;
        events?: Array<{
          order?: number;
          competitorId?: number;
          gameTime?: number;
          gameTimeDisplay?: string;
          playerId?: number;
          extraPlayers?: number[];
          eventType?: { id?: number; name?: string };
        }>;
      };
    };

    type GameStatsPayload = {
      statistics?: Array<{
        id: number;
        name: string;
        competitorId: number;
        value: string;
        valuePercentage?: number;
      }>;
    };

    const [dj, sj] = await Promise.all([
      fetchJsonDataWithRetry<GameDetailPayload>(
        `${SCORES365_BASE}/game/?appTypeId=5&langId=27&timezoneName=Asia/Baghdad&gameId=${gameId}`,
        10000,
      ),
      fetchJsonDataWithRetry<GameStatsPayload>(
        `${SCORES365_BASE}/game/stats/?appTypeId=5&langId=27&games=${gameId}`,
        8000,
      ),
    ]);

    if (!dj) return null;

    const g = dj.game;
    if (!g) return null;

    const memberMap = new Map<
      number,
      { name: string; shortName: string; jerseyNumber: number; athleteId?: number; imageVersion?: number }
    >();
    for (const m of g.members || []) {
      const fullName = (m.name || m.shortName || 'یاریزان').trim();
      const short = (m.shortName || fullName.split(/\s+/).slice(-1)[0] || fullName).trim();
      memberMap.set(m.id, {
        name: fullName,
        shortName: short,
        jerseyNumber: m.jerseyNumber || 0,
        athleteId: m.athleteId,
        imageVersion: m.imageVersion,
      });
    }

    // Track per-player match events (goals, assists, cards, substitutions)
    const eventMetaByPlayer = new Map<
      number,
      { goals: number; assists: number; yellowCards: number; redCards: number; subInMinute?: string; subOutMinute?: string }
    >();
    const ensureEventMeta = (pid: number) => {
      if (!eventMetaByPlayer.has(pid)) {
        eventMetaByPlayer.set(pid, { goals: 0, assists: 0, yellowCards: 0, redCards: 0 });
      }
      return eventMetaByPlayer.get(pid)!;
    };

    const homeId = g.homeCompetitor?.id;
    const events: MatchDetailEvent[] = (g.events || []).map((ev, idx) => {
      const etId = ev.eventType?.id || 0;
      const etName = ev.eventType?.name || '';
      const minuteLabel = ev.gameTimeDisplay || (ev.gameTime ? `${ev.gameTime}'` : '');
      const type: MatchDetailEvent['type'] =
        etId === 1 || /هدف|گۆڵ/i.test(etName)
          ? 'goal'
          : etId === 2 || /صفراء/i.test(etName)
            ? 'yellow'
            : etId === 3 || /حمراء/i.test(etName)
              ? 'red'
              : etId === 1000 || /تبديل/i.test(etName)
                ? 'sub'
                : 'other';

      if (ev.playerId) {
        const em = ensureEventMeta(ev.playerId);
        if (type === 'goal') {
          em.goals += 1;
          const assistId = ev.extraPlayers?.[0];
          if (assistId) ensureEventMeta(assistId).assists += 1;
        } else if (type === 'yellow') {
          em.yellowCards += 1;
        } else if (type === 'red') {
          em.redCards += 1;
        } else if (type === 'sub') {
          // 365Scores convention: playerId = coming IN, extraPlayers[0] = going OUT
          em.subInMinute = minuteLabel;
          const outId = ev.extraPlayers?.[0];
          if (outId) ensureEventMeta(outId).subOutMinute = minuteLabel;
        }
      }

      const player = ev.playerId ? memberMap.get(ev.playerId)?.name || '' : '';
      const extraId = ev.extraPlayers?.[0];
      const extra = extraId ? memberMap.get(extraId)?.name : undefined;
      return {
        id: `ev-${ev.order ?? idx}-${ev.gameTime ?? idx}`,
        minute: minuteLabel,
        type,
        typeName: toKurdishEventTypeName(type, etName),
        team: ev.competitorId === homeId ? 'home' : 'away',
        playerName: player,
        extraPlayerName: extra,
      };
    });

    const PRIORITY_STAT_TYPES = [30, 27, 26, 3, 4, 46, 19, 45, 39, 40, 41, 86, 76, 78, 56, 55];

    const mapLineup = (members?: S365LineupMember[]): MatchDetailLineupPlayer[] =>
      (members || []).map((m) => {
        const info = memberMap.get(m.id);
        const evMeta = eventMetaByPlayer.get(m.id);
        const rawStatus = m.status ?? 2;
        const status: MatchDetailLineupPlayer['status'] =
          rawStatus === 1
            ? 'starter'
            : rawStatus === 4
              ? 'coach'
              : rawStatus === 3
                ? 'missing'
                : 'bench';

        const posGroup = toPositionGroup(
          m.position?.id,
          m.status,
          m.position?.shortName || m.position?.name || '',
        );

        const rawRating = typeof m.ranking === 'number' && m.ranking > 0 && m.ranking <= 10 ? Number(m.ranking.toFixed(1)) : null;

        const minsStat = (m.stats || []).find((s) => s.type === 30)?.value;
        const pickedStats: MatchDetailLineupPlayerStat[] = [];
        for (const t of PRIORITY_STAT_TYPES) {
          if (t === 30) continue; // shown separately as minutes
          const found = (m.stats || []).find((s) => s.type === t);
          if (!found?.value || found.value === '0' || found.value === '0.00') continue;
          const label = toKurdishPlayerStatLabel(found.name || '');
          if (!label) continue;
          pickedStats.push({ label, value: found.value });
          if (pickedStats.length >= 6) break;
        }
        // Fallback: if player has goals/assists/saves etc. even with other stat type IDs
        if (pickedStats.length === 0) {
          for (const s of m.stats || []) {
            if (s.type === 30 || !s.value || s.value === '0') continue;
            const label = toKurdishPlayerStatLabel(s.name || '');
            if (!label) continue;
            pickedStats.push({ label, value: s.value });
            if (pickedStats.length >= 6) break;
          }
        }

        const safeHeatMap =
          typeof m.heatMap === 'string' && m.heatMap.startsWith('https://')
            ? m.heatMap
            : undefined;

        return {
          id: m.id,
          athleteId: info?.athleteId,
          name: info?.name || 'یاریزان',
          shortName: info?.shortName || info?.name || 'یاریزان',
          number: m.jerseyNumber || info?.jerseyNumber || 0,
          photo: athletePhotoUrl(info?.athleteId, info?.imageVersion),
          position: toKurdishLineupPosition(m.position?.name || ''),
          positionGroup: posGroup,
          roleName: toKurdishTacticalRole(m.formation?.shortName, m.position?.name, m.position?.id),
          isStarter: status === 'starter',
          status,
          rating: rawRating,
          fieldLine: typeof m.yardFormation?.fieldLine === 'number' ? m.yardFormation.fieldLine : undefined,
          fieldSide: typeof m.yardFormation?.fieldSide === 'number' ? m.yardFormation.fieldSide : undefined,
          line: typeof m.yardFormation?.line === 'number' ? m.yardFormation.line : undefined,
          minutes: minsStat,
          goals: evMeta?.goals ?? 0,
          assists: evMeta?.assists ?? 0,
          yellowCards: evMeta?.yellowCards ?? 0,
          redCards: evMeta?.redCards ?? 0,
          subInMinute: evMeta?.subInMinute,
          subOutMinute: evMeta?.subOutMinute,
          heatMap: safeHeatMap,
          stats: pickedStats,
        };
      });

    const homeLineup = mapLineup(g.homeCompetitor?.lineups?.members);
    const awayLineup = mapLineup(g.awayCompetitor?.lineups?.members);
    const homeCoach = homeLineup.find((p) => p.status === 'coach')?.name;
    const awayCoach = awayLineup.find((p) => p.status === 'coach')?.name;

    // Parse H2H match statistics with accurate 0-0 symmetry and Kurdish labels
    const stats: MatchDetailStat[] = [];
    if (sj?.statistics) {
      const byStatId = new Map<number, { name: string; homeVal?: string; awayVal?: string; homePct?: number }>();
      for (const s of sj.statistics || []) {
        if (!byStatId.has(s.id)) byStatId.set(s.id, { name: s.name });
        const entry = byStatId.get(s.id)!;
        if (s.competitorId === homeId) {
          entry.homeVal = s.value;
          if (typeof s.valuePercentage === 'number') entry.homePct = Math.round(s.valuePercentage * 100);
        } else {
          entry.awayVal = s.value;
        }
      }
      for (const [id, entry] of byStatId.entries()) {
        if (!entry.homeVal && !entry.awayVal) continue;
        const hNum = parseFloat(String(entry.homeVal || '0').replace('%', '')) || 0;
        const aNum = parseFloat(String(entry.awayVal || '0').replace('%', '')) || 0;
        const pct =
          hNum === 0 && aNum === 0
            ? 50
            : hNum + aNum > 0
              ? Math.round((hNum / (hNum + aNum)) * 100)
              : typeof entry.homePct === 'number'
                ? entry.homePct
                : 50;
        stats.push({
          id,
          name: toKurdishStatName(entry.name),
          homeValue: entry.homeVal ?? '0',
          awayValue: entry.awayVal ?? '0',
          homePct: Math.max(0, Math.min(100, pct)),
        });
      }
    }

    const htStage = Array.isArray((g as { stages?: Array<{ id?: number; homeCompetitorScore?: number; awayCompetitorScore?: number }> }).stages)
      ? (g as { stages?: Array<{ id?: number; homeCompetitorScore?: number; awayCompetitorScore?: number }> }).stages?.find((s) => s.id === 7)
      : undefined;
    const halftimeScore =
      htStage &&
      typeof htStage.homeCompetitorScore === 'number' &&
      htStage.homeCompetitorScore >= 0 &&
      typeof htStage.awayCompetitorScore === 'number' &&
      htStage.awayCompetitorScore >= 0
        ? `${htStage.homeCompetitorScore} - ${htStage.awayCompetitorScore}`
        : undefined;
    const rawCap = (g.venue as { capacity?: number } | undefined)?.capacity;
    const venueCapacity = typeof rawCap === 'number' && rawCap > 0 ? rawCap : undefined;

    return {
      gameId: g.id,
      venue: g.venue?.name || '',
      venueCapacity,
      halftimeScore,
      statusText: toKurdishStatusText(g.statusText || ''),
      gameTimeDisplay: g.gameTimeDisplay || toKurdishStatusText(g.statusText || ''),
      homeScore: typeof g.homeCompetitor?.score === 'number' && g.homeCompetitor.score >= 0 ? g.homeCompetitor.score : null,
      awayScore: typeof g.awayCompetitor?.score === 'number' && g.awayCompetitor.score >= 0 ? g.awayCompetitor.score : null,
      events,
      stats: stats.slice(0, 14),
      homeLineup,
      awayLineup,
      homeFormation: g.homeCompetitor?.lineups?.formation || '',
      awayFormation: g.awayCompetitor?.lineups?.formation || '',
      homeCoach,
      awayCoach,
      lineupStatus: g.homeCompetitor?.lineups?.status || '',
    };
  } catch (err) {
    console.warn(`[KurdSport] 365Scores game detail unavailable for ${gameId}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

/**
 * Fetches real top scorers & assists from 365Scores for ANY competition (including Iraq Stars League!).
 */
export async function fetch365Players(appLeagueId: number): Promise<PlayerStat[]> {
  const targetIds = appLeagueId === 0 ? [542, 203, 140, 39, 135, 78, 61, 307, 253] : [appLeagueId];
  const compEntries = targetIds
    .map((id) => ({ appId: id, compId: to365CompId(id) }))
    .filter((x): x is { appId: number; compId: number } => Boolean(x.compId));

  if (compEntries.length === 0) return [];

  const fetched = await Promise.all(
    compEntries.map(async ({ appId, compId }) => {
      try {
        const resp = await fetch(`${SCORES365_BASE}/stats/?appTypeId=5&langId=27&competitions=${compId}`, {
          headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(8000),
        });
        if (!resp.ok) return [] as PlayerStat[];
        const data = (await resp.json()) as {
          competitors?: S365Competitor[];
          stats?: {
            athletesStats?: {
              tables?: Array<{
                id: number;
                name: string;
                rows?: Array<{
                  entity?: {
                    id?: number;
                    name?: string;
                    shortName?: string;
                    competitorId?: number;
                    positionName?: string;
                    jerseyNumber?: number;
                    imageVersion?: number;
                  };
                  stats?: Array<{ type?: number; name?: string; value?: string }>;
                }>;
              }>;
            };
          };
        };

        const teamMap = new Map<number, S365Competitor>();
        for (const c of data.competitors || []) teamMap.set(c.id, c);

        const tables = data.stats?.athletesStats?.tables || [];
        const byName = (label: string) => tables.find((t) => (t.name || '').trim() === label);
        const goalsTable = byName('الأهداف');
        const assistsTable = byName('صناعة');
        const ratingTable = byName('تقييم 365');
        const tacklesTable = byName('تدخلات ناجحة');
        const redTable = byName('بطاقات حمراء');
        const yellowTable = byName('بطاقات صفراء');

        const byId = new Map<number, PlayerStat>();
        const ingest = (
          rows: NonNullable<typeof goalsTable>['rows'],
          kind: 'goals' | 'assists' | 'rating' | 'tackles' | 'yellow' | 'red',
        ) => {
          for (const row of (rows || []).slice(0, 15)) {
            const ent = row.entity;
            if (!ent?.id || !ent.name) continue;
            const rawVal = parseFloat(String(row.stats?.[0]?.value || '0')) || 0;
            const intVal = Math.round(rawVal);
            const team = ent.competitorId ? teamMap.get(ent.competitorId) : undefined;
            const teamName = team ? toKurdishFrom365(team.name) : '—';
            let p = byId.get(ent.id);
            if (!p) {
              p = {
                id: ent.id,
                name: ent.name.trim(),
                teamName,
                teamColor: normalizeHex(team?.color, '#0ea5e9'),
                teamShort: (team?.symbolicName || teamName.slice(0, 3)).slice(0, 3),
                leagueId: appId,
                position: ent.positionName || (kind === 'goals' ? 'هێرشبەر' : 'ناوەڕاست'),
                age: 0,
                nationality: '—',
                appearances: 0,
                minutes: 0,
                goals: 0,
                assists: 0,
                rating: 0,
                tackles: 0,
                keyPasses: 0,
                shotsOnTarget: 0,
                yellowCards: 0,
                redCards: 0,
                number: ent.jerseyNumber || 0,
                photo: athletePhotoUrl(ent.id, ent.imageVersion || 1),
                history: [],
              };
              byId.set(ent.id, p);
            }
            if (kind === 'goals') {
              p.goals = Math.max(p.goals, intVal);
              p.shotsOnTarget = p.goals;
            } else if (kind === 'assists') {
              p.assists = Math.max(p.assists, intVal);
              p.keyPasses = p.assists;
            } else if (kind === 'rating') {
              p.rating = Number(rawVal.toFixed(1));
            } else if (kind === 'tackles') {
              p.tackles = Number(rawVal.toFixed(1));
            } else if (kind === 'yellow') {
              p.yellowCards = intVal;
            } else if (kind === 'red') {
              p.redCards = intVal;
            }
          }
        };

        ingest(goalsTable?.rows, 'goals');
        ingest(assistsTable?.rows, 'assists');
        ingest(ratingTable?.rows, 'rating');
        ingest(tacklesTable?.rows, 'tackles');
        ingest(yellowTable?.rows, 'yellow');
        ingest(redTable?.rows, 'red');
        return Array.from(byId.values());
      } catch {
        return [] as PlayerStat[];
      }
    }),
  );

  const combined = fetched.flat().sort((a, b) => b.goals - a.goals || b.assists - a.assists);
  console.log(`[KurdSport] 365Scores stats fetched ${combined.length} real players.`);
  return combined;
}

// Reverse lookup map so Kurdish Sorani/Badini club queries hit 365Scores directly
const KURDISH_TO_ARABIC_SEARCH: Record<string, string> = {};
for (const [arName, kuName] of Object.entries(CLUB_NAMES_KU)) {
  if (!KURDISH_TO_ARABIC_SEARCH[kuName]) {
    KURDISH_TO_ARABIC_SEARCH[kuName] = arName;
  }
}
const EXTRA_KURDISH_ALIASES: Record<string, string> = {
  'هەولیر': 'أربيل',
  'اربیل': 'أربيل',
  'ئەربیل': 'أربيل',
  'دهوك': 'دهوك',
  'زاخو': 'زاخو',
  'شورته': 'الشرطة',
  'زەوڕاء': 'الزوراء',
  'زەورا': 'الزوراء',
  'قوە جەویە': 'القوة الجوية',
  'قوە': 'القوة الجوية',
  'تەلەبە': 'الطلبة',
  'نەوروز': 'نوروز',
  'بەرشە': 'برشلونة',
  'بارسا': 'برشلونة',
  'بەرشەلونا': 'برشلونة',
  'ریال': 'ريال مدريد',
  'ڕیاڵ': 'ريال مدريد',
  'ریال مەدرید': 'ريال مدريد',
  'ئەتلەتیکۆ': 'أتلتيكو مدريد',
  'لیڤەر': 'ليفربول',
  'ئارسێناڵ': 'أرسنال',
  'ئارسنال': 'أرسنال',
  'مان سیتی': 'مانشستر سيتي',
  'سیتی': 'مانشستر سيتي',
  'مان یونایتد': 'مانشستر يونايتد',
  'چێلسی': 'تشيلسي',
  'یوڤی': 'يوفنتوس',
  'ئینتەر': 'إنتر ميلان',
  'میلان': 'إي سي ميلان',
  'ناپولی': 'نابولي',
  'پاریس': 'باريس سان جيرمان',
  'پاریس سان جیرمان': 'باريس سان جيرمان',
  'بایەرن': 'بايرن ميونخ',
  'دۆرتمۆند': 'بوروسيا دورتموند',
  'دورتموند': 'بوروسيا دورتموند',
  'لیڤەرکوزن': 'باير ليفركوزن',
  'گالاتا': 'جلطة سراي',
  'گالاتاسارای': 'جلطة سراي',
  'گالاتاسەرای': 'جلطة سراي',
  'فەنەر': 'فنربخشة',
  'فەنەرباخچە': 'فنربخشة',
  'بێشکتاش': 'بشكتاش',
  'بێشیکتاش': 'بشكتاش',
  'بەشیکتاش': 'بشكتاش',
  'ترابزۆن': 'طرابزون سبور',
  'ترابزون': 'طرابزون سبور',
  'ئامەد': 'آمد سبور',
  'ئامەدسپۆر': 'آمد سبور',
  'آمد': 'آمد سبور',
  // Saudi & MLS clubs
  'هیلال': 'الهلال',
  'الهلال': 'الهلال',
  'نەسر': 'النصر',
  'النصر': 'النصر',
  'ئیتیحاد': 'الاتحاد',
  'ئەهلی': 'الأهلي',
  'ئینتەر میامی': 'إنتر ميامي',
  'میامی': 'إنتر ميامي',
  'گالاکسی': 'لوس أنجلوس جالاكسي',
  'لۆس ئەنجلس': 'لوس أنجلوس',
  // Popular players (Kurdish -> Arabic/English for 365Scores search)
  'مێسی': 'ميسي',
  'ميسي': 'ميسي',
  'ڕۆناڵدۆ': 'رونالدو',
  'رۆناڵدۆ': 'رونالدو',
  'رونالدو': 'رونالدو',
  'مباپێ': 'مبابي',
  'ئێمباپێ': 'مبابي',
  'ئيمباپێ': 'مبابي',
  'مبابي': 'مبابي',
  'هالاند': 'هالاند',
  'سەڵاح': 'محمد صلاح',
  'سەلاح': 'محمد صلاح',
  'صلاح': 'محمد صلاح',
  'ڤینیسیۆس': 'فينيسيوس',
  'ڤینی': 'فينيسيوس',
  'یامال': 'لامين يامال',
  'لامین': 'لامين يامال',
  'لامین یامال': 'لامين يامال',
  'بێلینگهام': 'بيلينجهام',
  'بنزیما': 'بنزيما',
  'بەنزیما': 'بنزيما',
  'نەیمار': 'نيمار',
  'نیمار': 'نيمار',
  'پێدری': 'بيدري',
  'مودریچ': 'مودريتش',
  'مۆدریچ': 'مودريتش',
  'لیڤاندۆڤسکی': 'ليفاندوفسكي',
  'کەین': 'هاري كين',
  'هاری کەین': 'هاري كين',
  'ئۆسیمین': 'أوسيمين',
  'ئەیمەن': 'أيمن حسين',
  'ئەیمەن حوسێن': 'أيمن حسين',
  'عەلی جاسم': 'علي جاسم',
  'دیمبێلی': 'ديمبيلي',
  'ڕافینیا': 'رافينيا',
  'ساکا': 'ساكا',
};

function resolveSearchTerms(rawQuery: string): string[] {
  const q = rawQuery.trim();
  if (!q) return [];
  const lower = q.toLowerCase();
  const terms = new Set<string>();

  if (EXTRA_KURDISH_ALIASES[q]) terms.add(EXTRA_KURDISH_ALIASES[q]);
  if (KURDISH_TO_ARABIC_SEARCH[q]) terms.add(KURDISH_TO_ARABIC_SEARCH[q]);

  for (const [alias, ar] of Object.entries(EXTRA_KURDISH_ALIASES)) {
    if (alias.toLowerCase().includes(lower) || lower.includes(alias.toLowerCase())) {
      terms.add(ar);
    }
  }
  for (const [ku, ar] of Object.entries(KURDISH_TO_ARABIC_SEARCH)) {
    if (ku.toLowerCase().includes(lower) || lower.includes(ku.toLowerCase())) {
      terms.add(ar);
    }
  }
  terms.add(q);
  return Array.from(terms).slice(0, 3);
}

interface S365SearchCompetitor {
  id: number;
  name: string;
  sportId?: number;
  type?: number;
  gender?: number;
  color?: string;
  awayColor?: string;
  imageVersion?: number;
  mainCompetitionId?: number;
  popularityRank?: number;
}

export async function search365Clubs(query: string, baseLeagues: LeagueInfo[]): Promise<ClubSearchResult[]> {
  const terms = resolveSearchTerms(query);
  if (terms.length === 0) return [];

  const isAscii = /^[a-zA-Z0-9\s.'-]+$/.test(query.trim());
  const urls: string[] = [];
  for (const t of terms) {
    urls.push(`${SCORES365_BASE}/search/?appTypeId=5&langId=27&timezoneName=Asia/Baghdad&query=${encodeURIComponent(t)}`);
    if (isAscii) {
      urls.push(`${SCORES365_BASE}/search/?appTypeId=5&langId=1&timezoneName=Asia/Baghdad&query=${encodeURIComponent(t)}`);
    }
  }

  const byId = new Map<number, ClubSearchResult & { _score: number }>();

  const responses = await Promise.all(
    urls.map(async (url) => {
      try {
        const resp = await fetch(url, {
          headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(7000),
        });
        if (!resp.ok) return null;
        return (await resp.json()) as {
          competitors?: S365SearchCompetitor[];
          competitions?: S365Competition[];
          countries?: S365Country[];
        };
      } catch {
        return null;
      }
    }),
  );

  for (const data of responses) {
    if (!data?.competitors) continue;
    const compMap = new Map<number, S365Competition>();
    for (const c of data.competitions || []) compMap.set(c.id, c);

    for (const c of data.competitors) {
      if (c.sportId !== 1) continue;
      if (byId.has(c.id)) continue;

      const appLeagueId = c.mainCompetitionId ? toAppLeagueId(c.mainCompetitionId) : null;
      const leagueMeta = appLeagueId ? baseLeagues.find((l) => l.id === appLeagueId) : undefined;
      const comp = c.mainCompetitionId ? compMap.get(c.mainCompetitionId) : undefined;
      const isWomenOrYouth = /سيدات|تحت|women|u19|u21|u23|\bb\b/i.test(c.name);
      const priorityScore =
        (appLeagueId ? 1000 : 0) +
        (isWomenOrYouth ? -300 : 0) +
        (c.type === 1 ? 100 : 0) +
        Math.max(0, 500 - (c.popularityRank ? Math.min(500, Math.round(c.popularityRank / 10)) : 400));

      byId.set(c.id, {
        id: c.id,
        name: toKurdishFrom365(c.name),
        rawName: c.name,
        logo: competitorLogoUrl(c.id, c.imageVersion),
        primaryColor: normalizeHex(c.color, '#0ea5e9'),
        secondaryColor: normalizeHex(c.awayColor, '#0f172a'),
        competitionId: c.mainCompetitionId,
        leagueId: appLeagueId ?? undefined,
        leagueName: leagueMeta?.name || comp?.name,
        country: leagueMeta?.country,
        _score: priorityScore,
      });
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => b._score - a._score)
    .slice(0, 12)
    .map(({ _score: _, ...rest }) => rest);
}

function mapPositionGroup(posId?: number, posName = ''): ClubSquadPlayer['positionGroup'] {
  if (posId === 1 || /حارس|goalkeeper/i.test(posName)) return 'gk';
  if (posId === 2 || /مدافع|دفاع|defender/i.test(posName)) return 'def';
  if (posId === 3 || /وسط|midfield/i.test(posName)) return 'mid';
  return 'fwd';
}

function mapPositionKurdish(group: ClubSquadPlayer['positionGroup']): string {
  if (group === 'gk') return 'گۆڵپارێز';
  if (group === 'def') return 'بەرگریکار';
  if (group === 'mid') return 'ناوەڕاست';
  return 'هێرشبەر';
}

function mapClubGamesToMatchItems(
  games: S365Game[],
  baseLeagues: LeagueInfo[],
  compMap: Map<number, S365Competition>,
): MatchItem[] {
  return games.map((g) => {
    const appLeagueId = toAppLeagueId(g.competitionId) ?? 3_650_000 + g.competitionId;
    const knownMeta = baseLeagues.find((l) => l.id === appLeagueId);
    const comp = compMap.get(g.competitionId);
    const leagueName = knownMeta?.name || comp?.name || g.competitionDisplayName || 'پاڵەوانێتی';
    const leagueColor = knownMeta?.color || normalizeHex(comp?.color, '#0ea5e9');
    const leagueLogo = knownMeta?.logo || leagueLogoUrl(g.competitionId, comp?.imageVersion || 1);
    const { dateKey, timeStr } = formatBaghdad(g.startTime);
    const { status, statusLabel, minute } = mapStatusLabel(g, timeStr);
    const hScore = typeof g.homeCompetitor.score === 'number' && g.homeCompetitor.score >= 0 ? g.homeCompetitor.score : null;
    const aScore = typeof g.awayCompetitor.score === 'number' && g.awayCompetitor.score >= 0 ? g.awayCompetitor.score : null;
    const homeName = toKurdishFrom365(g.homeCompetitor.name);
    const awayName = toKurdishFrom365(g.awayCompetitor.name);

    return {
      id: g.id,
      leagueId: appLeagueId,
      leagueName,
      leagueCountry: knownMeta?.country || '',
      leagueLogo,
      leagueColor,
      isCup: knownMeta?.isCup ?? false,
      round: g.roundNum ? `گەڕی ${g.roundNum}` : g.roundName || leagueName,
      dateKey,
      isoTime: g.startTime,
      baghdadTime: timeStr,
      status,
      statusLabel,
      minute,
      homeTeam: {
        id: g.homeCompetitor.id,
        name: homeName,
        shortName: (g.homeCompetitor.symbolicName || homeName.slice(0, 3)).slice(0, 3),
        logo: competitorLogoUrl(g.homeCompetitor.id, g.homeCompetitor.imageVersion),
        primaryColor: normalizeHex(g.homeCompetitor.color, '#0ea5e9'),
        secondaryColor: normalizeHex(g.homeCompetitor.awayColor, '#0f172a'),
      },
      awayTeam: {
        id: g.awayCompetitor.id,
        name: awayName,
        shortName: (g.awayCompetitor.symbolicName || awayName.slice(0, 3)).slice(0, 3),
        logo: competitorLogoUrl(g.awayCompetitor.id, g.awayCompetitor.imageVersion),
        primaryColor: normalizeHex(g.awayCompetitor.color, '#ef4444'),
        secondaryColor: normalizeHex(g.awayCompetitor.awayColor, '#0f172a'),
      },
      homeScore: status === 'upcoming' ? null : (hScore ?? 0),
      awayScore: status === 'upcoming' ? null : (aScore ?? 0),
      stadium: g.venue?.name || '',
      referee: 'دیارینەکراوە',
      tvChannel: g.tvNetworks?.[0]?.name?.trim() || defaultTvChannelForLeague(appLeagueId),
      events: [],
    };
  });
}

export async function fetch365TeamProfile(teamId: number, baseLeagues: LeagueInfo[]): Promise<ClubProfile | null> {
  try {
    const [squadResp, resultsResp, fixturesResp] = await Promise.all([
      fetch(`${SCORES365_BASE}/squads/?appTypeId=5&langId=27&competitors=${teamId}`, {
        headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      }).catch(() => null),
      fetch(`${SCORES365_BASE}/games/results/?appTypeId=5&langId=27&timezoneName=Asia/Baghdad&competitors=${teamId}`, {
        headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      }).catch(() => null),
      fetch(`${SCORES365_BASE}/games/fixtures/?appTypeId=5&langId=27&timezoneName=Asia/Baghdad&competitors=${teamId}`, {
        headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      }).catch(() => null),
    ]);

    const squadData = squadResp?.ok
      ? ((await squadResp.json()) as {
          competitors?: S365SearchCompetitor[];
          squads?: Array<{
            athletes?: Array<{
              id: number;
              name: string;
              jerseyNum?: number;
              age?: number;
              height?: number;
              position?: { id?: number; name?: string };
              formationPosition?: { name?: string };
            }>;
          }>;
        })
      : null;

    const resultsData = resultsResp?.ok
      ? ((await resultsResp.json()) as { games?: S365Game[]; competitions?: S365Competition[]; competitors?: S365SearchCompetitor[] })
      : null;

    const fixturesData = fixturesResp?.ok
      ? ((await fixturesResp.json()) as { games?: S365Game[]; competitions?: S365Competition[]; competitors?: S365SearchCompetitor[] })
      : null;

    const clubRaw =
      squadData?.competitors?.find((c) => c.id === teamId) ||
      resultsData?.competitors?.find((c) => c.id === teamId) ||
      fixturesData?.competitors?.find((c) => c.id === teamId);

    if (!clubRaw) return null;

    const compMap = new Map<number, S365Competition>();
    for (const c of [...(resultsData?.competitions || []), ...(fixturesData?.competitions || [])]) {
      compMap.set(c.id, c);
    }

    const appLeagueId = clubRaw.mainCompetitionId ? toAppLeagueId(clubRaw.mainCompetitionId) : null;
    const leagueMeta = appLeagueId ? baseLeagues.find((l) => l.id === appLeagueId) : undefined;

    // Fetch real standing row if club belongs to one of the 7 supported leagues
    let standing: StandingRow | null = null;
    if (appLeagueId) {
      const table = await fetch365Standings(appLeagueId);
      if (table) {
        standing = table.find((r) => r.team.id === teamId) || null;
      }
    }

    const rawAthletes = squadData?.squads?.[0]?.athletes || [];
    const squad: ClubSquadPlayer[] = rawAthletes.map((a) => {
      const group = mapPositionGroup(a.position?.id, a.position?.name || '');
      return {
        id: a.id,
        name: (a.name || '').trim(),
        number: a.jerseyNum || 0,
        age: a.age || 0,
        height: a.height || 0,
        positionGroup: group,
        positionName: mapPositionKurdish(group),
        roleName: a.formationPosition?.name || '',
      };
    });

    const recentResults = mapClubGamesToMatchItems(resultsData?.games || [], baseLeagues, compMap)
      .sort((a, b) => b.isoTime.localeCompare(a.isoTime))
      .slice(0, 10);

    const upcomingFixtures = mapClubGamesToMatchItems(fixturesData?.games || [], baseLeagues, compMap)
      .sort((a, b) => a.isoTime.localeCompare(b.isoTime))
      .slice(0, 10);

    return {
      club: {
        id: clubRaw.id,
        name: toKurdishFrom365(clubRaw.name),
        rawName: clubRaw.name,
        logo: competitorLogoUrl(clubRaw.id, clubRaw.imageVersion),
        primaryColor: normalizeHex(clubRaw.color, '#0ea5e9'),
        secondaryColor: normalizeHex(clubRaw.awayColor, '#0f172a'),
        competitionId: clubRaw.mainCompetitionId,
        leagueId: appLeagueId ?? undefined,
        leagueName: leagueMeta?.name || (clubRaw.mainCompetitionId ? compMap.get(clubRaw.mainCompetitionId)?.name : undefined),
        country: leagueMeta?.country,
      },
      standing,
      recentResults,
      upcomingFixtures,
      squad,
    };
  } catch (err) {
    console.error(`[KurdSport] 365Scores team profile failed for ${teamId}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/&hellip;|&#8230;/g, '...')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&#8216;|&#8217;|&rsquo;|&lsquo;/g, "'")
    .replace(/&#8220;|&#8221;|&rdquo;|&ldquo;/g, '"')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

const S365_MAGAZINE_CAT_TO_LEAGUE: Array<{ catId: number; appLeagueId: number }> = [
  { catId: 14242, appLeagueId: 542 }, // Iraq Stars League
  { catId: 27, appLeagueId: 307 },    // Saudi Pro League / Saudi Football
  { catId: 14241, appLeagueId: 307 }, // Saudi Arabia
  { catId: 17320, appLeagueId: 307 }, // Al Hilal
  { catId: 17321, appLeagueId: 307 }, // Al Nassr
  { catId: 4871, appLeagueId: 140 },  // La Liga / Spain
  { catId: 54, appLeagueId: 140 },    // Barcelona
  { catId: 31, appLeagueId: 140 },    // Real Madrid
  { catId: 4870, appLeagueId: 39 },   // Premier League / England
  { catId: 17317, appLeagueId: 39 },  // Liverpool
  { catId: 17318, appLeagueId: 39 },  // Man City
  { catId: 17319, appLeagueId: 39 },  // Arsenal
  { catId: 4872, appLeagueId: 135 },  // Serie A / Italy
  { catId: 4873, appLeagueId: 78 },   // Bundesliga / Germany
  { catId: 4874, appLeagueId: 61 },   // Ligue 1 / France
];

function detectTurkishLeague(text: string): boolean {
  return /الدوري التركي|جلطة سراي|غلطة سراي|فنربخشة|فنربخشه|بشكتاش|طرابزون|باشاك شهير|تركيا|أوسيمين/i.test(text);
}

function detectSaudiLeague(text: string): boolean {
  return /الدوري السعودي|دوري روشن|الهلال السعودي|النصر السعودي|الاتحاد السعودي|الأهلي السعودي|القادسية السعودي|نادي الهلال|نادي النصر|نادي الاتحاد|أندية السعودية|الكرة السعودية/i.test(text);
}

function detectMlsLeague(text: string): boolean {
  return /الدوري الأمريكي|انتر ميامي|إنتر ميامي|MLS|لوس أنجلوس جالاكسي|ميسي.*ميامي|ميامي.*ميسي/i.test(text) && !/NBA|كرة السلة/i.test(text);
}

/**
 * Fetches brand-new real-time football articles from 365Scores Arabic Magazine REST API,
 * across all our 9 leagues (Iraq, Saudi, MLS, Turkey, La Liga, PL, Serie A, Bundesliga, Ligue 1).
 */
export async function fetch365MagazineNews(
  leagues: LeagueInfo[],
): Promise<Array<NewsArticle & { isoDate: string }>> {
  try {
    const cats = '14242,27,14241,4871,4870,4872,4873,4874';
    const url = `https://www.365scores.com/ar/news/magazine/wp-json/wp/v2/posts?per_page=24&categories=${cats}&_embed=wp:featuredmedia`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(9000),
    });
    if (!resp.ok) {
      console.warn(`[KurdSport] 365Scores Magazine HTTP ${resp.status}`);
      return [];
    }
    const posts = (await resp.json()) as Array<{
      id: number;
      date_gmt?: string;
      date?: string;
      title?: { rendered?: string };
      excerpt?: { rendered?: string };
      link?: string;
      categories?: number[];
      _embedded?: {
        'wp:featuredmedia'?: Array<{ source_url?: string }>;
      };
    }>;

    if (!Array.isArray(posts)) return [];

    const articles: Array<NewsArticle & { isoDate: string }> = [];
    for (const p of posts) {
      const title = decodeHtmlEntities(p.title?.rendered || '');
      const summary = decodeHtmlEntities(p.excerpt?.rendered || '').slice(0, 260);
      if (!title) continue;

      const postCats = p.categories || [];
      let appLeagueId = 39;
      if (detectMlsLeague(`${title} ${summary}`)) {
        appLeagueId = 253;
      } else if (detectSaudiLeague(`${title} ${summary}`)) {
        appLeagueId = 307;
      } else if (detectTurkishLeague(`${title} ${summary}`)) {
        appLeagueId = 203;
      } else {
        const hit = S365_MAGAZINE_CAT_TO_LEAGUE.find((m) => postCats.includes(m.catId));
        if (!hit) continue;
        appLeagueId = hit.appLeagueId;
      }

      const meta = leagues.find((l) => l.id === appLeagueId);
      if (!meta) continue;

      const rawDate = p.date_gmt ? `${p.date_gmt}Z` : p.date || new Date().toISOString();
      const { dateKey, timeStr } = formatBaghdad(rawDate);
      const isTransfer = /انتقال|رحيل|ضم|صفقة|عقد|تعاقد|تجديد|ميركاتو|يناير/i.test(`${title} ${summary}`);
      const category: Exclude<NewsArticle['category'], 'all'> = isTransfer ? 'transfers' : 'breaking';
      const categoryLabel = category === 'transfers' ? 'گواستنەوە' : 'هەواڵی گرنگ';
      const image =
        p._embedded?.['wp:featuredmedia']?.[0]?.source_url ||
        '/src/assets/images/stadium_night_hero_1798124228293.jpg';

      articles.push({
        id: `s365-${p.id}`,
        title,
        summary: summary || title,
        category,
        categoryLabel,
        leagueId: appLeagueId,
        leagueName: meta.name,
        source: '365Scores',
        publishedLabel: dateKey ? `${dateKey} · ${timeStr}` : 'تازە',
        image,
        url: p.link,
        isoDate: rawDate,
      });
    }

    articles.sort((a, b) => b.isoDate.localeCompare(a.isoDate));
    console.log(`[KurdSport] 365Scores Magazine fetched ${articles.length} fresh articles.`);
    return articles;
  } catch (err) {
    console.error('[KurdSport] 365Scores Magazine news failed:', err instanceof Error ? err.message : err);
    return [];
  }
}

/**
 * Fetches real football coach & star statements automatically from 365Scores Arabic Magazine.
 */
export async function fetch365CoachQuotes(
  leagues: LeagueInfo[],
): Promise<
  Array<{
    id: string;
    title: string;
    excerpt: string;
    dateLabel: string;
    isoDate: string;
    backdropImage: string;
    leagueName: string;
    leagueId: number;
  }>
> {
  const nonFootballRe = /nba|كرة السلة|السلة|تنس|كرة اليد|الطائرة|فورمولا|ملاكمة|جولف|الأمريكي/i;
  const quoteRe = /قال|تصريح|تصريحات|مؤتمر|يكشف|يؤكد|أكد|أوضح|يلمح|رسالة|علق|يصف|يعترف|حقيقة|حديث/i;

  const queries = ['تصريحات', 'مؤتمر صحفي', 'يكشف'];
  const fetched = await Promise.all(
    queries.map(async (q) => {
      try {
        const url = `https://www.365scores.com/ar/news/magazine/wp-json/wp/v2/posts?per_page=10&search=${encodeURIComponent(q)}&_embed=wp:featuredmedia`;
        const resp = await fetch(url, {
          headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(9000),
        });
        if (!resp.ok) return [];
        const posts = (await resp.json()) as Array<{
          id: number;
          date_gmt?: string;
          date?: string;
          title?: { rendered?: string };
          excerpt?: { rendered?: string };
          categories?: number[];
          _embedded?: { 'wp:featuredmedia'?: Array<{ source_url?: string }> };
        }>;
        return Array.isArray(posts) ? posts : [];
      } catch {
        return [];
      }
    }),
  );

  const seen = new Set<number>();
  const out: Array<{
    id: string;
    title: string;
    excerpt: string;
    dateLabel: string;
    isoDate: string;
    backdropImage: string;
    leagueName: string;
    leagueId: number;
  }> = [];

  for (const p of fetched.flat()) {
    if (!p?.id || seen.has(p.id)) continue;
    seen.add(p.id);
    const title = decodeHtmlEntities(p.title?.rendered || '').trim();
    const excerpt = decodeHtmlEntities(p.excerpt?.rendered || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 260);
    if (!title || !excerpt) continue;
    const combined = `${title} ${excerpt}`;
    if (nonFootballRe.test(combined)) continue;
    if (!quoteRe.test(combined)) continue;

    const postCats = p.categories || [];
    const hit = S365_MAGAZINE_CAT_TO_LEAGUE.find((m) => postCats.includes(m.catId));
    const appLeagueId = detectTurkishLeague(combined) ? 203 : (hit?.appLeagueId ?? 39);
    const leagueMeta = leagues.find((l) => l.id === appLeagueId);
    const rawDate = p.date_gmt ? `${p.date_gmt}Z` : p.date || new Date().toISOString();
    const { dateKey } = formatBaghdad(rawDate);
    const img = p._embedded?.['wp:featuredmedia']?.[0]?.source_url || '';

    out.push({
      id: `aq-${p.id}`,
      title,
      excerpt,
      dateLabel: dateKey || 'تازە',
      isoDate: rawDate,
      backdropImage: img,
      leagueName: leagueMeta?.name || 'تۆپی پێ',
      leagueId: appLeagueId,
    });
  }

  out.sort((a, b) => b.isoDate.localeCompare(a.isoDate));
  console.log(`[KurdSport] 365Scores auto quotes fetched ${out.length} real football statements.`);
  return out.slice(0, 10);
}

/**
 * Fetches full article content from 365Scores Arabic Magazine so news opens inside the app.
 */
export async function fetch365ArticleDetail(wpId: number): Promise<{
  title: string;
  paragraphs: string[];
  image: string;
  dateLabel: string;
} | null> {
  if (!Number.isInteger(wpId) || wpId <= 0) return null;
  try {
    const url = `https://www.365scores.com/ar/news/magazine/wp-json/wp/v2/posts/${wpId}?_embed=wp:featuredmedia`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
    });
    if (!resp.ok) return null;
    const p = (await resp.json()) as {
      date_gmt?: string;
      date?: string;
      title?: { rendered?: string };
      content?: { rendered?: string };
      excerpt?: { rendered?: string };
      _embedded?: { 'wp:featuredmedia'?: Array<{ source_url?: string }> };
    };
    const title = decodeHtmlEntities(p.title?.rendered || '').trim();
    const rawHtml = p.content?.rendered || p.excerpt?.rendered || '';
    // Strip scripts, styles, figures, and split into clean safe plain-text paragraphs
    const cleaned = rawHtml
      .replace(/<(script|style|noscript|iframe|svg)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<\/(p|h2|h3|h4|li|blockquote|div)>/gi, '\n\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ');
    const paragraphs = cleaned
      .split(/\n{2,}/)
      .map((block) => decodeHtmlEntities(block).replace(/\s+/g, ' ').trim())
      .filter((block) => block.length >= 25 && !/^تابع\s+365scores/i.test(block) && !/^اقرأ\s+أيض/i.test(block))
      .slice(0, 14);
    if (!title && paragraphs.length === 0) return null;

    const rawDate = p.date_gmt ? `${p.date_gmt}Z` : p.date || new Date().toISOString();
    const { dateKey, timeStr } = formatBaghdad(rawDate);
    return {
      title,
      paragraphs,
      image: p._embedded?.['wp:featuredmedia']?.[0]?.source_url || '',
      dateLabel: dateKey ? `${dateKey} · ${timeStr}` : 'تازە',
    };
  } catch {
    return null;
  }
}



interface S365SearchAthlete {
  id: number;
  name: string;
  shortName?: string;
  sportId?: number;
  clubId?: number;
  clubName?: string;
  nationalityId?: number;
  imageVersion?: number;
  popularityRank?: number;
  position?: { name?: string };
}

/**
 * Searches real football players directly from 365Scores using Kurdish, Arabic, or English queries.
 */
export async function search365Players(query: string): Promise<PlayerSearchResult[]> {
  const terms = resolveSearchTerms(query);
  if (terms.length === 0) return [];

  const isAscii = /^[a-zA-Z0-9\s.'-]+$/.test(query.trim());
  const urls: string[] = [];
  for (const t of terms) {
    urls.push(`${SCORES365_BASE}/search/?appTypeId=5&langId=27&timezoneName=Asia/Baghdad&query=${encodeURIComponent(t)}`);
    if (isAscii) {
      urls.push(`${SCORES365_BASE}/search/?appTypeId=5&langId=1&timezoneName=Asia/Baghdad&query=${encodeURIComponent(t)}`);
    }
  }

  const responses = await Promise.all(
    urls.map((u) =>
      fetchJsonDataWithRetry<{
        athletes?: S365SearchAthlete[];
        countries?: Array<{ id: number; name: string }>;
        competitors?: S365SearchCompetitor[];
      }>(u, 7000),
    ),
  );

  const byId = new Map<number, PlayerSearchResult>();
  for (const data of responses) {
    if (!data?.athletes) continue;
    const countryMap = new Map<number, string>();
    for (const c of data.countries || []) countryMap.set(c.id, c.name);
    const compMap = new Map<number, S365SearchCompetitor>();
    for (const c of data.competitors || []) compMap.set(c.id, c);

    for (const a of data.athletes) {
      if (a.sportId !== 1) continue;
      if (byId.has(a.id)) continue;
      const clubComp = a.clubId ? compMap.get(a.clubId) : undefined;
      const rawClubName = a.clubName || clubComp?.name || '';
      byId.set(a.id, {
        id: a.id,
        name: a.name.trim(),
        shortName: (a.shortName || a.name).trim(),
        photo: athletePhotoUrl(a.id, a.imageVersion || 1),
        clubId: a.clubId || undefined,
        clubName: rawClubName ? toKurdishFrom365(rawClubName) : undefined,
        clubLogo: a.clubId ? competitorLogoUrl(a.clubId, clubComp?.imageVersion || 1) : undefined,
        nationality: a.nationalityId ? countryMap.get(a.nationalityId) : undefined,
        position: a.position?.name ? toKurdishLineupPosition(a.position.name) : undefined,
        popularityRank: a.popularityRank ?? 0,
      });
    }
  }

  return Array.from(byId.values())
    .sort((a, b) => (b.popularityRank ?? 0) - (a.popularityRank ?? 0))
    .slice(0, 14);
}

/**
 * Fetches a full real football player profile from 365Scores (bio, club, season stats, trophies, recent matches).
 */
export async function fetch365PlayerProfile(athleteId: number): Promise<PlayerProfile | null> {
  type AthleteResponse = {
    athletes?: Array<{
      id: number;
      name: string;
      shortName?: string;
      age?: number;
      jerseyNum?: number;
      imageVersion?: number;
      nationalityName?: string;
      contractUntil?: string;
      clubId?: number;
      nationalTeamId?: number;
      position?: { id?: number; name?: string };
      formationPosition?: { id?: number; name?: string };
      playerDetails?: Array<{ title?: string; value?: string; name?: string }>;
      highlightStats?: Array<{
        competitionId?: number;
        competitionName?: string;
        name?: string;
        stats?: Array<{ type?: number; value?: string; name?: string }>;
      }>;
      trophies?: {
        categories?: Array<{
          trophies?: Array<{ name?: string; displayName?: string; count?: number }>;
        }>;
      };
      lastMatches?: {
        games?: Array<{
          game?: S365Game;
        }>;
      };
    }>;
    competitors?: S365Competitor[];
  };

  const data = await fetchJsonDataWithRetry<AthleteResponse>(
    `${SCORES365_BASE}/athletes/?appTypeId=5&langId=27&timezoneName=Asia/Baghdad&athletes=${athleteId}&fullDetails=true`,
    9000,
  );
  const a = data?.athletes?.[0];
  if (!a) return null;

  const compMap = new Map<number, S365Competitor>();
  for (const c of data?.competitors || []) compMap.set(c.id, c);

  const clubComp = a.clubId ? compMap.get(a.clubId) : undefined;
  const natComp = a.nationalTeamId ? compMap.get(a.nationalTeamId) : undefined;

  const bioMap: Record<string, string> = {
    'الطول': 'باڵا',
    'الوزن': 'کێش',
    'القدم المفضلة': 'قاچی باشتر',
    'القيمة السوقية': 'نرخی بازاڕ',
    'تاريخ الميلاد': 'لەدایکبوون',
  };
  const bioStats: Array<{ label: string; value: string }> = [];
  if (Array.isArray(a.playerDetails)) {
    for (const d of a.playerDetails) {
      const k = (d.title || d.name || '').trim();
      const v = (d.value || '').trim();
      if (!v) continue;
      bioStats.push({ label: bioMap[k] || k, value: v });
    }
  }

  const statByType = (stats: Array<{ type?: number; value?: string }> | undefined, t: number) =>
    stats?.find((s) => s.type === t)?.value || '0';

  const highlightStats: PlayerCompetitionStat[] = (a.highlightStats || [])
    .filter((h) => h.competitionName || h.name)
    .slice(0, 6)
    .map((h) => ({
      competitionName: h.competitionName || h.name || '',
      competitionId: h.competitionId,
      appearances: statByType(h.stats, 5),
      goals: statByType(h.stats, 1),
      assists: statByType(h.stats, 2),
      rating: statByType(h.stats, 54),
      yellowCards: statByType(h.stats, 3),
      redCards: statByType(h.stats, 4),
      minutes: statByType(h.stats, 222),
    }));

  const trophies: Array<{ name: string; count: number }> = [];
  for (const cat of a.trophies?.categories || []) {
    for (const tr of cat.trophies || []) {
      const nm = tr.name || tr.displayName;
      if (nm && (tr.count ?? 0) > 0) {
        trophies.push({ name: nm, count: tr.count ?? 1 });
      }
      if (trophies.length >= 10) break;
    }
  }

  const recentMatches: PlayerRecentMatch[] = [];
  for (const entry of a.lastMatches?.games || []) {
    const g = entry.game;
    if (!g) continue;
    const { dateKey, timeStr } = formatBaghdad(g.startTime);
    const { status, statusLabel } = mapStatusLabel(g, timeStr);
    const homeName = toKurdishFrom365(g.homeCompetitor.name);
    const awayName = toKurdishFrom365(g.awayCompetitor.name);
    const hScore = typeof g.homeCompetitor.score === 'number' && g.homeCompetitor.score >= 0 ? g.homeCompetitor.score : null;
    const aScore = typeof g.awayCompetitor.score === 'number' && g.awayCompetitor.score >= 0 ? g.awayCompetitor.score : null;
    recentMatches.push({
      gameId: g.id,
      leagueName: g.competitionDisplayName || '',
      dateKey,
      baghdadTime: timeStr,
      homeTeam: {
        id: g.homeCompetitor.id,
        name: homeName,
        shortName: homeName.slice(0, 3),
        logo: competitorLogoUrl(g.homeCompetitor.id, g.homeCompetitor.imageVersion),
        primaryColor: normalizeHex(g.homeCompetitor.color, '#0ea5e9'),
        secondaryColor: normalizeHex(g.homeCompetitor.awayColor, '#0f172a'),
      },
      awayTeam: {
        id: g.awayCompetitor.id,
        name: awayName,
        shortName: awayName.slice(0, 3),
        logo: competitorLogoUrl(g.awayCompetitor.id, g.awayCompetitor.imageVersion),
        primaryColor: normalizeHex(g.awayCompetitor.color, '#ef4444'),
        secondaryColor: normalizeHex(g.awayCompetitor.awayColor, '#0f172a'),
      },
      homeScore: status === 'upcoming' ? null : hScore,
      awayScore: status === 'upcoming' ? null : aScore,
      status,
      statusLabel,
    });
  }

  return {
    id: a.id,
    name: a.name.trim(),
    shortName: (a.shortName || a.name).trim(),
    photo: athletePhotoUrl(a.id, a.imageVersion || 1),
    age: a.age ?? 0,
    jerseyNumber: a.jerseyNum ?? 0,
    position: toKurdishLineupPosition(a.position?.name || ''),
    roleName: a.formationPosition?.name || undefined,
    nationality: a.nationalityName || '—',
    contractUntil: a.contractUntil || undefined,
    club: clubComp
      ? {
          id: clubComp.id,
          name: toKurdishFrom365(clubComp.name),
          logo: competitorLogoUrl(clubComp.id, clubComp.imageVersion),
          primaryColor: normalizeHex(clubComp.color, '#10b981'),
        }
      : null,
    nationalTeam: natComp
      ? {
          id: natComp.id,
          name: toKurdishFrom365(natComp.name),
          logo: competitorLogoUrl(natComp.id, natComp.imageVersion),
        }
      : null,
    bioStats,
    highlightStats,
    trophies,
    recentMatches: recentMatches.slice(0, 6),
  };
}

/**
 * Fetches real Head-to-Head (H2H) history for a match from 365Scores.
 */
export async function fetch365H2H(gameId: number): Promise<H2HSummary | null> {
  try {
    const url = `${SCORES365_BASE}/games/h2h/?appTypeId=5&langId=27&timezoneName=Asia/Baghdad&userCountryId=97&gameId=${gameId}`;
    const data = await fetchJsonDataWithRetry<{
      game?: {
        id: number;
        homeCompetitor?: { id: number };
        awayCompetitor?: { id: number };
        h2hGames?: Array<{
          id: number;
          competitionDisplayName?: string;
          startTime?: string;
          statusGroup?: number;
          homeCompetitor?: {
            id: number;
            name: string;
            score?: number;
            imageVersion?: number;
            color?: string;
            awayColor?: string;
          };
          awayCompetitor?: {
            id: number;
            name: string;
            score?: number;
            imageVersion?: number;
            color?: string;
            awayColor?: string;
          };
        }>;
      };
    }>(url, 8500);

    const root = data?.game;
    if (!root) return null;

    const currentHomeId = root.homeCompetitor?.id ?? 0;
    const currentAwayId = root.awayCompetitor?.id ?? 0;
    const rawGames = Array.isArray(root.h2hGames) ? root.h2hGames : [];

    let homeWins = 0;
    let draws = 0;
    let awayWins = 0;
    let homeGoals = 0;
    let awayGoals = 0;
    const games: H2HGame[] = [];

    for (const hg of rawGames) {
      if (hg.id === gameId && hg.statusGroup !== 4) continue;
      if (hg.statusGroup !== 4) continue;
      const hc = hg.homeCompetitor;
      const ac = hg.awayCompetitor;
      if (!hc || !ac) continue;
      const hScore = typeof hc.score === 'number' && hc.score >= 0 ? hc.score : 0;
      const aScore = typeof ac.score === 'number' && ac.score >= 0 ? ac.score : 0;

      // Aggregate wins/goals relative to the current match's home & away teams
      const isSameOrder = hc.id === currentHomeId;
      const currentHomeGoals = isSameOrder ? hScore : aScore;
      const currentAwayGoals = isSameOrder ? aScore : hScore;
      homeGoals += currentHomeGoals;
      awayGoals += currentAwayGoals;

      let winner: H2HGame['winner'] = 'draw';
      if (hScore > aScore) {
        winner = 'home';
        if (isSameOrder) homeWins++;
        else awayWins++;
      } else if (aScore > hScore) {
        winner = 'away';
        if (isSameOrder) awayWins++;
        else homeWins++;
      } else {
        draws++;
      }

      const { dateKey } = formatBaghdad(hg.startTime || '');
      const hName = toKurdishFrom365(hc.name);
      const aName = toKurdishFrom365(ac.name);

      games.push({
        id: hg.id,
        dateKey,
        competitionName: hg.competitionDisplayName || 'یاریی فەرمی',
        homeTeam: {
          id: hc.id,
          name: hName,
          shortName: hName.slice(0, 3),
          logo: competitorLogoUrl(hc.id, hc.imageVersion),
          primaryColor: normalizeHex(hc.color, '#10b981'),
          secondaryColor: normalizeHex(hc.awayColor, '#0f172a'),
        },
        awayTeam: {
          id: ac.id,
          name: aName,
          shortName: aName.slice(0, 3),
          logo: competitorLogoUrl(ac.id, ac.imageVersion),
          primaryColor: normalizeHex(ac.color, '#f59e0b'),
          secondaryColor: normalizeHex(ac.awayColor, '#0f172a'),
        },
        homeScore: hScore,
        awayScore: aScore,
        winner,
      });
    }

    return {
      gameId: root.id,
      homeTeamId: currentHomeId,
      awayTeamId: currentAwayId,
      homeWins,
      draws,
      awayWins,
      homeGoals,
      awayGoals,
      totalGames: games.length,
      games: games.slice(0, 10),
    };
  } catch (err) {
    console.warn(`[KurdSport] 365Scores H2H failed for ${gameId}:`, err instanceof Error ? err.message : err);
    return null;
  }
}
