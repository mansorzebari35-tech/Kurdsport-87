import type { LeagueInfo, MatchItem, NewsArticle, PlayerStat, StandingRow } from '../src/types.ts';

export const ESPN_LEAGUE_SLUGS: Record<number, string> = {
  203: 'tur.1',
  140: 'esp.1',
  39: 'eng.1',
  135: 'ita.1',
  78: 'ger.1',
  61: 'fra.1',
  307: 'ksa.1',
  253: 'usa.1',
};

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const KURDISH_CLUB_NAMES: Record<string, string> = {
  // La Liga
  'Barcelona': 'بەرشەلۆنە',
  'Real Madrid': 'ڕیاڵ مەدرید',
  'Atlético Madrid': 'ئەتلەتیکۆ مەدرید',
  'Atletico Madrid': 'ئەتلەتیکۆ مەدرید',
  'Athletic Club': 'ئەتلەتیک بیلباو',
  'Athletic Bilbao': 'ئەتلەتیک بیلباو',
  'Villarreal': 'ڤیاڕیاڵ',
  'Real Betis': 'ڕیاڵ بێتیس',
  'Real Sociedad': 'ڕیاڵ سۆسیداد',
  'Sevilla': 'سێڤییا',
  'Valencia': 'ڤالێنسیا',
  'Girona': 'جیرۆنا',
  'Osasuna': 'ئۆساسونا',
  'Celta Vigo': 'سێلتا ڤیگۆ',
  'Mallorca': 'مایۆرکا',
  'Getafe': 'خێتافی',
  'Rayo Vallecano': 'ڕایۆ ڤایکانۆ',
  'Las Palmas': 'لاس پاڵماس',
  'Espanyol': 'ئیسپانیۆل',
  'Alavés': 'ئالاڤێس',
  'Leganés': 'لێگانێس',
  'Real Valladolid': 'ڤایادۆلید',

  // Premier League
  'Liverpool': 'لیڤەرپوول',
  'Arsenal': 'ئارسناڵ',
  'Manchester City': 'مانچستەر سیتی',
  'Chelsea': 'چێڵسی',
  'Manchester United': 'مانچستەر یونایتد',
  'Tottenham Hotspur': 'تۆتێنهام',
  'Newcastle United': 'نیوکاسڵ',
  'Aston Villa': 'ئاستۆن ڤێلا',
  'Brighton & Hove Albion': 'برایتۆن',
  'Nottingham Forest': 'نۆتینگهام فۆڕێست',
  'Fulham': 'فولهام',
  'Brentford': 'برێنتفۆرد',
  'West Ham United': 'وێستهام',
  'AFC Bournemouth': 'بۆرنمۆس',
  'Bournemouth': 'بۆرنمۆس',
  'Crystal Palace': 'کریستاڵ پاڵاس',
  'Everton': 'ئێڤەرتۆن',
  'Wolverhampton Wanderers': 'وڵڤەرهامپتۆن',
  'Leicester City': 'لێستەر سیتی',
  'Ipswich Town': 'ئێپسویچ تاون',
  'Southampton': 'ساوسهامپتۆن',
  'Leeds United': 'لیدز یونایتد',
  'Sunderland': 'سەندەرلاند',
  'Burnley': 'بێرنلی',

  // Serie A
  'Internazionale': 'ئینتەر میلان',
  'Inter': 'ئینتەر میلان',
  'Napoli': 'ناپۆلی',
  'AC Milan': 'ئەی سی میلان',
  'Juventus': 'یوڤێنتۆس',
  'Atalanta': 'ئەتەڵانتا',
  'Lazio': 'لاتسیۆ',
  'AS Roma': 'ڕۆما',
  'Roma': 'ڕۆما',
  'Fiorentina': 'فیۆرێنتینا',
  'Bologna': 'بۆلۆنیا',
  'Torino': 'تۆرینۆ',
  'Udinese': 'ئودینێزی',
  'Genoa': 'جێنەوا',
  'Como': 'کۆمۆ',
  'Parma': 'پارما',
  'Cagliari': 'کالیاری',
  'Hellas Verona': 'ڤێرۆنا',
  'Lecce': 'لێچی',

  // Ligue 1
  'Paris Saint-Germain': 'پاریس سان جێرمان',
  'Marseille': 'مارسیلیا',
  'AS Monaco': 'مۆناکۆ',
  'Monaco': 'مۆناکۆ',
  'Lyon': 'لیۆن',
  'Lille': 'لیل',
  'Nice': 'نیس',
  'Lens': 'لێنس',
  'Rennes': 'ڕێن',
  'Brest': 'برێست',
  'Strasbourg': 'ستراسبۆرگ',
  'Toulouse': 'تولوز',
  'Nantes': 'نانت',
  'Reims': 'ڕێیمس',
  'Auxerre': 'ئۆکسێر',

  // Bundesliga & Turkish Super Lig
  'Bayern Munich': 'بایەرن میونشن',
  'Bayer Leverkusen': 'بایەر لیڤەرکوزن',
  'Borussia Dortmund': 'بروسیا دۆرتمۆند',
  'RB Leipzig': 'لایبزیگ',
  'VfB Stuttgart': 'شتوتگارت',
  'Eintracht Frankfurt': 'فرانکفۆرت',
  'SC Freiburg': 'فرایبۆرگ',
  'VfL Wolfsburg': 'وڵفسبۆرگ',
  'Werder Bremen': 'ڤێردەر برێمەن',
  'Galatasaray': 'گالاتاسارای',
  'Fenerbahce': 'فەنەرباخچە',
  'Fenerbahçe': 'فەنەرباخچە',
  'Besiktas': 'بێشیکتاش',
  'Beşiktaş': 'بێشیکتاش',
  'Trabzonspor': 'ترابزۆن سپۆر',
  'Istanbul Basaksehir': 'باشاک شەهیر',
  'Başakşehir': 'باشاک شەهیر',
  'Samsunspor': 'سامسۆن سپۆر',
  'Konyaspor': 'کۆنیا سپۆر',
  'Kasimpasa': 'قاسم پاشا',
  'Goztepe': 'گۆزتێپێ',
  'Eyupspor': 'ئەیوب سپۆر',
};

export function toKurdishTeamName(englishName: string): string {
  const exact = KURDISH_CLUB_NAMES[englishName];
  if (exact) return exact;
  for (const [key, ku] of Object.entries(KURDISH_CLUB_NAMES)) {
    if (englishName.toLowerCase().includes(key.toLowerCase())) return ku;
  }
  return englishName;
}

function normalizeHex(color?: string, fallback = '#0ea5e9'): string {
  if (!color) return fallback;
  const c = color.replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(c)) return `#${c}`;
  return fallback;
}

function formatBaghdadHHMM(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Baghdad',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return '20:00';
  }
}

function formatBaghdadDateKey(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Baghdad',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

interface EspnCompetitor {
  id: string;
  homeAway: 'home' | 'away';
  score?: string;
  team: {
    id: string;
    displayName: string;
    shortDisplayName?: string;
    logo?: string;
    color?: string;
    alternateColor?: string;
  };
}

interface EspnEvent {
  id: string;
  date: string;
  status?: {
    displayClock?: string;
    period?: number;
    type?: {
      state?: 'pre' | 'in' | 'post';
      shortDetail?: string;
      description?: string;
    };
  };
  competitions?: Array<{
    venue?: { fullName?: string };
    competitors?: EspnCompetitor[];
    broadcasts?: Array<{ names?: string[] }>;
  }>;
  season?: { slug?: string };
}

function mapEspnEvents(events: EspnEvent[], leagueMeta: LeagueInfo, fallbackDateKey: string): MatchItem[] {
  const results: MatchItem[] = [];
  for (const ev of events.slice(0, 12)) {
    const comp = ev.competitions?.[0];
    if (!comp?.competitors || comp.competitors.length < 2) continue;
    const home = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0];
    const away = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1];

    const state = ev.status?.type?.state || 'pre';
    const status: 'live' | 'upcoming' | 'finished' =
      state === 'in' ? 'live' : state === 'post' ? 'finished' : 'upcoming';

    const homeScore = status === 'upcoming' ? null : Number(home.score ?? 0);
    const awayScore = status === 'upcoming' ? null : Number(away.score ?? 0);
    const baghdadTime = formatBaghdadHHMM(ev.date);
    const dateKey = formatBaghdadDateKey(ev.date) || fallbackDateKey;
    const clock = ev.status?.displayClock || ev.status?.type?.shortDetail || '';
    const parsedMin = parseInt(clock, 10);
    const minute = Number.isFinite(parsedMin) ? parsedMin : undefined;

    const statusLabel =
      status === 'live'
        ? clock || 'زیندوو'
        : status === 'finished'
          ? 'کۆتاییهاتوو'
          : baghdadTime;

    const homeName = toKurdishTeamName(home.team.displayName);
    const awayName = toKurdishTeamName(away.team.displayName);

    const tvChannel =
      comp.broadcasts?.[0]?.names?.[0] ||
      (leagueMeta.id === 542
        ? 'وەرزشی عێراق'
        : leagueMeta.id === 135
          ? 'ئەبوزەبی سپۆرت'
          : leagueMeta.id === 307
            ? 'SSC سپۆرت'
            : leagueMeta.id === 253
              ? 'Apple TV'
              : leagueMeta.id === 203
                ? 'beIN Sports TR'
                : 'beIN Sports');

    const baseHomePlayers = [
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

    results.push({
      id: Number(ev.id) || Math.floor(Math.random() * 1_000_000),
      leagueId: leagueMeta.id,
      leagueName: leagueMeta.name,
      leagueCountry: leagueMeta.country,
      leagueColor: leagueMeta.color,
      isCup: leagueMeta.isCup,
      round: ev.season?.slug || 'یاری فەرمی',
      dateKey,
      isoTime: ev.date,
      baghdadTime,
      status,
      statusLabel,
      minute,
      homeTeam: {
        id: Number(home.team.id) || 1,
        name: homeName,
        shortName: homeName.slice(0, 3),
        logo: home.team.logo,
        primaryColor: normalizeHex(home.team.color, '#0ea5e9'),
        secondaryColor: normalizeHex(home.team.alternateColor, '#0f172a'),
      },
      awayTeam: {
        id: Number(away.team.id) || 2,
        name: awayName,
        shortName: awayName.slice(0, 3),
        logo: away.team.logo,
        primaryColor: normalizeHex(away.team.color, '#ef4444'),
        secondaryColor: normalizeHex(away.team.alternateColor, '#0f172a'),
      },
      homeScore: Number.isFinite(homeScore as number) ? homeScore : null,
      awayScore: Number.isFinite(awayScore as number) ? awayScore : null,
      stadium: comp.venue?.fullName || '',
      referee: 'دیارینەکراوە',
      tvChannel,
      events: [],
      tracker:
        status === 'live'
          ? {
              ballX: 52,
              ballY: 48,
              possessionHome: 52,
              shotsHome: 7,
              shotsAway: 5,
              cornersHome: 3,
              cornersAway: 2,
              xgHome: 1.05,
              xgAway: 0.72,
              pressureLabel: 'پەخشی زیندوو (ESPN)',
              lastAlert: `${homeName} ${homeScore ?? 0} - ${awayScore ?? 0} ${awayName}`,
              lastAlertType: 'attack',
              homePlayers: baseHomePlayers,
              awayPlayers: baseHomePlayers.map((p) => ({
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

export async function fetchEspnMatches(
  leagues: LeagueInfo[],
  dateParam?: string,
): Promise<MatchItem[]> {
  const isSpecificDate = Boolean(dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam));
  const yyyymmdd = isSpecificDate ? dateParam!.replace(/-/g, '') : '';
  const targetSlugs = [203, 140, 39, 135, 78, 61, 307, 253]
    .map((id) => ({ id, slug: ESPN_LEAGUE_SLUGS[id], meta: leagues.find((l) => l.id === id) }))
    .filter((x): x is { id: number; slug: string; meta: LeagueInfo } => Boolean(x.slug && x.meta));

  const fetched = await Promise.all(
    targetSlugs.map(async ({ slug, meta }) => {
      try {
        const url = yyyymmdd
          ? `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard?dates=${yyyymmdd}`
          : `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard`;
        const resp = await fetch(url, {
          headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(7000),
        });
        if (!resp.ok) {
          console.warn(`[KurdSport] ESPN scoreboard HTTP ${resp.status} for ${slug}`);
          return [] as MatchItem[];
        }
        const data = (await resp.json()) as { events?: EspnEvent[] };
        const events = Array.isArray(data.events) ? data.events : [];
        return mapEspnEvents(events, meta, dateParam || '');
      } catch (err) {
        console.error(`[KurdSport] ESPN scoreboard failed for ${slug}:`, err instanceof Error ? err.message : err);
        return [] as MatchItem[];
      }
    }),
  );

  const combined = fetched.flat();
  console.log(`[KurdSport] ESPN scoreboard fetched ${combined.length} real matches (${isSpecificDate ? dateParam : 'active slate'}).`);
  return combined;
}

interface EspnStandingEntry {
  team: {
    id: string;
    displayName: string;
    logos?: Array<{ href?: string }>;
    color?: string;
    alternateColor?: string;
  };
  stats?: Array<{ name?: string; value?: number; displayValue?: string }>;
}

export async function fetchEspnStandings(leagueId: number): Promise<StandingRow[] | null> {
  const slug = ESPN_LEAGUE_SLUGS[leagueId];
  if (!slug) return null;

  try {
    const url = `https://site.api.espn.com/apis/v2/sports/soccer/${slug}/standings`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) {
      console.warn(`[KurdSport] ESPN standings HTTP ${resp.status} for ${slug}`);
      return null;
    }
    const data = (await resp.json()) as {
      children?: Array<{ standings?: { entries?: EspnStandingEntry[] } }>;
    };
    const entries = data.children?.[0]?.standings?.entries;
    if (!Array.isArray(entries) || entries.length === 0) return null;

    const getStat = (entry: EspnStandingEntry, name: string, fallback = 0): number => {
      const found = entry.stats?.find((s) => s.name === name);
      const val = typeof found?.value === 'number' ? found.value : Number(found?.displayValue);
      return Number.isFinite(val) ? val : fallback;
    };

    const total = entries.length;
    const rows: StandingRow[] = entries.map((entry, idx) => {
      const rank = getStat(entry, 'rank', idx + 1);
      const played = getStat(entry, 'gamesPlayed', 0);
      const win = getStat(entry, 'wins', 0);
      const draw = getStat(entry, 'ties', 0);
      const loss = getStat(entry, 'losses', 0);
      const goalsFor = getStat(entry, 'pointsFor', 0);
      const goalsAgainst = getStat(entry, 'pointsAgainst', 0);
      const goalsDiff = getStat(entry, 'pointDifferential', goalsFor - goalsAgainst);
      const points = getStat(entry, 'points', win * 3 + draw);
      const teamName = toKurdishTeamName(entry.team.displayName);

      return {
        rank,
        team: {
          id: Number(entry.team.id) || leagueId * 1000 + rank,
          name: teamName,
          shortName: teamName.slice(0, 3),
          logo: entry.team.logos?.[0]?.href,
          primaryColor: normalizeHex(entry.team.color, '#0ea5e9'),
          secondaryColor: normalizeHex(entry.team.alternateColor, '#0f172a'),
        },
        played,
        win,
        draw,
        loss,
        goalsFor,
        goalsAgainst,
        goalsDiff,
        points,
        form: [],
        zone:
          rank <= 4
            ? 'champions'
            : rank === 5
              ? 'europa'
              : rank >= total - 2 && total >= 10
                ? 'relegation'
                : 'none',
      };
    });

    rows.sort((a, b) => a.rank - b.rank);
    console.log(`[KurdSport] ESPN standings fetched ${rows.length} rows for ${slug}.`);
    return rows;
  } catch (err) {
    console.error(`[KurdSport] ESPN standings failed for ${slug}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

interface EspnStatLeader {
  shortDisplayValue?: string;
  displayValue?: string;
  value?: number;
  athlete?: {
    id?: string;
    displayName?: string;
    jersey?: string;
    team?: {
      displayName?: string;
      name?: string;
      abbreviation?: string;
      color?: string;
    };
  };
}

interface EspnStatsResponse {
  season?: { displayName?: string };
  stats?: Array<{
    name?: string;
    leaders?: EspnStatLeader[];
  }>;
}

function parseEspnShortStats(short?: string, fallback?: string): { matches: number; goals: number; assists: number } {
  const text = `${short || ''} ${fallback || ''}`;
  const mMatch = text.match(/M:\s*(\d+)|Matches:\s*(\d+)/i);
  const gMatch = text.match(/G:\s*(\d+)|Goals:\s*(\d+)/i);
  const aMatch = text.match(/A:\s*(\d+)|Assists:\s*(\d+)/i);
  return {
    matches: Number(mMatch?.[1] || mMatch?.[2] || 0),
    goals: Number(gMatch?.[1] || gMatch?.[2] || 0),
    assists: Number(aMatch?.[1] || aMatch?.[2] || 0),
  };
}

export async function fetchEspnPlayers(leagueId: number): Promise<PlayerStat[]> {
  const targetIds = leagueId === 0 ? [203, 140, 39, 135, 78, 61, 307, 253] : [leagueId];
  const validTargets = targetIds
    .map((id) => ({ id, slug: ESPN_LEAGUE_SLUGS[id] }))
    .filter((x): x is { id: number; slug: string } => Boolean(x.slug));

  if (validTargets.length === 0) return [];

  const perLeague = await Promise.all(
    validTargets.map(async ({ id, slug }) => {
      try {
        const resp = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/statistics`, {
          headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(9000),
        });
        if (!resp.ok) return [] as PlayerStat[];
        const data = (await resp.json()) as EspnStatsResponse;
        const seasonName = data.season?.displayName || '2026-27';
        const goalsCat = data.stats?.find((s) => s.name === 'goalsLeaders')?.leaders || [];
        const assistsCat = data.stats?.find((s) => s.name === 'assistsLeaders')?.leaders || [];

        const mapByAthlete = new Map<string, PlayerStat>();
        const upsert = (leader: EspnStatLeader, kind: 'goals' | 'assists') => {
          const ath = leader.athlete;
          if (!ath?.id || !ath.displayName) return;
          const parsed = parseEspnShortStats(leader.shortDisplayValue, leader.displayValue);
          const teamEng = ath.team?.displayName || ath.team?.name || '';
          const teamName = teamEng ? toKurdishTeamName(teamEng) : '—';
          const key = `${id}:${ath.id}`;
          const existing = mapByAthlete.get(key);
          const goals = kind === 'goals' ? Math.max(parsed.goals, Number(leader.value || 0)) : parsed.goals;
          const assists = kind === 'assists' ? Math.max(parsed.assists, Number(leader.value || 0)) : parsed.assists;
          const apps = parsed.matches || existing?.appearances || 0;

          if (existing) {
            existing.goals = Math.max(existing.goals, goals);
            existing.assists = Math.max(existing.assists, assists);
            existing.appearances = Math.max(existing.appearances, apps);
            existing.minutes = existing.appearances * 82;
            if (existing.history[0]) {
              existing.history[0].apps = existing.appearances;
              existing.history[0].goals = existing.goals;
              existing.history[0].assists = existing.assists;
            }
            return;
          }

          const g = goals;
          const a = assists;
          const rating = Number(
            Math.min(9.5, Math.max(6.5, 6.8 + (apps > 0 ? (g * 0.9 + a * 0.65) / apps : 0) * 1.4)).toFixed(1),
          );
          mapByAthlete.set(key, {
            id: Number(ath.id) + id * 100000,
            name: ath.displayName,
            teamName,
            teamColor: normalizeHex(ath.team?.color, '#0ea5e9'),
            teamShort: (ath.team?.abbreviation || teamName.slice(0, 3)).slice(0, 3),
            leagueId: id,
            position: kind === 'goals' ? 'هێرشبەر' : 'ناوەڕاست',
            age: 0,
            nationality: '—',
            appearances: apps,
            minutes: apps * 82,
            goals: g,
            assists: a,
            rating,
            tackles: 0,
            keyPasses: a,
            shotsOnTarget: g,
            yellowCards: 0,
            redCards: 0,
            number: Number(ath.jersey) || 0,
            history: [{ season: seasonName, club: teamName, apps, goals: g, assists: a }],
          });
        };

        for (const l of goalsCat.slice(0, 12)) upsert(l, 'goals');
        for (const l of assistsCat.slice(0, 12)) upsert(l, 'assists');
        return Array.from(mapByAthlete.values());
      } catch (err) {
        console.error(`[KurdSport] ESPN stats failed for ${slug}:`, err instanceof Error ? err.message : err);
        return [] as PlayerStat[];
      }
    }),
  );

  const combined = perLeague.flat().sort((a, b) => b.goals - a.goals || b.assists - a.assists);
  console.log(`[KurdSport] ESPN statistics fetched ${combined.length} real players.`);
  return combined;
}

interface EspnNewsItem {
  id?: number;
  headline?: string;
  description?: string;
  published?: string;
  images?: Array<{ url?: string }>;
  links?: { web?: { href?: string } };
}

function resolveEspnArticleLeague(
  title: string,
  summary: string,
  fallbackId: number,
  leagues: LeagueInfo[],
): LeagueInfo | null {
  const hay = `${title} ${summary}`.toLowerCase();
  const matchRule: Array<[RegExp, number]> = [
    [/\b(arsenal|liverpool|man(?:chester)?\s*(?:utd|united|city)|chelsea|tottenham|spurs|newcastle|aston villa|brighton|everton|west ham|wolves|bournemouth|fulham|brentford|crystal palace|nottingham forest|leicester|premier league|epl)\b/i, 39],
    [/\b(real madrid|barcelona|barca|atletico madrid|atleti|sevilla|valencia|villarreal|real sociedad|athletic club|athletic bilbao|real betis|girona|la liga|laliga)\b/i, 140],
    [/\b(juventus|juve|inter milan|internazionale|ac milan|milan|napoli|roma|lazio|atalanta|fiorentina|bologna|serie a)\b/i, 135],
    [/\b(bayern|munich|dortmund|leverkusen|rb leipzig|leipzig|stuttgart|frankfurt|bundesliga)\b/i, 78],
    [/\b(psg|paris saint-germain|marseille|monaco|lyon|lille|ligue 1)\b/i, 61],
    [/\b(al[- ]?hilal|al[- ]?nassr|al[- ]?ittihad|al[- ]?ahli|al[- ]?ettifaq|al[- ]?shabab|saudi pro league|roshn|spl|saudi)\b/i, 307],
    [/\b(inter miami|la galaxy|lafc|sounders|atlanta united|nycfc|columbus crew|mls|major league soccer)\b/i, 253],
    [/\b(galatasaray|fenerbahce|besiktas|trabzonspor|super lig|süper lig)\b/i, 203],
    [/\b(champions league|ucl|uefa champions)\b/i, 2],
  ];
  for (const [re, targetId] of matchRule) {
    if (re.test(hay)) {
      const found = leagues.find((l) => l.id === targetId);
      if (found) return found;
    }
  }
  return leagues.find((l) => l.id === fallbackId) || null;
}

export async function fetchEspnNews(leagues: LeagueInfo[]): Promise<Array<NewsArticle & { isoDate: string }>> {
  const targetIds = [203, 140, 39, 135, 78, 61, 307, 253];
  const results = await Promise.all(
    targetIds.map(async (leagueId) => {
      const slug = ESPN_LEAGUE_SLUGS[leagueId];
      const meta = leagues.find((l) => l.id === leagueId);
      if (!slug || !meta) return [] as Array<NewsArticle & { isoDate: string }>;
      try {
        const resp = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/news?limit=4`, {
          headers: { 'User-Agent': BROWSER_UA, Accept: 'application/json' },
          signal: AbortSignal.timeout(7000),
        });
        if (!resp.ok) return [] as Array<NewsArticle & { isoDate: string }>;
        const data = (await resp.json()) as { articles?: EspnNewsItem[] };
        const items = Array.isArray(data.articles) ? data.articles : [];
        return items
          .filter((a) => Boolean(a.headline))
          .map((a, idx): NewsArticle & { isoDate: string } => {
            const headline = String(a.headline).trim();
            const desc = String(a.description || a.headline).trim();
            const resolvedMeta = resolveEspnArticleLeague(headline, desc, leagueId, leagues) || meta;
            const isoDate = a.published || new Date(0).toISOString();
            const pubDate = a.published ? formatBaghdadDateKey(a.published) : '';
            const pubTime = a.published ? formatBaghdadHHMM(a.published) : '';
            const isTransfer = /transfer|sign|deal|bid|move|loan/i.test(`${headline} ${desc}`);
            const isChampions = resolvedMeta.id === 2 || /champions league|ucl/i.test(`${headline} ${desc}`);
            const category = isChampions ? 'champions' : isTransfer ? 'transfers' : 'breaking';
            const categoryLabel =
              category === 'champions'
                ? 'چامپیۆنزلیگ'
                : category === 'transfers'
                  ? 'گواستنەوە'
                  : 'هەواڵی گرنگ';
            return {
              id: `espn-news-${resolvedMeta.id}-${a.id || idx}`,
              title: headline,
              summary: desc,
              category,
              categoryLabel,
              leagueId: resolvedMeta.id,
              leagueName: resolvedMeta.name,
              source: 'ESPN FC',
              publishedLabel: pubDate ? `${pubDate} · ${pubTime}` : 'هەواڵی نوێ',
              image: a.images?.[0]?.url || '/src/assets/images/stadium_night_hero_1798124228293.jpg',
              url: a.links?.web?.href,
              isoDate,
            };
          });
      } catch (err) {
        console.error(`[KurdSport] ESPN news failed for ${slug}:`, err instanceof Error ? err.message : err);
        return [] as Array<NewsArticle & { isoDate: string }>;
      }
    }),
  );

  const flat = results.flat();
  const seen = new Set<string>();
  const unique = flat.filter((a) => {
    const key = a.title.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  console.log(`[KurdSport] ESPN news fetched ${unique.length} real articles.`);
  return unique.slice(0, 32);
}
