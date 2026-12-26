import { XMLParser } from 'fast-xml-parser';
import type { HighlightItem, LeagueInfo, MatchItem, StandingRow } from '../src/types.ts';

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const TSDB_BASE = 'https://www.thesportsdb.com/api/v1/json/123';
const TSDB_IRAQ_LEAGUE_ID = '5056';
const TSDB_MIN_SPACING_MS = 2800;

const IRAQ_CACHE_MS = 15 * 60 * 1000;
const IRAQ_TABLE_CACHE_MS = 30 * 60 * 1000;
const YT_CACHE_MS = 30 * 60 * 1000;

const IRAQ_CLUBS_KU: Record<string, string> = {
  'Erbil': 'هەولێر',
  'Al-Shorta': 'شورتە',
  'Al Shorta': 'شورتە',
  'Al-Zawraa': 'زەوڕا',
  'Al Zawraa': 'زەوڕا',
  'Al-Quwa Al-Jawiya': 'قوە جەوییە',
  'Al Quwa Al Jawiya': 'قوە جەوییە',
  'Air Force Club': 'قوە جەوییە',
  'Al-Talaba': 'تەڵەبە',
  'Al Talaba': 'تەڵەبە',
  'Duhok': 'دهۆک',
  'Zakho': 'زاخۆ',
  'Newroz': 'نەورۆز',
  'Nawroz': 'نەورۆز',
  'Al-Karma': 'کەرمە',
  'Al Karma': 'کەرمە',
  'Al-Naft': 'نەفت',
  'Al-Minaa': 'مینا',
  'Al-Minaa Olympic': 'مینا',
  'Naft Al-Basra': 'نەفتی بەسرە',
  'Naft Maysan': 'نەفتی مەیسان',
  'Al-Najaf': 'نەجەف',
  'Al-Karkh': 'کەرخ',
  'Al-Kahrabaa': 'کەهرەبا',
  'Al-Hudood': 'حدوود',
  'Al-Qasim': 'قاسم',
  'Karbala': 'کەربەلا',
  'Karbalaa': 'کەربەلا',
  'Diyala': 'دیالە',
  'Al-Mosul': 'موسڵ',
  'Al-Gharraf': 'غەڕاف',
  'Al-Jolan': 'جۆلان',
  'Amanat Baghdad': 'ئەمانەی بەغداد',
  'Samarra': 'سامەڕا',
};

function toKurdishIraqClub(name: string): string {
  const exact = IRAQ_CLUBS_KU[name];
  if (exact) return exact;
  for (const [k, v] of Object.entries(IRAQ_CLUBS_KU)) {
    if (name.toLowerCase().includes(k.toLowerCase())) return v;
  }
  return name;
}

function teamColor(name: string, idx: number): { primary: string; secondary: string } {
  const n = name.toLowerCase();
  if (n.includes('erbil') || n.includes('هەولێر')) return { primary: '#eab308', secondary: '#0f172a' };
  if (n.includes('shorta') || n.includes('شورتە')) return { primary: '#16a34a', secondary: '#f0fdf4' };
  if (n.includes('duhok') || n.includes('دهۆک')) return { primary: '#facc15', secondary: '#1d4ed8' };
  if (n.includes('zakho') || n.includes('زاخۆ')) return { primary: '#ef4444', secondary: '#ffffff' };
  if (n.includes('zawraa') || n.includes('زەوڕا')) return { primary: '#f8fafc', secondary: '#0f172a' };
  if (n.includes('jawiya') || n.includes('قوە')) return { primary: '#2563eb', secondary: '#ffffff' };
  if (n.includes('talaba') || n.includes('تەڵەبە')) return { primary: '#1d4ed8', secondary: '#f8fafc' };
  if (n.includes('newroz') || n.includes('نەورۆز')) return { primary: '#dc2626', secondary: '#0f172a' };
  return idx % 2 === 0
    ? { primary: '#0ea5e9', secondary: '#0f172a' }
    : { primary: '#f59e0b', secondary: '#0f172a' };
}

function formatBaghdadTime(isoOrDate: string, rawTime?: string): { dateKey: string; timeStr: string; iso: string } {
  let iso = '';
  if (isoOrDate && isoOrDate.includes('T')) {
    iso = isoOrDate.endsWith('Z') ? isoOrDate : `${isoOrDate}Z`;
  } else if (isoOrDate) {
    const t = rawTime && /^\d{2}:\d{2}/.test(rawTime) ? rawTime.slice(0, 8) : '15:00:00';
    iso = `${isoOrDate}T${t}Z`;
  }
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) {
    return { dateKey: isoOrDate.slice(0, 10), timeStr: rawTime?.slice(0, 5) || '18:00', iso: new Date().toISOString() };
  }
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
    return { dateKey, timeStr, iso: d.toISOString() };
  } catch {
    return { dateKey: isoOrDate.slice(0, 10), timeStr: rawTime?.slice(0, 5) || '18:00', iso: d.toISOString() };
  }
}

// Serial queue for TheSportsDB free key so we never hit its per-second 429 limit
let tsdbChain: Promise<void> = Promise.resolve();
let lastTsdbCallAt = 0;
let tsdbRateLimitedUntil = 0;

async function fetchTsdbJson<T>(path: string): Promise<T | null> {
  if (Date.now() < tsdbRateLimitedUntil) return null;

  let resolveOuter!: (val: T | null) => void;
  const p = new Promise<T | null>((resolve) => {
    resolveOuter = resolve;
  });

  tsdbChain = tsdbChain.then(async () => {
    if (Date.now() < tsdbRateLimitedUntil) {
      resolveOuter(null);
      return;
    }
    const elapsed = Date.now() - lastTsdbCallAt;
    if (lastTsdbCallAt > 0 && elapsed < TSDB_MIN_SPACING_MS) {
      await new Promise((r) => setTimeout(r, TSDB_MIN_SPACING_MS - elapsed));
    }
    lastTsdbCallAt = Date.now();
    try {
      const resp = await fetch(`${TSDB_BASE}${path}`, {
        headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (resp.status === 429) {
        tsdbRateLimitedUntil = Date.now() + 90 * 1000;
        console.warn(`[KurdSport] TheSportsDB 429 on ${path}; pausing for 90s.`);
        resolveOuter(null);
        return;
      }
      if (!resp.ok) {
        resolveOuter(null);
        return;
      }
      const text = await resp.text();
      if (!text.trim().startsWith('{')) {
        resolveOuter(null);
        return;
      }
      resolveOuter(JSON.parse(text) as T);
    } catch (err) {
      console.warn(`[KurdSport] TheSportsDB fetch error on ${path}:`, err instanceof Error ? err.message : err);
      resolveOuter(null);
    }
  });

  return p;
}

interface TsdbEvent {
  idEvent?: string;
  strTimestamp?: string;
  dateEvent?: string;
  strTime?: string;
  strSeason?: string;
  intRound?: string;
  strHomeTeam?: string;
  strAwayTeam?: string;
  strHomeTeamBadge?: string;
  strAwayTeamBadge?: string;
  intHomeScore?: string | null;
  intAwayScore?: string | null;
  strStatus?: string | null;
  strVenue?: string | null;
  strOfficial?: string | null;
  strLeagueBadge?: string | null;
}

let cachedIraqMatches: { data: MatchItem[]; expiresAt: number } | null = null;
let cachedIraqStandings: { data: StandingRow[]; expiresAt: number } | null = null;

function mapTsdbEvents(events: TsdbEvent[], leagueMeta: LeagueInfo): MatchItem[] {
  const now = Date.now();
  return events
    .filter((e) => Boolean(e.strHomeTeam && e.strAwayTeam))
    .map((e, idx): MatchItem => {
      const { dateKey, timeStr, iso } = formatBaghdadTime(e.strTimestamp || e.dateEvent || '', e.strTime);
      const kickoffMs = new Date(iso).getTime();
      const hasScore =
        e.intHomeScore !== null &&
        e.intHomeScore !== undefined &&
        e.intHomeScore !== '' &&
        e.intAwayScore !== null &&
        e.intAwayScore !== undefined &&
        e.intAwayScore !== '';
      const rawStatus = String(e.strStatus || '').toLowerCase();
      const isLiveText = /live|1h|2h|ht|in play|progress/.test(rawStatus);
      const isDoneText = /ft|finished|aet|pen|completed/.test(rawStatus);

      let status: 'live' | 'upcoming' | 'finished' = 'upcoming';
      if (isLiveText) {
        status = 'live';
      } else if (isDoneText || (hasScore && now - kickoffMs > 115 * 60 * 1000)) {
        status = 'finished';
      } else if (hasScore && now >= kickoffMs && now - kickoffMs <= 115 * 60 * 1000) {
        status = 'live';
      }

      const homeName = toKurdishIraqClub(e.strHomeTeam!);
      const awayName = toKurdishIraqClub(e.strAwayTeam!);
      const homePal = teamColor(e.strHomeTeam!, idx);
      const awayPal = teamColor(e.strAwayTeam!, idx + 1);
      const homeScore = status === 'upcoming' && !hasScore ? null : Number(e.intHomeScore ?? 0);
      const awayScore = status === 'upcoming' && !hasScore ? null : Number(e.intAwayScore ?? 0);

      return {
        id: Number(e.idEvent) || 542000 + idx,
        leagueId: 542,
        leagueName: leagueMeta.name,
        leagueCountry: leagueMeta.country,
        leagueLogo: e.strLeagueBadge || undefined,
        leagueColor: leagueMeta.color,
        isCup: false,
        round: e.intRound ? `گەڕی ${e.intRound}` : 'خولی ئەستێرەکانی عێراق',
        dateKey,
        isoTime: iso,
        baghdadTime: timeStr,
        status,
        statusLabel: status === 'live' ? 'زیندوو' : status === 'finished' ? 'کۆتاییهاتوو' : timeStr,
        homeTeam: {
          id: Number(e.idEvent || idx) * 10 + 1,
          name: homeName,
          shortName: homeName.slice(0, 3),
          logo: e.strHomeTeamBadge || undefined,
          primaryColor: homePal.primary,
          secondaryColor: homePal.secondary,
        },
        awayTeam: {
          id: Number(e.idEvent || idx) * 10 + 2,
          name: awayName,
          shortName: awayName.slice(0, 3),
          logo: e.strAwayTeamBadge || undefined,
          primaryColor: awayPal.primary,
          secondaryColor: awayPal.secondary,
        },
        homeScore: Number.isFinite(homeScore as number) ? homeScore : null,
        awayScore: Number.isFinite(awayScore as number) ? awayScore : null,
        stadium: e.strVenue || '',
        referee: e.strOfficial || 'دیارینەکراوە',
        tvChannel: 'وەرزشی عێراق',
        events: [],
      };
    });
}

export async function fetchIraqMatchesFromTsdb(leagueMeta: LeagueInfo): Promise<MatchItem[]> {
  if (cachedIraqMatches && Date.now() < cachedIraqMatches.expiresAt) {
    return cachedIraqMatches.data;
  }

  // Step 1: Discover active season & round
  const nextData = await fetchTsdbJson<{ events?: TsdbEvent[] }>(`/eventsnextleague.php?id=${TSDB_IRAQ_LEAGUE_ID}`);
  let refEvent = nextData?.events?.[0];
  if (!refEvent) {
    const pastData = await fetchTsdbJson<{ events?: TsdbEvent[] }>(`/eventspastleague.php?id=${TSDB_IRAQ_LEAGUE_ID}`);
    refEvent = pastData?.events?.[0];
  }

  let mapped: MatchItem[] = [];
  if (refEvent?.intRound && refEvent?.strSeason) {
    const roundData = await fetchTsdbJson<{ events?: TsdbEvent[] }>(
      `/eventsround.php?id=${TSDB_IRAQ_LEAGUE_ID}&r=${encodeURIComponent(refEvent.intRound)}&s=${encodeURIComponent(refEvent.strSeason)}`,
    );
    if (roundData?.events && roundData.events.length > 0) {
      mapped = mapTsdbEvents(roundData.events, leagueMeta);
    }
  }
  if (mapped.length === 0 && refEvent) {
    mapped = mapTsdbEvents([refEvent], leagueMeta);
  }

  if (mapped.length > 0) {
    cachedIraqMatches = { data: mapped, expiresAt: Date.now() + IRAQ_CACHE_MS };
    console.log(`[KurdSport] TheSportsDB fetched ${mapped.length} real Iraq Stars League fixtures.`);
    return mapped;
  }

  return cachedIraqMatches?.data || [];
}

interface TsdbTableRow {
  intRank?: string;
  idTeam?: string;
  strTeam?: string;
  strBadge?: string;
  intPlayed?: string;
  intWin?: string;
  intDraw?: string;
  intLoss?: string;
  intGoalsFor?: string;
  intGoalsAgainst?: string;
  intGoalDifference?: string;
  intPoints?: string;
  strForm?: string;
}

export async function fetchIraqStandingsFromTsdb(): Promise<StandingRow[]> {
  if (cachedIraqStandings && Date.now() < cachedIraqStandings.expiresAt) {
    return cachedIraqStandings.data;
  }

  const res = await fetchTsdbJson<{ table?: TsdbTableRow[] }>(`/lookuptable.php?l=${TSDB_IRAQ_LEAGUE_ID}`);
  const rows = res?.table || [];
  if (rows.length > 0) {
    const mapped: StandingRow[] = rows.map((r, idx) => {
      const rank = Number(r.intRank) || idx + 1;
      const name = toKurdishIraqClub(r.strTeam || '');
      const pal = teamColor(r.strTeam || '', idx);
      const formChars = (r.strForm || '')
        .toUpperCase()
        .split('')
        .filter((c): c is 'W' | 'D' | 'L' => c === 'W' || c === 'D' || c === 'L')
        .slice(-5);
      return {
        rank,
        team: {
          id: Number(r.idTeam) || 54200 + rank,
          name,
          shortName: name.slice(0, 3),
          logo: r.strBadge || undefined,
          primaryColor: pal.primary,
          secondaryColor: pal.secondary,
        },
        played: Number(r.intPlayed) || 0,
        win: Number(r.intWin) || 0,
        draw: Number(r.intDraw) || 0,
        loss: Number(r.intLoss) || 0,
        goalsFor: Number(r.intGoalsFor) || 0,
        goalsAgainst: Number(r.intGoalsAgainst) || 0,
        goalsDiff: Number(r.intGoalDifference) || 0,
        points: Number(r.intPoints) || 0,
        form: formChars,
        zone: rank <= 2 ? 'champions' : rank === 3 ? 'europa' : 'none',
      };
    });
    cachedIraqStandings = { data: mapped, expiresAt: Date.now() + IRAQ_TABLE_CACHE_MS };
    console.log(`[KurdSport] TheSportsDB fetched ${mapped.length} real Iraq Stars League standing rows.`);
    return mapped;
  }

  return cachedIraqStandings?.data || [];
}

// -----------------------------
// Official YouTube Highlight RSS Feeds (Real videos, zero fake entries)
// -----------------------------
const YT_CHANNELS: Array<{ channelId: string; leagueId: number; leagueName: string; sourceLabel: string }> = [
  { channelId: 'UCG5qGWdu8nIRZqJ_GgDwQ-w', leagueId: 39, leagueName: 'پرێمەرلیگ', sourceLabel: 'کەناڵی فەرمی پرێمەرلیگ' },
  { channelId: 'UCBJeMCIeLQos7wacox4hmLQ', leagueId: 135, leagueName: 'سیریا ئەی', sourceLabel: 'کەناڵی فەرمی سیریا ئەی' },
  { channelId: 'UCyGa1YEx9ST66rYrJTGIKOw', leagueId: 2, leagueName: 'چامپیۆنزلیگ', sourceLabel: 'کەناڵی فەرمی UEFA' },
  { channelId: 'UC6c1z7bA__85CIWZ_jpCK-Q', leagueId: 140, leagueName: 'لالیگا', sourceLabel: 'ESPN FC' },
  { channelId: 'UCET00YnetHT7tOpu12v8jxg', leagueId: 2, leagueName: 'چامپیۆنزلیگ', sourceLabel: 'CBS Sports Golazo' },
  { channelId: 'UCNAf1k0yIjyGu3k9BwAg3lg', leagueId: 39, leagueName: 'پرێمەرلیگ', sourceLabel: 'Sky Sports Football' },
];

let cachedHighlights: { data: HighlightItem[]; expiresAt: number } | null = null;

export async function fetchOfficialYouTubeHighlights(): Promise<HighlightItem[]> {
  if (cachedHighlights && Date.now() < cachedHighlights.expiresAt) {
    return cachedHighlights.data;
  }

  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });
  const fetched = await Promise.all(
    YT_CHANNELS.map(async (ch) => {
      try {
        const resp = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.channelId}`, {
          headers: { 'User-Agent': BROWSER_UA, Accept: 'application/atom+xml, application/xml;q=0.9' },
          signal: AbortSignal.timeout(7000),
        });
        if (!resp.ok) return [] as HighlightItem[];
        const xml = await resp.text();
        const parsed = parser.parse(xml) as {
          feed?: {
            entry?: Array<{
              'yt:videoId'?: string;
              title?: string;
              published?: string;
            }>;
          };
        };
        const entries = Array.isArray(parsed.feed?.entry)
          ? parsed.feed.entry
          : parsed.feed?.entry
            ? [parsed.feed.entry]
            : [];

        return entries
          .slice(0, 3)
          .filter((e) => Boolean(e['yt:videoId'] && e.title))
          .map((e): HighlightItem => {
            const videoId = String(e['yt:videoId']).trim();
            const title = String(e.title).trim();
            const pubDate = e.published ? String(e.published).slice(0, 10) : '';
            return {
              id: `yt-${videoId}`,
              title,
              leagueId: ch.leagueId,
              leagueName: ch.leagueName,
              homeTeam: { id: 0, name: '', shortName: '', primaryColor: '#0ea5e9', secondaryColor: '#0f172a' },
              awayTeam: { id: 0, name: '', shortName: '', primaryColor: '#ef4444', secondaryColor: '#0f172a' },
              homeScore: -1,
              awayScore: -1,
              halftimeHome: -1,
              halftimeAway: -1,
              dateLabel: pubDate || 'ڤیدیۆی نوێ',
              stadium: ch.sourceLabel,
              referee: '',
              duration: 'HD',
              thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
              youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
              sourceLabel: 'ڤیدیۆی فەرمی',
              viewsLabel: ch.sourceLabel,
            };
          });
      } catch {
        return [] as HighlightItem[];
      }
    }),
  );

  const list = fetched.flat().sort((a, b) => b.dateLabel.localeCompare(a.dateLabel));
  if (list.length > 0) {
    cachedHighlights = { data: list, expiresAt: Date.now() + YT_CACHE_MS };
    console.log(`[KurdSport] YouTube RSS fetched ${list.length} real official videos.`);
  }
  return list;
}

// -----------------------------
// On-demand Real Match Highlight Search (Embedded In-App)
// -----------------------------
export interface MatchHighlightVideo {
  videoId: string;
  title: string;
  channelName: string;
  duration: string;
  thumbnail: string;
  embedUrl: string;
}

const KURDISH_CLUB_TO_SEARCH: Array<[RegExp, string]> = [
  [/قوە\s*جەوی|قووە\s*جەوی|القوة الجوية/i, 'القوة الجوية'],
  [/شورتە|شورته|الشرطة/i, 'الشرطة'],
  [/زەوڕا|زەورا|الزوراء/i, 'الزوراء'],
  [/هەولێر|هەولیر|أربيل/i, 'أربيل'],
  [/تەلەبە|الطلبة/i, 'الطلبة'],
  [/دهۆک|دهوك/i, 'دهوك'],
  [/زاخۆ|زاخو/i, 'زاخو'],
  [/نەورۆز|نەوروز|نوروز/i, 'نوروز'],
  [/نەجەف|النجف/i, 'النجف'],
  [/کەرخ|الكرخ/i, 'الكرخ'],
  [/کەربەلا|كربلاء/i, 'كربلاء'],
  [/بەرشەلۆنە|برشلونة/i, 'Barcelona'],
  [/ڕیاڵ\s*مەدرید|ریال\s*مەدرید|ريال مدريد/i, 'Real Madrid'],
  [/ئەتلەتیکۆ|أتلتيكو مدريد/i, 'Atletico Madrid'],
  [/لیڤەرپوول|ليفربول/i, 'Liverpool'],
  [/ئارسناڵ|ئارسێناڵ|أرسنال/i, 'Arsenal'],
  [/مانچستەر\s*سیتی|مان\s*سیتی|مانشستر سيتي/i, 'Manchester City'],
  [/مانچستەر\s*یونایتد|مان\s*یونایتد|مانشستر يونايتد/i, 'Manchester United'],
  [/چێڵسی|تشيلسي/i, 'Chelsea'],
  [/تۆتێنهام|توتنهام/i, 'Tottenham'],
  [/نیوکاسڵ|نيوكاسل/i, 'Newcastle'],
  [/یوڤێنتۆس|یوڤی|يوفنتوس/i, 'Juventus'],
  [/ئینتەر|إنتر ميلان/i, 'Inter Milan'],
  [/میلان|إي سي ميلان/i, 'AC Milan'],
  [/ناپۆلی|نابولي/i, 'Napoli'],
  [/ڕۆما|روما/i, 'AS Roma'],
  [/بایەرن|بايرن ميونخ/i, 'Bayern Munich'],
  [/دۆرتموند|بوروسيا دورتموند/i, 'Borussia Dortmund'],
  [/بایەر\s*لیڤەرکوزن|باير ليفركوزن/i, 'Bayer Leverkusen'],
  [/پاریس|باريس سان جيرمان/i, 'PSG'],
  [/هیلال|الهلال/i, 'Al Hilal'],
  [/نەسڕ|نەسر|النصر/i, 'Al Nassr'],
  [/ئیتیحاد|الاتحاد/i, 'Al Ittihad'],
  [/ئەهلی|الأهلي/i, 'Al Ahli'],
  [/ئۆرسپۆر|غەلەتەسەرای|غلطة سراي/i, 'Galatasaray'],
  [/فەنەرباخچە|فنربخشة/i, 'Fenerbahce'],
  [/بیشکتاش|بشكتاش/i, 'Besiktas'],
];

function toSearchClubName(raw: string): string {
  const clean = raw.trim();
  for (const [re, target] of KURDISH_CLUB_TO_SEARCH) {
    if (re.test(clean)) return target;
  }
  return clean;
}

function parseDurationSeconds(dur: string): number {
  const parts = dur.split(':').map((n) => parseInt(n, 10));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

async function queryYouTubeHighlightCandidates(
  query: string,
  langHeader: string,
): Promise<Array<{ videoId: string; title: string; channelName: string; duration: string }>> {
  try {
    const resp = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      {
        headers: {
          'User-Agent': BROWSER_UA,
          'Accept-Language': langHeader,
        },
        signal: AbortSignal.timeout(7000),
      },
    );
    if (!resp.ok) return [];
    const html = await resp.text();
    const m = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
    if (!m) return [];
    const data = JSON.parse(m[1]) as {
      contents?: {
        twoColumnSearchResultsRenderer?: {
          primaryContents?: {
            sectionListRenderer?: {
              contents?: Array<{
                itemSectionRenderer?: {
                  contents?: Array<{
                    videoRenderer?: {
                      videoId?: string;
                      title?: { runs?: Array<{ text?: string }> };
                      ownerText?: { runs?: Array<{ text?: string }> };
                      lengthText?: { simpleText?: string };
                    };
                  }>;
                };
              }>;
            };
          };
        };
      };
    };

    const sectionContents =
      data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
    const items: Array<{ videoId: string; title: string; channelName: string; duration: string }> = [];

    for (const sec of sectionContents) {
      for (const c of sec.itemSectionRenderer?.contents || []) {
        const v = c.videoRenderer;
        if (!v?.videoId) continue;
        const id = v.videoId.trim();
        if (!/^[a-zA-Z0-9_-]{6,20}$/.test(id)) continue;
        const title = (v.title?.runs || []).map((r) => r.text || '').join('').trim();
        const duration = (v.lengthText?.simpleText || '').trim();
        const channelName = (v.ownerText?.runs?.[0]?.text || '').trim();
        if (!title || !duration) continue; // skip live/upcoming streams with no duration
        const secs = parseDurationSeconds(duration);
        if (secs < 60 || secs > 2400) continue; // skip shorts (<1m) and full replays (>40m)
        items.push({ videoId: id, title, channelName, duration });
        if (items.length >= 8) return items;
      }
    }
    return items;
  } catch {
    return [];
  }
}

async function isYouTubeEmbeddable(videoId: string): Promise<boolean> {
  try {
    const resp = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
      { headers: { 'User-Agent': BROWSER_UA }, signal: AbortSignal.timeout(4000) },
    );
    return resp.ok;
  } catch {
    return false;
  }
}

const highlightSearchCache = new Map<string, { data: MatchHighlightVideo[]; expiresAt: number }>();

export async function searchMatchHighlightVideos(
  homeName: string,
  awayName: string,
  leagueId?: number,
): Promise<MatchHighlightVideo[]> {
  const h = toSearchClubName(homeName);
  const a = toSearchClubName(awayName);
  if (!h || !a) return [];

  const cacheKey = `${h}|${a}`.toLowerCase();
  const cached = highlightSearchCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) return cached.data;

  const isArabLeague = leagueId === 542 || leagueId === 307 || /[\u0600-\u06FF]/.test(`${h} ${a}`);
  const primaryQuery = isArabLeague
    ? `ملخص مباراة ${h} ${a} أهداف`
    : `${h} vs ${a} highlights goals`;
  const langHeader = isArabLeague ? 'ar,en;q=0.8' : 'en,ar;q=0.8';

  let candidates = await queryYouTubeHighlightCandidates(primaryQuery, langHeader);
  if (candidates.length === 0) {
    const fallbackQuery = isArabLeague
      ? `${h} ${a} highlights`
      : `ملخص مباراة ${h} ${a}`;
    candidates = await queryYouTubeHighlightCandidates(fallbackQuery, 'ar,en;q=0.9');
  }

  // Prefer videos mentioning highlights / ملخص / goals / أهداف
  const highlightRe = /ملخص|أهداف|اهداف|highlights|goals|extended|recap/i;
  const hToken = h.toLowerCase().replace(/\s+/g, ' ').trim();
  const aToken = a.toLowerCase().replace(/\s+/g, ' ').trim();

  candidates.sort((x, y) => {
    const sx =
      (highlightRe.test(x.title) ? 4 : 0) +
      (x.title.toLowerCase().includes(hToken.split(' ')[0]) ? 2 : 0) +
      (x.title.toLowerCase().includes(aToken.split(' ')[0]) ? 2 : 0);
    const sy =
      (highlightRe.test(y.title) ? 4 : 0) +
      (y.title.toLowerCase().includes(hToken.split(' ')[0]) ? 2 : 0) +
      (y.title.toLowerCase().includes(aToken.split(' ')[0]) ? 2 : 0);
    return sy - sx;
  });

  const topChecks = candidates.slice(0, 6);
  const embeddableFlags = await Promise.all(topChecks.map((c) => isYouTubeEmbeddable(c.videoId)));
  const results: MatchHighlightVideo[] = [];

  for (let i = 0; i < topChecks.length; i++) {
    if (!embeddableFlags[i]) continue;
    const c = topChecks[i];
    results.push({
      videoId: c.videoId,
      title: c.title,
      channelName: c.channelName || 'کورتکراوەی یاری',
      duration: c.duration,
      thumbnail: `https://i.ytimg.com/vi/${c.videoId}/hqdefault.jpg`,
      embedUrl: `https://www.youtube.com/embed/${c.videoId}?rel=0&playsinline=1&modestbranding=1`,
    });
    if (results.length >= 3) break;
  }

  const ttlMs = results.length > 0 ? 6 * 60 * 60 * 1000 : 10 * 60 * 1000;
  highlightSearchCache.set(cacheKey, { data: results, expiresAt: Date.now() + ttlMs });
  return results;
}
