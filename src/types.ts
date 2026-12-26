export type TabId = 'matches' | 'highlights' | 'live' | 'standings' | 'players' | 'news';

export type DataSourceKind = 'api' | 'grounded' | 'sample';

export type MatchStatusType = 'live' | 'upcoming' | 'finished';

export interface TeamInfo {
  id: number;
  name: string;
  shortName: string;
  logo?: string;
  primaryColor: string;
  secondaryColor: string;
}

export interface MatchEvent {
  id: string;
  minute: number;
  type: 'goal' | 'yellow' | 'red' | 'sub' | 'var' | 'chance';
  team: 'home' | 'away';
  player: string;
  detail?: string;
}

export interface LiveTrackerSnapshot {
  ballX: number; // 0..100
  ballY: number; // 0..100
  possessionHome: number;
  shotsHome: number;
  shotsAway: number;
  cornersHome: number;
  cornersAway: number;
  xgHome: number;
  xgAway: number;
  pressureLabel: string;
  lastAlert: string;
  lastAlertType: 'goal' | 'yellow' | 'red' | 'attack' | 'var';
  homePlayers: Array<{ num: number; name: string; x: number; y: number }>;
  awayPlayers: Array<{ num: number; name: string; x: number; y: number }>;
}

export interface MatchItem {
  id: number;
  leagueId: number;
  leagueName: string;
  leagueCountry: string;
  leagueLogo?: string;
  leagueColor: string;
  isCup?: boolean;
  round: string;
  dateKey: 'yesterday' | 'today' | 'tomorrow' | string; // YYYY-MM-DD in Asia/Baghdad
  isoTime: string;
  baghdadTime: string;
  status: MatchStatusType;
  statusLabel: string;
  minute?: number;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  homeScore: number | null;
  awayScore: number | null;
  halftimeHome?: number | null;
  halftimeAway?: number | null;
  stadium: string;
  referee: string;
  tvChannel: string;
  externalUrl?: string;
  streamUrl?: string;
  events: MatchEvent[];
  tracker?: LiveTrackerSnapshot;
}

export interface LeagueInfo {
  id: number;
  name: string;
  shortName: string;
  country: string;
  season: string;
  teamsCount: number;
  isCup: boolean;
  color: string;
  description: string;
  championLast: string;
  logo?: string;
}

export interface StandingRow {
  rank: number;
  team: TeamInfo;
  played: number;
  win: number;
  draw: number;
  loss: number;
  goalsFor: number;
  goalsAgainst: number;
  goalsDiff: number;
  points: number;
  form: Array<'W' | 'D' | 'L'>;
  zone?: 'champions' | 'europa' | 'relegation' | 'none';
}

export interface PlayerStat {
  id: number;
  name: string;
  teamName: string;
  teamColor: string;
  teamShort: string;
  leagueId: number;
  position: string;
  age: number;
  nationality: string;
  appearances: number;
  minutes: number;
  goals: number;
  assists: number;
  rating: number;
  tackles: number;
  keyPasses: number;
  shotsOnTarget: number;
  yellowCards: number;
  redCards: number;
  number: number;
  photo?: string;
  history: Array<{ season: string; club: string; apps: number; goals: number; assists: number }>;
}

export interface HighlightItem {
  id: string;
  title: string;
  leagueId: number;
  leagueName: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  homeScore: number;
  awayScore: number;
  halftimeHome: number;
  halftimeAway: number;
  dateLabel: string;
  stadium: string;
  referee: string;
  duration: string;
  thumbnail: string;
  youtubeUrl: string;
  sourceLabel: string;
  viewsLabel: string;
}

export type NewsCategory = 'all' | 'breaking' | 'transfers' | 'champions';

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  category: Exclude<NewsCategory, 'all'>;
  categoryLabel: string;
  leagueId: number;
  leagueName: string;
  source: string;
  publishedLabel: string;
  image: string;
  url?: string;
}

export interface CoachQuote {
  id: string;
  coachName: string;
  clubName: string;
  quote: string;
  matchContext: string;
  dateLabel: string;
  accentColor: string;
  backdropImage: string;
}

export interface TickerItem {
  id: string;
  text: string;
  createdAt: string;
}

export interface AnalyticsSnapshot {
  onlineNow: number;
  uniqueVisitors: number;
  todayVisitors: number;
  totalVisits: number;
  dailyStats: Array<{ dateLabel: string; visitors: number }>;
  recentVisits: Array<{
    id: string;
    timeLabel: string;
    visitType: 'سەردانیکەری نوێ' | 'گەڕانەوە';
    deviceType: 'مۆبایل' | 'کۆمپیوتەر';
  }>;
}

export interface AdminChannelConfig {
  matchId: number;
  tvChannel: string;
  externalUrl: string;
  streamUrl?: string;
  matchLabel?: string;
}

export interface TeamStandingSummary {
  rank: number;
  name: string;
  played: number;
  win: number;
  draw: number;
  loss: number;
  goalsFor: number;
  goalsAgainst: number;
  goalsDiff: number;
  points: number;
  form: Array<'W' | 'D' | 'L'>;
}

export interface MatchPrediction {
  matchId: number;
  homeWinProb: number;
  drawProb: number;
  awayWinProb: number;
  predictedHomeScore: number;
  predictedAwayScore: number;
  confidence: 'بەرز' | 'مامناوەند' | 'کەم';
  verdict: string;
  analysis: string;
  keyFactors: string[];
  homeStats: TeamStandingSummary | null;
  awayStats: TeamStandingSummary | null;
  generatedAt: string;
}

export interface ClubSearchResult {
  id: number;
  name: string;
  rawName: string;
  logo?: string;
  primaryColor: string;
  secondaryColor: string;
  competitionId?: number;
  leagueId?: number;
  leagueName?: string;
  country?: string;
}

export interface ClubSquadPlayer {
  id: number;
  name: string;
  number: number;
  age: number;
  height: number;
  positionGroup: 'gk' | 'def' | 'mid' | 'fwd';
  positionName: string;
  roleName: string;
}

export interface ClubProfile {
  club: ClubSearchResult;
  standing: StandingRow | null;
  recentResults: MatchItem[];
  upcomingFixtures: MatchItem[];
  squad: ClubSquadPlayer[];
}

export interface MatchDetailStat {
  id: number;
  name: string;
  homeValue: string;
  awayValue: string;
  homePct: number;
}

export interface MatchDetailEvent {
  id: string;
  minute: string;
  type: 'goal' | 'yellow' | 'red' | 'sub' | 'other';
  typeName: string;
  team: 'home' | 'away';
  playerName: string;
  extraPlayerName?: string;
}

export interface MatchDetailLineupPlayerStat {
  label: string;
  value: string;
}

export interface MatchDetailLineupPlayer {
  id: number;
  athleteId?: number;
  name: string;
  shortName: string;
  number: number;
  photo?: string;
  position: string;
  positionGroup: 'gk' | 'def' | 'mid' | 'fwd' | 'coach';
  roleName?: string;
  isStarter: boolean;
  status: 'starter' | 'bench' | 'missing' | 'coach';
  rating: number | null;
  fieldLine?: number; // 0 (GK) .. 100 (FWD)
  fieldSide?: number; // 0 (Left) .. 100 (Right)
  line?: number;
  minutes?: string;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  subInMinute?: string;
  subOutMinute?: string;
  heatMap?: string;
  stats: MatchDetailLineupPlayerStat[];
}

export interface H2HGame {
  id: number;
  dateKey: string;
  competitionName: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  homeScore: number;
  awayScore: number;
  winner: 'home' | 'away' | 'draw';
}

export interface H2HSummary {
  gameId: number;
  homeTeamId: number;
  awayTeamId: number;
  homeWins: number;
  draws: number;
  awayWins: number;
  homeGoals: number;
  awayGoals: number;
  totalGames: number;
  games: H2HGame[];
}

export interface MatchFullDetail {
  gameId: number;
  venue: string;
  venueCapacity?: number;
  halftimeScore?: string;
  statusText: string;
  gameTimeDisplay: string;
  homeScore: number | null;
  awayScore: number | null;
  events: MatchDetailEvent[];
  stats: MatchDetailStat[];
  homeLineup: MatchDetailLineupPlayer[];
  awayLineup: MatchDetailLineupPlayer[];
  homeFormation: string;
  awayFormation: string;
  homeCoach?: string;
  awayCoach?: string;
  lineupStatus: string;
}

export interface PlayerSearchResult {
  id: number;
  name: string;
  shortName: string;
  photo?: string;
  clubId?: number;
  clubName?: string;
  clubLogo?: string;
  nationality?: string;
  position?: string;
  popularityRank?: number;
}

export interface PlayerCompetitionStat {
  competitionName: string;
  competitionId?: number;
  appearances: string;
  goals: string;
  assists: string;
  rating: string;
  yellowCards: string;
  redCards: string;
  minutes: string;
}

export interface PlayerRecentMatch {
  gameId: number;
  leagueName: string;
  dateKey: string;
  baghdadTime: string;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatusType;
  statusLabel: string;
}

export interface PlayerProfile {
  id: number;
  name: string;
  shortName: string;
  photo?: string;
  age: number;
  jerseyNumber: number;
  position: string;
  roleName?: string;
  nationality: string;
  contractUntil?: string;
  club: {
    id: number;
    name: string;
    logo?: string;
    primaryColor: string;
  } | null;
  nationalTeam?: {
    id: number;
    name: string;
    logo?: string;
  } | null;
  bioStats: Array<{ label: string; value: string }>;
  highlightStats: PlayerCompetitionStat[];
  trophies: Array<{ name: string; count: number }>;
  recentMatches: PlayerRecentMatch[];
}

