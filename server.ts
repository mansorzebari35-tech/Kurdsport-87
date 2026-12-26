import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { XMLParser } from 'fast-xml-parser';
import { z } from 'zod';
import {
  getBaghdadDateString,
  IMG_STADIUM_HERO,
  LEAGUES,
} from './server/sampleData.ts';
import { fetchEspnMatches, fetchEspnNews, fetchEspnPlayers, fetchEspnStandings } from './server/espn.ts';
import {
  fetchIraqMatchesFromTsdb,
  fetchIraqStandingsFromTsdb,
  fetchOfficialYouTubeHighlights,
  searchMatchHighlightVideos,
} from './server/realFeeds.ts';
import {
  fetch365ArticleDetail,
  fetch365CoachQuotes,
  fetch365H2H,
  fetch365MagazineNews,
  fetch365MatchDetail,
  fetch365Matches,
  fetch365PlayerProfile,
  fetch365Players,
  fetch365Standings,
  fetch365TeamProfile,
  getDiscovered365Leagues,
  search365Clubs,
  search365Players,
} from './server/scores365.ts';
import type {
  AdminChannelConfig,
  CoachQuote,
  HighlightItem,
  MatchItem,
  MatchPrediction,
  NewsArticle,
  PlayerStat,
  StandingRow,
  TeamStandingSummary,
  TickerItem,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// -----------------------------
// Safe Cache Helper
// -----------------------------
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}
const cache = new Map<string, CacheEntry<unknown>>();
const lastGoodCache = new Map<string, unknown>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function getLastGood<T>(key: string): T | null {
  return (lastGoodCache.get(key) as T) ?? null;
}

function setCached<T>(key: string, value: T, ttlMs: number): T {
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  if (Array.isArray(value) ? value.length > 0 : Boolean(value)) {
    lastGoodCache.set(key, value);
  }
  return value;
}

const TTL_LIVE_MS = 3 * 60 * 1000; // 3 minutes
const TTL_FIXTURES_MS = 15 * 60 * 1000; // 15 minutes
const TTL_ESPN_MS = 5 * 60 * 1000; // 5 minutes for zero-quota ESPN public JSON
const TTL_IRAQ_GROUNDED_MS = 15 * 60 * 1000; // 15 minutes cache for Iraq Stars League grounding
const TTL_GROUNDED_MS = 15 * 60 * 1000; // 15 minutes
const TTL_STANDINGS_MS = 6 * 60 * 60 * 1000; // 6 hours
const TTL_NEWS_MS = 5 * 60 * 1000; // 5 minutes for real-time 365Scores news
const GEMINI_MIN_SPACING_MS = 12 * 1000; // Spacing for background grounding jobs only
const inFlightRequests = new Map<string, Promise<unknown>>();

let geminiRateLimitedUntil = 0;
let lastGeminiCallAt = 0;
let geminiQueueChain: Promise<void> = Promise.resolve();

function isGeminiRateLimited(): boolean {
  return Date.now() < geminiRateLimitedUntil;
}

function handleGeminiError(context: string, err: unknown): void {
  const status = (err as { statusCode?: number; status?: number })?.statusCode ?? (err as { status?: number })?.status;
  const msg = err instanceof Error ? err.message : String(err);
  if (status === 429 || msg.includes('429') || msg.includes('too_many_requests') || msg.includes('quota')) {
    geminiRateLimitedUntil = Date.now() + 60 * 1000;
    console.warn(`[KurdSport] ${context}: Gemini rate limit (429) reached; pausing Gemini queue for 60s.`);
    return;
  }
  console.error(`[KurdSport] ${context} failed:`, msg);
}

/**
 * Serializes ALL Gemini API calls through a single FIFO queue with >= 30s spacing
 * so multiple parallel requests can NEVER fire at once or trigger 429 bursts.
 */
function runQueuedGemini<T>(label: string, task: () => Promise<T>): Promise<T | null> {
  if (isGeminiRateLimited()) {
    console.log(`[KurdSport] Gemini queue skipping "${label}" during 429 cooldown.`);
    return Promise.resolve(null);
  }
  let resolveOuter: (val: T | null) => void;
  const outerPromise = new Promise<T | null>((resolve) => {
    resolveOuter = resolve;
  });

  geminiQueueChain = geminiQueueChain
    .then(async () => {
      if (isGeminiRateLimited()) {
        resolveOuter(null);
        return;
      }
      const elapsed = Date.now() - lastGeminiCallAt;
      if (lastGeminiCallAt > 0 && elapsed < GEMINI_MIN_SPACING_MS) {
        const waitMs = GEMINI_MIN_SPACING_MS - elapsed;
        console.log(`[KurdSport] Gemini queue waiting ${Math.ceil(waitMs / 1000)}s before "${label}"...`);
        await new Promise((r) => setTimeout(r, waitMs));
      }
      if (isGeminiRateLimited()) {
        resolveOuter(null);
        return;
      }
      lastGeminiCallAt = Date.now();
      try {
        const result = await task();
        resolveOuter(result);
      } catch (err) {
        handleGeminiError(label, err);
        resolveOuter(null);
      }
    })
    .catch((err) => {
      handleGeminiError(label, err);
      resolveOuter(null);
    });

  return outerPromise;
}

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

type DataSourceKind = 'api' | 'grounded' | 'sample';

// -----------------------------
// Server-side Mutable Content (Admin-managed only; real data fetched from live feeds)
// -----------------------------
let tickerItems: TickerItem[] = [];
let coachQuotes: CoachQuote[] = [];
let highlights: HighlightItem[] = [];
let groundedQuotes: CoachQuote[] = [];
let autoCoachQuotes: CoachQuote[] = [];
let autoQuotesFetchInFlight = false;
let autoQuotesLastFetchedAt = 0;
const autoQuoteKuCache = new Map<string, CoachQuote>();
const STREAM_LINKS_PATH = path.resolve(__dirname, 'server', 'stream-links.json');
const channelOverrides = new Map<number, AdminChannelConfig>();

function loadChannelOverrides(): void {
  try {
    if (!fs.existsSync(STREAM_LINKS_PATH)) return;
    const raw = fs.readFileSync(STREAM_LINKS_PATH, 'utf8');
    const parsed = JSON.parse(raw) as AdminChannelConfig[];
    if (!Array.isArray(parsed)) return;
    for (const item of parsed) {
      if (item && Number.isInteger(item.matchId) && item.matchId > 0) {
        channelOverrides.set(item.matchId, item);
      }
    }
  } catch (err) {
    console.warn('[KurdSport] Could not load saved stream links:', err instanceof Error ? err.message : err);
  }
}

function saveChannelOverrides(): void {
  try {
    fs.writeFileSync(STREAM_LINKS_PATH, JSON.stringify(Array.from(channelOverrides.values()), null, 2), 'utf8');
  } catch (err) {
    console.warn('[KurdSport] Could not persist stream links:', err instanceof Error ? err.message : err);
  }
}

loadChannelOverrides();

// -----------------------------
// Admin Auth (Server-only scrypt + Bearer session tokens)
// -----------------------------
let claimedAdminHash: string | null = null;
const activeAdminSessions = new Map<string, number>(); // token -> expiresAt
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function timingSafeMatchString(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function isValidAdminToken(req: express.Request): boolean {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token) return false;
  const exp = activeAdminSessions.get(token);
  if (!exp) return false;
  if (Date.now() > exp) {
    activeAdminSessions.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!isValidAdminToken(req)) {
    res.status(401).json({ error: 'پێویستە وەک بەڕێوەبەر بچیتە ژوورەوە' });
    return;
  }
  next();
}

function sanitizeHttpUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function parseJsonFromText<T>(raw?: string | null): T | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const startObj = candidate.indexOf('{');
    const endObj = candidate.lastIndexOf('}');
    const startArr = candidate.indexOf('[');
    const endArr = candidate.lastIndexOf(']');
    if (startArr !== -1 && endArr > startArr && (startObj === -1 || startArr < startObj)) {
      try {
        return JSON.parse(candidate.slice(startArr, endArr + 1)) as T;
      } catch {
        return null;
      }
    }
    if (startObj !== -1 && endObj > startObj) {
      try {
        return JSON.parse(candidate.slice(startObj, endObj + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function extractCitationUrls(interaction: unknown): Array<{ url: string; title?: string }> {
  const sources: Array<{ url: string; title?: string }> = [];
  const steps = (interaction as { steps?: Array<{ type?: string; content?: Array<{ type?: string; annotations?: Array<{ type?: string; url?: string; title?: string }> }> }> })?.steps;
  if (!Array.isArray(steps)) return sources;
  for (const step of steps) {
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations) {
            if (ann.type === 'url_citation' && ann.url) {
              const clean = sanitizeHttpUrl(ann.url);
              if (clean && !sources.some((s) => s.url === clean)) {
                sources.push({ url: clean, title: ann.title });
              }
            }
          }
        }
      }
    }
  }
  return sources;
}

// -----------------------------
// Visitor Analytics (100% Real, Zero Fake Seeds)
// -----------------------------
interface VisitRecord {
  id: string;
  sessionId: string;
  timestamp: number;
  dateBaghdad: string;
  timeLabel: string;
  visitType: 'سەردانیکەری نوێ' | 'گەڕانەوە';
  deviceType: 'مۆبایل' | 'کۆمپیوتەر';
}

const ANALYTICS_FILE = path.resolve(__dirname, '.real-analytics.json');
const uniqueSessions = new Set<string>();
const onlineSessions = new Map<string, number>(); // sessionId -> lastSeen
const dailyVisitorSets = new Map<string, Set<string>>();
let totalVisitsCount = 0;
const recentVisits: VisitRecord[] = [];

function loadRealAnalytics(): void {
  try {
    if (!fs.existsSync(ANALYTICS_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(ANALYTICS_FILE, 'utf8')) as {
      uniqueSessions?: string[];
      daily?: Record<string, string[]>;
      totalVisits?: number;
      recentVisits?: VisitRecord[];
    };
    if (Array.isArray(raw.uniqueSessions)) {
      for (const s of raw.uniqueSessions) {
        if (typeof s === 'string' && !s.startsWith('seed-')) uniqueSessions.add(s);
      }
    }
    if (raw.daily && typeof raw.daily === 'object') {
      for (const [day, list] of Object.entries(raw.daily)) {
        if (Array.isArray(list)) {
          dailyVisitorSets.set(day, new Set(list.filter((s) => typeof s === 'string' && !s.startsWith('seed-'))));
        }
      }
    }
    if (typeof raw.totalVisits === 'number' && Number.isFinite(raw.totalVisits) && raw.totalVisits >= 0) {
      totalVisitsCount = raw.totalVisits;
    }
    if (Array.isArray(raw.recentVisits)) {
      for (const rv of raw.recentVisits.slice(0, 50)) {
        if (rv && typeof rv.sessionId === 'string' && !rv.sessionId.startsWith('seed-')) {
          recentVisits.push(rv);
        }
      }
    }
  } catch {
    // ignore corrupt/unavailable file and start cleanly at 0
  }
}

function saveRealAnalytics(): void {
  try {
    const daily: Record<string, string[]> = {};
    for (let offset = -14; offset <= 0; offset++) {
      const k = getBaghdadDateString(offset);
      const set = dailyVisitorSets.get(k);
      if (set && set.size > 0) daily[k] = Array.from(set).slice(-2000);
    }
    fs.writeFileSync(
      ANALYTICS_FILE,
      JSON.stringify({
        uniqueSessions: Array.from(uniqueSessions).slice(-5000),
        daily,
        totalVisits: totalVisitsCount,
        recentVisits: recentVisits.slice(0, 50),
      }),
      'utf8',
    );
  } catch {
    // ignore write failures in read-only runtimes
  }
}

loadRealAnalytics();

function getAnalyticsSnapshot() {
  const now = Date.now();
  const fiveMinAgo = now - 5 * 60 * 1000;
  for (const [sid, ts] of onlineSessions.entries()) {
    if (ts < fiveMinAgo) onlineSessions.delete(sid);
  }
  const todayKey = getBaghdadDateString(0);
  const todayCount = dailyVisitorSets.get(todayKey)?.size ?? 0;

  const dailyStats = [];
  for (let offset = -5; offset <= 0; offset++) {
    const key = getBaghdadDateString(offset);
    const label =
      offset === 0
        ? 'ئەمڕۆ'
        : offset === -1
          ? 'دوێنێ'
          : key.slice(5).replace('-', '/');
    dailyStats.push({
      dateLabel: label,
      visitors: dailyVisitorSets.get(key)?.size ?? 0,
    });
  }

  return {
    onlineNow: onlineSessions.size,
    uniqueVisitors: uniqueSessions.size,
    todayVisitors: todayCount,
    totalVisits: totalVisitsCount,
    dailyStats,
    recentVisits: recentVisits.slice(0, 12).map(({ id, timeLabel, visitType, deviceType }) => ({
      id,
      timeLabel,
      visitType,
      deviceType,
    })),
  };
}

// -----------------------------
// Gemini Client (Server-side only)
// -----------------------------
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    console.warn('[KurdSport] GEMINI_API_KEY is not configured; live search grounding & translation unavailable.');
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// -----------------------------
// API-Football Client (optional)
// -----------------------------
const SUPPORTED_LEAGUE_IDS = new Set([542, 203, 307, 253, 140, 39, 135, 78, 61]);

const API_FOOTBALL_INVALID_COOLDOWN_MS = 30 * 60 * 1000;
const API_FOOTBALL_QUOTA_COOLDOWN_MS = 15 * 60 * 1000;
let apiFootballDisabledUntil = 0;
let apiFootballLastKey = '';
let apiFootballMode: 'direct' | 'rapidapi' = 'direct';

function normalizeApiFootballKey(raw: string | undefined): string {
  const cleaned = (raw || '').trim().replace(/^['"]|['"]$/g, '').trim();
  if (!cleaned || cleaned.length < 16) return '';
  if (/^(my_|your_|replace|placeholder|example|todo|null|undefined|<)/i.test(cleaned)) {
    return '';
  }
  return cleaned;
}

async function requestApiFootball<T>(
  endpoint: string,
  apiKey: string,
  mode: 'direct' | 'rapidapi',
): Promise<{ ok: boolean; data: T | null; tokenError: boolean; quotaError: boolean; status: number }> {
  const url =
    mode === 'rapidapi'
      ? `https://api-football-v1.p.rapidapi.com/v3${endpoint}`
      : `https://v3.football.api-sports.io${endpoint}`;
  const headers: Record<string, string> =
    mode === 'rapidapi'
      ? {
          'x-rapidapi-key': apiKey,
          'x-rapidapi-host': 'api-football-v1.p.rapidapi.com',
        }
      : {
          'x-apisports-key': apiKey,
        };

  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    return {
      ok: false,
      data: null,
      tokenError: response.status === 401 || response.status === 403,
      quotaError: response.status === 429,
      status: response.status,
    };
  }
  const json = (await response.json()) as { response?: T; errors?: Record<string, string> | string[] };
  const errObj = json.errors && typeof json.errors === 'object' && !Array.isArray(json.errors) ? json.errors : null;
  const errArr = Array.isArray(json.errors) ? json.errors : [];
  const hasErr = errArr.length > 0 || (errObj !== null && Object.keys(errObj).length > 0);
  if (hasErr) {
    const serialized = JSON.stringify(json.errors).toLowerCase();
    const tokenError =
      Boolean(errObj?.token) ||
      serialized.includes('missing application key') ||
      serialized.includes('invalid') && serialized.includes('key');
    const quotaError = Boolean(errObj?.requests) || serialized.includes('limit') || serialized.includes('quota');
    return { ok: false, data: null, tokenError, quotaError, status: response.status };
  }
  return { ok: true, data: json.response ?? null, tokenError: false, quotaError: false, status: response.status };
}

async function fetchApiFootball<T>(endpoint: string): Promise<T | null> {
  const apiKey = normalizeApiFootballKey(process.env.API_FOOTBALL_KEY);
  if (!apiKey) return null;

  // Reset cooldown if the key changed
  if (apiKey !== apiFootballLastKey) {
    apiFootballLastKey = apiKey;
    apiFootballDisabledUntil = 0;
    apiFootballMode = 'direct';
  }
  if (Date.now() < apiFootballDisabledUntil) return null;

  try {
    let result = await requestApiFootball<T>(endpoint, apiKey, apiFootballMode);

    // If direct api-sports rejected the key, try RapidAPI once in case the user provided a RapidAPI key
    if (!result.ok && result.tokenError && apiFootballMode === 'direct') {
      const rapidResult = await requestApiFootball<T>(endpoint, apiKey, 'rapidapi');
      if (rapidResult.ok) {
        apiFootballMode = 'rapidapi';
        console.log('[KurdSport] Connected to API-Football via RapidAPI host.');
        return rapidResult.data;
      }
      result = rapidResult;
    }

    if (result.ok) return result.data;

    if (result.tokenError) {
      apiFootballDisabledUntil = Date.now() + API_FOOTBALL_INVALID_COOLDOWN_MS;
      console.log('[KurdSport] Optional API_FOOTBALL_KEY was rejected by API-Football; using ESPN live feed fallback.');
      return null;
    }
    if (result.quotaError) {
      apiFootballDisabledUntil = Date.now() + API_FOOTBALL_QUOTA_COOLDOWN_MS;
      console.log('[KurdSport] API-Football quota reached; pausing for 15m and using ESPN live feed fallback.');
      return null;
    }
    console.warn(`[KurdSport] API-Football HTTP ${result.status} on ${endpoint}; using ESPN fallback.`);
    return null;
  } catch (err) {
    console.warn(`[KurdSport] API-Football fetch skipped on ${endpoint}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

function applyChannelOverrides(matches: MatchItem[]): MatchItem[] {
  return matches.map((m) => {
    const ov = channelOverrides.get(m.id);
    if (!ov) return m;
    return {
      ...m,
      tvChannel: ov.tvChannel || m.tvChannel,
      externalUrl: ov.externalUrl || m.externalUrl,
      streamUrl: ov.streamUrl || undefined,
    };
  });
}

function withLiveSimulation(matches: MatchItem[]): MatchItem[] {
  const secTick = Math.floor(Date.now() / 4000);
  return matches.map((m) => {
    if (m.status !== 'live' || !m.tracker) return m;
    const phase = (secTick + m.id) % 12;
    const ballX = Math.max(12, Math.min(88, Math.round(m.tracker.ballX + Math.sin(phase * 0.9) * 16)));
    const ballY = Math.max(14, Math.min(86, Math.round(m.tracker.ballY + Math.cos(phase * 0.7) * 18)));
    return {
      ...m,
      tracker: {
        ...m.tracker,
        ballX,
        ballY,
      },
    };
  });
}

function defaultPaletteForTeam(name: string, idx: number): { primaryColor: string; secondaryColor: string } {
  const n = name.toLowerCase();
  if (n.includes('بەرشە') || n.includes('barcelona')) return { primaryColor: '#1d4ed8', secondaryColor: '#dc2626' };
  if (n.includes('ڕیاڵ') || n.includes('ريال') || n.includes('real madrid')) return { primaryColor: '#f8fafc', secondaryColor: '#f59e0b' };
  if (n.includes('لیڤەر') || n.includes('liverpool')) return { primaryColor: '#dc2626', secondaryColor: '#fef2f2' };
  if (n.includes('ئارسناڵ') || n.includes('arsenal')) return { primaryColor: '#ef4444', secondaryColor: '#ffffff' };
  if (n.includes('سیتی') || n.includes('manchester city')) return { primaryColor: '#38bdf8', secondaryColor: '#ffffff' };
  if (n.includes('هەولێر') || n.includes('erbil')) return { primaryColor: '#eab308', secondaryColor: '#0f172a' };
  if (n.includes('شورتە') || n.includes('shorta')) return { primaryColor: '#16a34a', secondaryColor: '#f0fdf4' };
  if (n.includes('دهۆک') || n.includes('duhok')) return { primaryColor: '#facc15', secondaryColor: '#1d4ed8' };
  if (n.includes('زاخۆ') || n.includes('zakho')) return { primaryColor: '#ef4444', secondaryColor: '#ffffff' };
  if (n.includes('ئینتەر') || n.includes('inter')) return { primaryColor: '#1d4ed8', secondaryColor: '#0f172a' };
  if (n.includes('پاریس') || n.includes('psg') || n.includes('paris')) return { primaryColor: '#1e3a8a', secondaryColor: '#dc2626' };
  const palettes = [
    { primaryColor: '#0ea5e9', secondaryColor: '#0f172a' },
    { primaryColor: '#10b981', secondaryColor: '#064e3b' },
    { primaryColor: '#f59e0b', secondaryColor: '#1e293b' },
    { primaryColor: '#ef4444', secondaryColor: '#1e293b' },
    { primaryColor: '#6366f1', secondaryColor: '#0f172a' },
  ];
  return palettes[idx % palettes.length];
}

// -----------------------------
// Google Search Grounded Live Data (Matches + Today's Coach Quotes)
// -----------------------------
const groundedMatchSchema = z.object({
  leagueId: z.coerce.number().int().optional(),
  leagueName: z.string().min(1),
  leagueCountry: z.string().optional(),
  round: z.string().optional(),
  baghdadTime: z.string().optional(),
  status: z.enum(['live', 'upcoming', 'finished']),
  minute: z.coerce.number().int().min(0).max(150).nullable().optional(),
  homeTeam: z.string().min(1),
  awayTeam: z.string().min(1),
  homeScore: z.coerce.number().int().min(0).max(30).nullable().optional(),
  awayScore: z.coerce.number().int().min(0).max(30).nullable().optional(),
  stadium: z.string().optional(),
  tvChannel: z.string().optional(),
});

const groundedBundleSchema = z.object({
  matches: z.array(groundedMatchSchema).optional().default([]),
  quotes: z
    .array(
      z.object({
        coachName: z.string().min(2),
        clubName: z.string().min(2),
        quote: z.string().min(8),
        matchContext: z.string().optional(),
      }),
    )
    .optional()
    .default([]),
});

const scheduledBackgroundJobs = new Set<string>();

async function fetchGroundedIraqMatchesAndQuotes(queryDate: string): Promise<{ matches: MatchItem[]; quotes: CoachQuote[] } | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  return runQueuedGemini(`Iraq Stars League grounding (${queryDate})`, async () => {
    console.log(`[KurdSport] Running queued Google Search grounding for Iraq Stars League (${queryDate})...`);
    const prompt = `Search the web ONLY for Iraq Stars League (دوري نجوم العراق / خولی ئەستێرەکانی عێراق) football matches around ${queryDate} (today's date, Asia/Baghdad timezone), including the latest finished/live/upcoming fixtures featuring clubs like Erbil, Duhok, Zakho, Newroz, Al-Shorta, Al-Quwa Al-Jawiya, Al-Zawraa, Al-Talaba.
Also include 1-2 recent real football coach quotes from today/yesterday.

Write ALL team names, stadium names, TV channels (usually وەرزشی عێراق), and coach quotes in natural Kurdish Sorani (کوردیی ناوەندی, Arabic script).

Return ONLY valid JSON:
{
  "matches": [
    {
      "leagueId": 542,
      "leagueName": "خولی ئەستێرەکانی عێراق",
      "leagueCountry": "عێراق",
      "round": "گەڕ",
      "baghdadTime": "18:30",
      "status": "live" | "upcoming" | "finished",
      "minute": null,
      "homeTeam": "هەولێر",
      "awayTeam": "شورتە",
      "homeScore": 2,
      "awayScore": 1,
      "stadium": "یاریگای فرەنسۆ هەریری",
      "tvChannel": "وەرزشی عێراق"
    }
  ],
  "quotes": [
    {
      "coachName": "ناوی ڕاهێنەر",
      "clubName": "ناوی یانە",
      "quote": "لێدوان بە کوردیی ناوەندی",
      "matchContext": "کۆنگرەی ڕۆژنامەوانی"
    }
  ]
}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const parsedRaw = parseJsonFromText<unknown>(interaction.output_text);
    const validated = groundedBundleSchema.safeParse(parsedRaw);
    if (!validated.success) {
      console.warn('[KurdSport] Iraq grounded matches JSON validation failed:', validated.error.issues.slice(0, 3));
      return null;
    }

    const citations = extractCitationUrls(interaction);
    const iraqLeague = LEAGUES.find((l) => l.id === 542) || LEAGUES[0];
    const mappedMatches: MatchItem[] = validated.data.matches.slice(0, 12).map((m, idx) => {
      const homePal = defaultPaletteForTeam(m.homeTeam, idx);
      const awayPal = defaultPaletteForTeam(m.awayTeam, idx + 2);
      const statusLabel =
        m.status === 'live'
          ? m.minute
            ? `${m.minute}'`
            : 'زیندوو'
          : m.status === 'finished'
            ? 'کۆتاییهاتوو'
            : m.baghdadTime || 'ئەمڕۆ';
      const defaultHomePlayers = [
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

      return {
        id: 542000 + idx,
        leagueId: 542,
        leagueName: iraqLeague.name,
        leagueCountry: 'عێراق',
        leagueColor: iraqLeague.color,
        isCup: false,
        round: m.round || 'خولی ئەستێرەکانی عێراق',
        dateKey: queryDate,
        isoTime: new Date().toISOString(),
        baghdadTime: m.baghdadTime || '18:30',
        status: m.status,
        statusLabel,
        minute: m.minute ?? undefined,
        homeTeam: {
          id: 542100 + idx * 2,
          name: m.homeTeam,
          shortName: m.homeTeam.slice(0, 3),
          ...homePal,
        },
        awayTeam: {
          id: 542100 + idx * 2 + 1,
          name: m.awayTeam,
          shortName: m.awayTeam.slice(0, 3),
          ...awayPal,
        },
        homeScore: m.homeScore ?? null,
        awayScore: m.awayScore ?? null,
        stadium: m.stadium || '',
        referee: 'دیارینەکراوە',
        tvChannel: m.tvChannel || 'وەرزشی عێراق',
        externalUrl: citations[0]?.url,
        events: [],
        tracker:
          m.status === 'live'
            ? {
                ballX: 52,
                ballY: 48,
                possessionHome: 51,
                shotsHome: 6,
                shotsAway: 5,
                cornersHome: 3,
                cornersAway: 2,
                xgHome: 0.9,
                xgAway: 0.7,
                pressureLabel: 'گەڕانی زیندوو',
                lastAlert: `${m.homeTeam} ${m.homeScore ?? 0} - ${m.awayScore ?? 0} ${m.awayTeam}`,
                lastAlertType: 'attack',
                homePlayers: defaultHomePlayers,
                awayPlayers: defaultHomePlayers.map((p) => ({ num: p.num + 11, name: p.name, x: 100 - p.x, y: 100 - p.y })),
              }
            : undefined,
      };
    });

    const mappedQuotes: CoachQuote[] = validated.data.quotes.slice(0, 3).map((q, idx) => ({
      id: `gq-${queryDate}-${idx}`,
      coachName: q.coachName,
      clubName: q.clubName,
      quote: q.quote,
      matchContext: q.matchContext || 'لێدوانی فەرمی ئەمڕۆ',
      dateLabel: 'ئەمڕۆ',
      accentColor: idx % 2 === 0 ? '#0ea5e9' : '#10b981',
      backdropImage: '/src/assets/images/coach_press_conference_1798124227660.jpg',
    }));

    console.log(`[KurdSport] Iraq grounded fetch succeeded: ${mappedMatches.length} matches, ${mappedQuotes.length} quotes.`);
    return { matches: mappedMatches, quotes: mappedQuotes };
  });
}

function scheduleIraqMatchesRefresh(queryDate: string): void {
  const iraqKey = `iraq_matches:${queryDate}`;
  if (getCached(iraqKey) || scheduledBackgroundJobs.has(iraqKey)) return;
  scheduledBackgroundJobs.add(iraqKey);
  fetchGroundedIraqMatchesAndQuotes(queryDate)
    .then((res) => {
      if (res && res.matches.length > 0) {
        setCached(iraqKey, res.matches, TTL_IRAQ_GROUNDED_MS);
        if (res.quotes.length > 0) {
          groundedQuotes = res.quotes;
        }
        // Invalidate composite matches cache so next poll includes fresh Iraq Stars League fixtures
        cache.delete(`matches:${queryDate}`);
        cache.delete('matches:today');
      }
    })
    .finally(() => {
      scheduledBackgroundJobs.delete(iraqKey);
    });
}

async function fetchGroundedIraqStandings(): Promise<StandingRow[] | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  const today = getBaghdadDateString(0);
  return runQueuedGemini('Iraq Stars League standings grounding', async () => {
    console.log(`[KurdSport] Running queued Google Search grounding for Iraq Stars League standings (${today})...`);
    const prompt = `Search the web for the CURRENT official Iraq Stars League (دوري نجوم العراق) standings table as of ${today}.
Return the top 10 teams with real stats and team names in Kurdish Sorani (Arabic script).
Return ONLY a valid JSON array:
[
  { "rank": 1, "team": "شورتە", "played": 18, "win": 13, "draw": 3, "loss": 2, "goalsFor": 35, "goalsAgainst": 14, "points": 42, "form": ["W","W","D","W","L"] }
]`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const rawArr = parseJsonFromText<unknown>(interaction.output_text);
    const schema = z.array(
      z.object({
        rank: z.coerce.number().int().min(1),
        team: z.string().min(1),
        played: z.coerce.number().int().min(0),
        win: z.coerce.number().int().min(0),
        draw: z.coerce.number().int().min(0),
        loss: z.coerce.number().int().min(0),
        goalsFor: z.coerce.number().int().min(0).optional().default(0),
        goalsAgainst: z.coerce.number().int().min(0).optional().default(0),
        points: z.coerce.number().int().min(0),
        form: z.array(z.enum(['W', 'D', 'L'])).optional().default([]),
      }),
    );
    const validated = schema.safeParse(rawArr);
    if (!validated.success || validated.data.length === 0) {
      console.warn('[KurdSport] Iraq grounded standings validation failed.');
      return null;
    }

    const total = validated.data.length;
    const rows: StandingRow[] = validated.data.map((r, idx) => {
      const pal = defaultPaletteForTeam(r.team, idx);
      return {
        rank: r.rank,
        team: {
          id: 542000 + r.rank,
          name: r.team,
          shortName: r.team.slice(0, 3),
          ...pal,
        },
        played: r.played,
        win: r.win,
        draw: r.draw,
        loss: r.loss,
        goalsFor: r.goalsFor,
        goalsAgainst: r.goalsAgainst,
        goalsDiff: r.goalsFor - r.goalsAgainst,
        points: r.points,
        form: r.form.slice(-5),
        zone: r.rank <= 2 ? 'champions' : r.rank <= 4 ? 'europa' : r.rank >= total - 1 && total >= 6 ? 'relegation' : 'none',
      };
    });
    console.log(`[KurdSport] Iraq grounded standings succeeded: ${rows.length} rows.`);
    return rows;
  });
}

function scheduleIraqStandingsRefresh(): void {
  const iraqKey = 'standings:542';
  if (getCached(iraqKey) || scheduledBackgroundJobs.has(iraqKey)) return;
  scheduledBackgroundJobs.add(iraqKey);
  fetchGroundedIraqStandings()
    .then((rows) => {
      if (rows && rows.length > 0) {
        setCached(iraqKey, { standings: rows, source: 'grounded' as const }, TTL_IRAQ_GROUNDED_MS);
      }
    })
    .finally(() => {
      scheduledBackgroundJobs.delete(iraqKey);
    });
}

async function refreshMatchesDataInBackground(
  dateParam: string | undefined,
  queryDate: string,
  cacheKey: string,
): Promise<{ matches: MatchItem[]; source: DataSourceKind }> {
  const existing = inFlightRequests.get(cacheKey) as Promise<{ matches: MatchItem[]; source: DataSourceKind }> | undefined;
  if (existing) return existing;

  const isExactDate = Boolean(dateParam && dateParam !== 'all');

  const work = (async (): Promise<{ matches: MatchItem[]; source: DataSourceKind }> => {
    // 1. Try API-Football if API_FOOTBALL_KEY is configured
    interface ApiFixture {
      fixture: { id: number; date: string; status: { short: string; elapsed: number | null }; venue?: { name?: string }; referee?: string };
      league: { id: number; name: string; country: string; logo?: string; round?: string };
      teams: { home: { id: number; name: string; logo?: string }; away: { id: number; name: string; logo?: string } };
      goals: { home: number | null; away: number | null };
      score: { halftime?: { home: number | null; away: number | null } };
    }
    const apiRes = await fetchApiFootball<ApiFixture[]>(`/fixtures?date=${queryDate}&timezone=Asia/Baghdad`);

    if (apiRes && Array.isArray(apiRes) && apiRes.length > 0) {
      const filtered = apiRes.filter((f) => SUPPORTED_LEAGUE_IDS.has(f.league.id));
      if (filtered.length > 0) {
        const mapped: MatchItem[] = filtered.slice(0, 40).map((f) => {
          const leagueMeta = LEAGUES.find((l) => l.id === f.league.id);
          const s = f.fixture.status.short;
          const isLive = ['1H', '2H', 'HT', 'ET', 'BT', 'P', 'LIVE'].includes(s);
          const isFin = ['FT', 'AET', 'PEN'].includes(s);
          const status: 'live' | 'upcoming' | 'finished' = isLive ? 'live' : isFin ? 'finished' : 'upcoming';
          const timeStr = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Baghdad',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }).format(new Date(f.fixture.date));
          return {
            id: f.fixture.id,
            leagueId: f.league.id,
            leagueName: leagueMeta?.name || f.league.name,
            leagueCountry: leagueMeta?.country || f.league.country,
            leagueLogo: f.league.logo,
            leagueColor: leagueMeta?.color || '#0ea5e9',
            isCup: leagueMeta?.isCup ?? false,
            round: f.league.round || '',
            dateKey: queryDate,
            isoTime: f.fixture.date,
            baghdadTime: timeStr,
            status,
            statusLabel: isLive ? (f.fixture.status.elapsed ? `${f.fixture.status.elapsed}'` : 'زیندوو') : isFin ? 'کۆتاییهاتوو' : timeStr,
            minute: f.fixture.status.elapsed ?? undefined,
            homeTeam: {
              id: f.teams.home.id,
              name: f.teams.home.name,
              shortName: f.teams.home.name.slice(0, 3),
              logo: f.teams.home.logo,
              primaryColor: '#0ea5e9',
              secondaryColor: '#0f172a',
            },
            awayTeam: {
              id: f.teams.away.id,
              name: f.teams.away.name,
              shortName: f.teams.away.name.slice(0, 3),
              logo: f.teams.away.logo,
              primaryColor: '#ef4444',
              secondaryColor: '#0f172a',
            },
            homeScore: f.goals.home,
            awayScore: f.goals.away,
            halftimeHome: f.score.halftime?.home ?? null,
            halftimeAway: f.score.halftime?.away ?? null,
            stadium: f.fixture.venue?.name || '',
            referee: f.fixture.referee || 'دیارینەکراوە',
            tvChannel: f.league.id === 542 ? 'وەرزشی عێراق' : '',
            events: [],
          };
        });
        setCached(cacheKey, { matches: mapped, source: 'api' }, dateParam === getBaghdadDateString(0) ? TTL_LIVE_MS : TTL_FIXTURES_MS);
        return { source: 'api', matches: withLiveSimulation(applyChannelOverrides(mapped)) };
      }
    }

    // 1. PRIMARY: Real-time 365Scores live feed (zero key, zero AI quota, exact live minutes!)
    const s365Matches = await fetch365Matches(
      LEAGUES,
      dateParam === 'all' ? undefined : queryDate,
      getBaghdadDateString(0),
    );
    if (s365Matches.length > 0) {
      const strictS365 = isExactDate
        ? s365Matches.filter((m) => m.dateKey === queryDate)
        : s365Matches;
      if (strictS365.length > 0) {
        const hasLive = strictS365.some((m) => m.status === 'live');
        const ttl = hasLive || !dateParam || dateParam === 'all' || queryDate === getBaghdadDateString(0)
          ? 25 * 1000 // 25s fresh cache, served stale-while-revalidate afterwards
          : 3 * 60 * 1000;
        const payload = { matches: strictS365, source: 'api' as const };
        setCached(cacheKey, payload, ttl);
        return { source: 'api', matches: withLiveSimulation(applyChannelOverrides(strictS365)) };
      }
    }

    // 2. Fallback: Real ESPN matches + real TheSportsDB Iraq Stars League (zero fake data!)
    const iraqMeta = LEAGUES.find((l) => l.id === 542);
    const [espnMatches, tsdbIraqAll] = await Promise.all([
      fetchEspnMatches(LEAGUES, dateParam === 'all' ? undefined : queryDate),
      iraqMeta ? fetchIraqMatchesFromTsdb(iraqMeta) : Promise.resolve([] as MatchItem[]),
    ]);

    const iraqCacheKey = `iraq_matches:${queryDate}`;
    const cachedIraqGrounded = getCached<MatchItem[]>(iraqCacheKey);
    const filteredTsdbIraq =
      dateParam === 'all'
        ? tsdbIraqAll
        : tsdbIraqAll.filter((m) => m.dateKey === queryDate);

    // Use real TSDB Iraq matches first; fall back to cached Gemini Iraq grounding only if TSDB had none
    const iraqMatches = filteredTsdbIraq.length > 0 ? filteredTsdbIraq : (cachedIraqGrounded || []);
    if (tsdbIraqAll.length === 0 && !cachedIraqGrounded) {
      scheduleIraqMatchesRefresh(queryDate);
    }

    const combined = [...iraqMatches, ...espnMatches].sort((a, b) => {
      const rank = (s: MatchItem['status']) => (s === 'live' ? 0 : s === 'upcoming' ? 1 : 2);
      const diff = rank(a.status) - rank(b.status);
      if (diff !== 0) return diff;
      return a.isoTime.localeCompare(b.isoTime);
    });

    const source: DataSourceKind =
      espnMatches.length > 0 || filteredTsdbIraq.length > 0
        ? 'api'
        : cachedIraqGrounded && cachedIraqGrounded.length > 0
          ? 'grounded'
          : 'api';

    const strictCombined = isExactDate
      ? combined.filter((m) => m.dateKey === queryDate)
      : combined;

    const fallbackMatches = strictCombined.length > 0
      ? strictCombined
      : (getLastGood<{ matches: MatchItem[]; source: DataSourceKind }>(cacheKey)?.matches ?? []);
    const payload = { matches: fallbackMatches, source };
    setCached(cacheKey, payload, fallbackMatches.length > 0 ? TTL_ESPN_MS : 20 * 1000);
    return { source, matches: withLiveSimulation(applyChannelOverrides(fallbackMatches)) };
  })();

  inFlightRequests.set(cacheKey, work);
  try {
    return await work;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

async function getMatchesData(
  dateParam?: string,
  opts?: { forceRefresh?: boolean },
): Promise<{ matches: MatchItem[]; source: DataSourceKind }> {
  const isAll = dateParam === 'all';
  const queryDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
    ? dateParam
    : getBaghdadDateString(0);
  const cacheKey = isAll ? 'matches:all' : `matches:${queryDate}`;

  if (!opts?.forceRefresh) {
    const cached = getCached<{ matches: MatchItem[]; source: DataSourceKind }>(cacheKey);
    if (cached) {
      return {
        source: cached.source,
        matches: withLiveSimulation(applyChannelOverrides(cached.matches)),
      };
    }

    // Stale-while-revalidate: return last good data in <5ms while refreshing silently!
    const lastGood = getLastGood<{ matches: MatchItem[]; source: DataSourceKind }>(cacheKey);
    if (lastGood && lastGood.matches.length > 0) {
      void refreshMatchesDataInBackground(dateParam, queryDate, cacheKey).catch(() => undefined);
      return {
        source: lastGood.source,
        matches: withLiveSimulation(applyChannelOverrides(lastGood.matches)),
      };
    }
  }

  return refreshMatchesDataInBackground(dateParam, queryDate, cacheKey);
}

async function getStandingsData(leagueId: number): Promise<{ standings: StandingRow[]; source: DataSourceKind }> {
  const cacheKey = `standings:${leagueId}`;
  const cached = getCached<{ standings: StandingRow[]; source: DataSourceKind }>(cacheKey);
  if (cached) return cached;

  // 1. Try API-Football if key configured
  interface ApiStandingResp {
    league?: {
      standings?: Array<Array<{
        rank: number;
        team: { id: number; name: string; logo?: string };
        points: number;
        goalsDiff: number;
        form?: string;
        all: { played: number; win: number; draw: number; lose: number; goals: { for: number; against: number } };
      }>>;
    };
  }
  const apiRes = await fetchApiFootball<ApiStandingResp[]>(`/standings?league=${leagueId}&season=2025`);
  const table = apiRes?.[0]?.league?.standings?.[0];
  if (table && table.length > 0) {
    const mapped: StandingRow[] = table.map((r) => ({
      rank: r.rank,
      team: {
        id: r.team.id,
        name: r.team.name,
        shortName: r.team.name.slice(0, 3),
        logo: r.team.logo,
        primaryColor: '#0ea5e9',
        secondaryColor: '#0f172a',
      },
      played: r.all.played,
      win: r.all.win,
      draw: r.all.draw,
      loss: r.all.lose,
      goalsFor: r.all.goals.for,
      goalsAgainst: r.all.goals.against,
      goalsDiff: r.goalsDiff,
      points: r.points,
      form: (r.form || '').split('').slice(-5).filter((c): c is 'W' | 'D' | 'L' => c === 'W' || c === 'D' || c === 'L'),
      zone: r.rank <= 4 ? 'champions' : r.rank === 5 ? 'europa' : r.rank >= table.length - 2 ? 'relegation' : 'none',
    }));
    return setCached(cacheKey, { standings: mapped, source: 'api' as const }, TTL_STANDINGS_MS);
  }

  // 1. PRIMARY: Real-time 365Scores standings (full 20-team tables incl. Iraq Stars League + real form!)
  const s365Rows = await fetch365Standings(leagueId);
  if (s365Rows && s365Rows.length > 0) {
    return setCached(cacheKey, { standings: s365Rows, source: 'api' as const }, 2 * 60 * 1000);
  }

  // 2. Fallback: ESPN Free Public JSON Endpoints for European leagues (zero fake data!)
  if (leagueId !== 542) {
    const espnRows = await fetchEspnStandings(leagueId);
    if (espnRows && espnRows.length > 0) {
      return setCached(cacheKey, { standings: espnRows, source: 'api' as const }, TTL_FIXTURES_MS);
    }
    return setCached(cacheKey, { standings: [], source: 'api' as const }, TTL_LIVE_MS);
  }

  // 3. Fallback: Iraq Stars League (542) via TheSportsDB (zero fake rows!)
  const tsdbRows = await fetchIraqStandingsFromTsdb();
  if (tsdbRows.length > 0) {
    return setCached(cacheKey, { standings: tsdbRows, source: 'api' as const }, TTL_FIXTURES_MS);
  }
  const staleStandings = getLastGood<{ standings: StandingRow[]; source: DataSourceKind }>(cacheKey);
  if (staleStandings && staleStandings.standings.length > 0) {
    return staleStandings;
  }
  scheduleIraqStandingsRefresh();
  return { standings: [], source: 'api' as const };
}

async function getPlayersData(leagueId: number): Promise<PlayerStat[]> {
  const cacheKey = `players:${leagueId}`;
  const cached = getCached<PlayerStat[]>(cacheKey);
  if (cached) return cached;

  // 1. Try 365Scores live stats first (includes Iraq Stars League + all world leagues!)
  const s365Players = await fetch365Players(leagueId);
  if (s365Players.length > 0) {
    return setCached(cacheKey, s365Players, 5 * 60 * 1000);
  }

  // 2. Fallback to ESPN live statistics
  const realPlayers = await fetchEspnPlayers(leagueId);
  if (realPlayers.length > 0) {
    return setCached(cacheKey, realPlayers, TTL_FIXTURES_MS);
  }
  return getLastGood<PlayerStat[]>(cacheKey) || [];
}

// -----------------------------
// RSS News Fetching (Browser User-Agent) & Gemini Kurdish Sorani Translation
// -----------------------------
const ALLOWLISTED_RSS_FEEDS = [
  { url: 'https://feeds.bbci.co.uk/sport/football/rss.xml', source: 'BBC Sport' },
  { url: 'https://www.espn.com/espn/rss/soccer/news', source: 'ESPN FC' },
  { url: 'https://www.goal.com/feeds/en/news', source: 'Goal.com' },
  { url: 'https://www.skysports.com/rss/12040', source: 'Sky Sports' },
];

function isKurdishNewsList(articles: NewsArticle[]): boolean {
  if (articles.length === 0) return false;
  const kurdishCount = articles.filter((a) => /[\u0600-\u06FF]/.test(a.title)).length;
  return kurdishCount >= Math.ceil(articles.length * 0.5);
}

let newsTranslationInFlight = false;
let lastKurdishNewsBundle: { articles: NewsArticle[]; expiresAt: number } | null = null;
let latestNewsSignature = '';
let lastRawNewsList: RawNewsItem[] = [];
const articleKuCache = new Map<string, NewsArticle>();

type RawNewsItem = {
  id: string;
  title: string;
  summary: string;
  source: string;
  link: string;
  image: string;
  publishedLabel: string;
  isoDate: string;
  leagueId: number;
  category: 'breaking' | 'transfers' | 'champions';
};

function parseIsoMs(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function buildOrderedNewsList(rawList: RawNewsItem[]): NewsArticle[] {
  const catMap = {
    breaking: 'هەواڵی گرنگ',
    transfers: 'گواستنەوە',
    champions: 'چامپیۆنزلیگ',
  };
  const selected: RawNewsItem[] = [];
  const usedIds = new Set<string>();
  const pushItem = (item: RawNewsItem) => {
    if (usedIds.has(item.id)) return;
    usedIds.add(item.id);
    selected.push(item);
  };
  for (const priorityLeagueId of [307, 253, 542]) {
    for (const item of rawList.filter((r) => r.leagueId === priorityLeagueId).slice(0, 4)) {
      pushItem(item);
    }
  }
  for (const item of rawList) {
    if (selected.length >= 30) break;
    pushItem(item);
  }
  selected.sort((a, b) => parseIsoMs(b.isoDate) - parseIsoMs(a.isoDate));

  return selected.map((item) => {
    const cachedKu = articleKuCache.get(item.id);
    if (cachedKu) return cachedKu;
    const leagueMeta = LEAGUES.find((l) => l.id === item.leagueId) || LEAGUES[2];
    return {
      id: item.id,
      title: item.title,
      summary: item.summary,
      category: item.category,
      categoryLabel: catMap[item.category] || 'هەواڵی گرنگ',
      leagueId: leagueMeta.id,
      leagueName: leagueMeta.name,
      source: item.source,
      publishedLabel: item.publishedLabel,
      image: item.image || IMG_STADIUM_HERO,
      url: item.link || undefined,
    };
  });
}

const txKuMemoryCache = new Map<string, string>();

async function translateTextToKurdishFree(text: string): Promise<string | null> {
  const clean = text.trim().slice(0, 320);
  if (!clean) return null;
  const cached = txKuMemoryCache.get(clean);
  if (cached) return cached;
  try {
    const resp = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=ckb&dt=t&q=${encodeURIComponent(clean)}`,
      {
        headers: { 'User-Agent': BROWSER_USER_AGENT },
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as unknown[];
    const segments = Array.isArray(data?.[0]) ? (data[0] as unknown[]) : [];
    const out = segments
      .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();
    if (!out || !/[\u0600-\u06FF]/.test(out)) return null;
    if (txKuMemoryCache.size > 1500) {
      const firstKey = txKuMemoryCache.keys().next().value;
      if (firstKey) txKuMemoryCache.delete(firstKey);
    }
    txKuMemoryCache.set(clean, out);
    return out;
  } catch {
    return null;
  }
}

function normalizeKurdishSportsTerms(text: string, leagueId: number): string {
  let out = text;
  if (leagueId === 542) {
    out = out
      .replace(/پۆلیس/g, 'شورتە')
      .replace(/هێزی ئاسمانی/g, 'قووە جەوییە')
      .replace(/قوەی ئاسمانی/g, 'قووە جەوییە');
  }
  return out
    .replace(/مانشستر سيتي|مانشستر سیتی/g, 'مانچستەر سیتی')
    .replace(/مانشستر يونايتد|مانشستر یونایتد/g, 'مانچستەر یونایتد')
    .replace(/نيوكاسل يونايتد|نیوکاسڵ یونایتد/g, 'نیوکاسڵ')
    .replace(/توتنهام هوتسبر|توتنهام هوتسبێر/g, 'تۆتێنهام')
    .replace(/هال سيتي/g, 'هال سیتی')
    .replace(/كوفنتري سيتي/g, 'کۆڤێنتری')
    .replace(/برشلونة/g, 'بەرشەلۆنە')
    .replace(/ريال مدريد/g, 'ڕیاڵ مەدرید')
    .replace(/أتلتيكو مدريد/g, 'ئەتلەتیکۆ مەدرید')
    .replace(/أرسنال/g, 'ئارسناڵ')
    .replace(/تشيلسي/g, 'چێڵسی')
    .replace(/ليفربول/g, 'لیڤەرپوول')
    .replace(/طرابزون سبور/g, 'ترابزۆن سپۆر')
    .replace(/آمد سبور/g, 'ئامەد سپۆر')
    .replace(/جلطة سراي|غلطة سراي/g, 'گالاتاسارای')
    .replace(/فنربخشة|فنربخشه/g, 'فەنەرباخچە')
    .replace(/بشكتاش/g, 'بێشیکتاش')
    .replace(/باشاك شهير/g, 'باشاک شەهیر')
    .replace(/الهلال/g, 'هیلال')
    .replace(/النصر/g, 'نەسر')
    .replace(/الاتحاد/g, 'ئیتیحاد')
    .replace(/الأهلي/g, 'ئەهلی')
    .replace(/الإنتر|إنتر ميلان/g, 'ئینتەر میلان')
    .replace(/يوفنتوس/g, 'یوڤێنتۆس')
    .replace(/باريس سان جيرمان/g, 'پاریس سان جێرمان')
    .replace(/بايرن ميونخ/g, 'بایەرن میونشن');
}

async function translateRawNewsWithFreeFallback(untranslated: RawNewsItem[]): Promise<number> {
  const catMap = {
    breaking: 'هەواڵی گرنگ',
    transfers: 'گواستنەوە',
    champions: 'چامپیۆنزلیگ',
  };
  let translatedCount = 0;

  // Run in parallel (6 at a time) so brand-new articles translate quickly across all leagues
  for (let i = 0; i < untranslated.length; i += 6) {
    const batch = untranslated.slice(i, i + 6);
    await Promise.all(
      batch.map(async (orig) => {
        const [tTitle, tSummary] = await Promise.all([
          translateTextToKurdishFree(orig.title),
          orig.summary && orig.summary !== orig.title ? translateTextToKurdishFree(orig.summary) : Promise.resolve(null),
        ]);
        if (!tTitle) return;
        const leagueMeta = LEAGUES.find((l) => l.id === orig.leagueId) || LEAGUES[2];
        const cleanTitle = normalizeKurdishSportsTerms(tTitle, orig.leagueId);
        const cleanSummary = normalizeKurdishSportsTerms(tSummary || tTitle, orig.leagueId);
        articleKuCache.set(orig.id, {
          id: orig.id,
          title: cleanTitle,
          summary: cleanSummary,
          category: orig.category,
          categoryLabel: catMap[orig.category] || 'هەواڵی گرنگ',
          leagueId: leagueMeta.id,
          leagueName: leagueMeta.name,
          source: orig.source,
          publishedLabel: orig.publishedLabel,
          image: orig.image || IMG_STADIUM_HERO,
          url: orig.link || undefined,
        });
        translatedCount += 1;
      }),
    );
  }

  if (translatedCount > 0) {
    console.log(`[KurdSport] Free Kurdish translation converted ${translatedCount} new articles into Kurdish Sorani.`);
  }
  return translatedCount;
}

async function translateRawNewsToKurdish(untranslated: RawNewsItem[]): Promise<void> {
  if (untranslated.length === 0) return;

  // Run instant zero-quota Kurdish Sorani translation FIRST (~2s, never blocked by Gemini 429 or 30s queue!)
  const toTranslate = untranslated.filter((item) => !articleKuCache.has(item.id)).slice(0, 30);
  if (toTranslate.length > 0) {
    await translateRawNewsWithFreeFallback(toTranslate);
  }
}

function scheduleBackgroundNewsTranslation(uniqueRaw: RawNewsItem[]): void {
  const untranslated = uniqueRaw.slice(0, 30).filter((item) => !articleKuCache.has(item.id));
  if (newsTranslationInFlight || untranslated.length === 0) return;
  newsTranslationInFlight = true;
  translateRawNewsToKurdish(untranslated)
    .then(() => {
      // Keep cache bounded (latest 120 articles)
      if (articleKuCache.size > 120) {
        const overflow = articleKuCache.size - 120;
        let removed = 0;
        for (const k of articleKuCache.keys()) {
          articleKuCache.delete(k);
          removed += 1;
          if (removed >= overflow) break;
        }
      }
      const ordered = buildOrderedNewsList(lastRawNewsList.length > 0 ? lastRawNewsList : uniqueRaw);
      if (ordered.length > 0) {
        lastKurdishNewsBundle = { articles: ordered, expiresAt: Date.now() + TTL_NEWS_MS };
        setCached('rss_news_kurdish', { articles: ordered, source: 'api' as const }, TTL_NEWS_MS);
      }
    })
    .finally(() => {
      newsTranslationInFlight = false;
    });
}

const QUOTE_ACCENT_COLORS = ['#10b981', '#f59e0b', '#0ea5e9', '#ef4444', '#8b5cf6'];

function mergeAllQuotes(): CoachQuote[] {
  const out: CoachQuote[] = [];
  const seen = new Set<string>();
  for (const list of [coachQuotes, groundedQuotes, autoCoachQuotes]) {
    for (const q of list) {
      const key = `${q.coachName}|${q.quote}`.slice(0, 80);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(q);
    }
  }
  return out;
}

async function refreshAutoCoachQuotes(forceRefresh: boolean): Promise<void> {
  if (autoQuotesFetchInFlight) return;
  if (!forceRefresh && autoCoachQuotes.length > 0 && Date.now() - autoQuotesLastFetchedAt < 10 * 60 * 1000) {
    return;
  }
  autoQuotesFetchInFlight = true;
  try {
    const rawQuotes = await fetch365CoachQuotes(getDiscovered365Leagues(LEAGUES));
    if (rawQuotes.length === 0) return;

    const results: CoachQuote[] = [];
    const toTranslate = rawQuotes.slice(0, 8);
    for (let i = 0; i < toTranslate.length; i += 2) {
      const batch = toTranslate.slice(i, i + 2);
      const translatedBatch = await Promise.all(
        batch.map(async (item, bIdx) => {
          const cached = autoQuoteKuCache.get(item.id);
          if (cached) return cached;
          const [tTitle, tExcerpt] = await Promise.all([
            translateTextToKurdishFree(item.title),
            translateTextToKurdishFree(item.excerpt),
          ]);
          const quoteText = normalizeKurdishSportsTerms(tExcerpt || tTitle || item.excerpt, item.leagueId);
          const speakerTitle = normalizeKurdishSportsTerms(tTitle || item.title, item.leagueId);
          const built: CoachQuote = {
            id: item.id,
            coachName: speakerTitle.length > 52 ? `${speakerTitle.slice(0, 52).trim()}…` : speakerTitle,
            clubName: item.leagueName,
            quote: quoteText,
            matchContext: 'لێدوان و کۆنگرەی ڕۆژنامەوانی · 365Scores',
            dateLabel: item.dateLabel,
            accentColor: QUOTE_ACCENT_COLORS[(i + bIdx) % QUOTE_ACCENT_COLORS.length],
            backdropImage: item.backdropImage || IMG_STADIUM_HERO,
          };
          if (tTitle || tExcerpt) {
            autoQuoteKuCache.set(item.id, built);
          }
          return built;
        }),
      );
      results.push(...translatedBatch);
      if (i + 2 < toTranslate.length) {
        await new Promise((r) => setTimeout(r, 180));
      }
    }

    if (results.length > 0) {
      autoCoachQuotes = results;
      autoQuotesLastFetchedAt = Date.now();
    }
    if (autoQuoteKuCache.size > 60) {
      const overflow = autoQuoteKuCache.size - 60;
      let removed = 0;
      for (const k of autoQuoteKuCache.keys()) {
        autoQuoteKuCache.delete(k);
        removed += 1;
        if (removed >= overflow) break;
      }
    }
  } catch (err) {
    console.warn('[KurdSport] Auto coach quotes failed:', err instanceof Error ? err.message : String(err));
  } finally {
    autoQuotesFetchInFlight = false;
  }
}

async function fetchAndTranslateRssNews(forceRefresh = false): Promise<{ articles: NewsArticle[]; source: DataSourceKind }> {
  const cacheKey = 'rss_news_kurdish';
  if (!forceRefresh) {
    const cached = getCached<{ articles: NewsArticle[]; source: DataSourceKind }>(cacheKey);
    if (cached && cached.articles.length > 0) return cached;
  }

  const pending = inFlightRequests.get(cacheKey) as Promise<{ articles: NewsArticle[]; source: DataSourceKind }> | undefined;
  if (pending) return pending;

  const work = (async (): Promise<{ articles: NewsArticle[]; source: DataSourceKind }> => {
    // 1. PRIMARY: Real-time 365Scores Magazine REST API (updates every few minutes across our 7 leagues!)
    // + light ESPN FC supplement (especially helpful for Turkish Süper Lig news coverage)
    const [s365Articles, espnArticles] = await Promise.all([
      fetch365MagazineNews(LEAGUES),
      fetchEspnNews(LEAGUES),
    ]);

    const combinedRaw: RawNewsItem[] = [
      ...s365Articles.map((a) => ({
        id: a.id,
        title: a.title,
        summary: a.summary,
        source: a.source,
        link: a.url || '',
        image: a.image,
        publishedLabel: a.publishedLabel,
        isoDate: a.isoDate,
        leagueId: a.leagueId,
        category: a.category,
      })),
      ...espnArticles.map((a) => ({
        id: a.id,
        title: a.title,
        summary: a.summary,
        source: a.source,
        link: a.url || '',
        image: a.image,
        publishedLabel: a.publishedLabel,
        isoDate: a.isoDate,
        leagueId: a.leagueId,
        category: a.category,
      })),
    ];

    // Only fall back to slower RSS feeds if BOTH 365Scores and ESPN returned zero items
    if (combinedRaw.length === 0) {
      const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });
      for (const feed of ALLOWLISTED_RSS_FEEDS) {
        try {
          const resp = await fetch(feed.url, {
            headers: {
              'User-Agent': BROWSER_USER_AGENT,
              Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
            },
            signal: AbortSignal.timeout(7000),
          });
          if (!resp.ok) continue;
          const xml = await resp.text();
          const parsed = parser.parse(xml) as {
            rss?: { channel?: { item?: Array<{ title?: string | { '#text'?: string }; description?: string | { '#text'?: string }; link?: string; pubDate?: string }> | { title?: string } } };
          };
          const rssRaw = parsed.rss?.channel?.item;
          const rssItems = Array.isArray(rssRaw) ? rssRaw : rssRaw ? [rssRaw] : [];
          for (const item of rssItems.slice(0, 3)) {
            const titleRaw = typeof item.title === 'object' ? item.title?.['#text'] : item.title;
            const descRaw = typeof (item as { description?: unknown }).description === 'object'
              ? ((item as { description?: { '#text'?: string } }).description?.['#text'])
              : (item as { description?: string }).description;
            const linkRaw = (item as { link?: string }).link || '';
            const title = String(titleRaw || '').trim();
            const desc = String(descRaw || '').replace(/<[^>]+>/g, '').trim();
            const link = sanitizeHttpUrl(String(linkRaw)) || '';
            const pubDateRaw = (item as { pubDate?: string }).pubDate;
            const parsedDate = pubDateRaw && !Number.isNaN(Date.parse(pubDateRaw)) ? new Date(pubDateRaw).toISOString() : new Date().toISOString();
            if (title) {
              combinedRaw.push({
                id: `rss-${crypto.createHash('md5').update(`${feed.source}:${title}`).digest('hex').slice(0, 10)}`,
                title,
                summary: desc.slice(0, 240) || title,
                source: feed.source,
                link,
                image: IMG_STADIUM_HERO,
                publishedLabel: 'ئەمڕۆ',
                isoDate: parsedDate,
                leagueId: 39,
                category: 'breaking',
              });
            }
          }
        } catch (err) {
          console.error(`[KurdSport] RSS fallback failed for ${feed.source}:`, err instanceof Error ? err.message : err);
        }
      }
    }

    const seenKeys = new Set<string>();
    const uniqueRaw = combinedRaw
      .filter((item) => {
        const k = item.id || item.title.toLowerCase();
        const tk = item.title.toLowerCase();
        if (seenKeys.has(k) || seenKeys.has(tk)) return false;
        seenKeys.add(k);
        seenKeys.add(tk);
        return true;
      })
      .sort((a, b) => parseIsoMs(b.isoDate) - parseIsoMs(a.isoDate));

    if (uniqueRaw.length > 0) {
      lastRawNewsList = uniqueRaw;
      const topSignature = uniqueRaw.slice(0, 8).map((x) => x.id).join('|');
      const hasUntranslatedTop = uniqueRaw.slice(0, 30).some((x) => !articleKuCache.has(x.id));
      const isNewBatch = topSignature !== latestNewsSignature;
      latestNewsSignature = topSignature;

      // Kick off background Kurdish translation ONLY for brand-new/untranslated article IDs!
      if (isNewBatch || hasUntranslatedTop) {
        scheduleBackgroundNewsTranslation(uniqueRaw);
      }

      const ordered = buildOrderedNewsList(uniqueRaw);
      lastKurdishNewsBundle = { articles: ordered, expiresAt: Date.now() + TTL_NEWS_MS };
      // Short 15s cache while brand-new items are actively translating in background; 5m once ready
      const ttl = hasUntranslatedTop ? 15 * 1000 : TTL_NEWS_MS;
      return setCached(cacheKey, { articles: ordered, source: 'api' as const }, ttl);
    }

    if (lastKurdishNewsBundle && lastKurdishNewsBundle.articles.length > 0) {
      return { articles: lastKurdishNewsBundle.articles, source: 'api' as const };
    }

    return setCached(cacheKey, { articles: [], source: 'api' as const }, 30 * 1000);
  })();

  inFlightRequests.set(cacheKey, work);
  try {
    return await work;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

// -----------------------------
// Express App Setup
// -----------------------------
const app = express();
app.use(express.json({ limit: '256kb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

let cachedYtHighlights: HighlightItem[] = [];
const ytTitleKuCache = new Map<string, string>();
let ytRefreshRunning = false;

function refreshHighlightsInBackground(): void {
  if (ytRefreshRunning) return;
  ytRefreshRunning = true;
  fetchOfficialYouTubeHighlights()
    .then(async (list) => {
      if (list.length === 0) return;
      cachedYtHighlights = list.map((h) => ({
        ...h,
        title: ytTitleKuCache.get(h.id) || h.title,
      }));
      const needTx = list.filter((h) => {
        if (ytTitleKuCache.has(h.id)) return false;
        const latin = (h.title.match(/[a-zA-Z]/g) || []).length;
        const ku = (h.title.match(/[\u0600-\u06FF]/g) || []).length;
        return latin > ku;
      });
      for (let i = 0; i < needTx.length; i += 4) {
        const batch = needTx.slice(i, i + 4);
        await Promise.all(
          batch.map(async (item) => {
            const tx = await translateTextToKurdishFree(item.title);
            if (tx) {
              ytTitleKuCache.set(item.id, normalizeKurdishSportsTerms(tx, item.leagueId));
            }
          }),
        );
      }
      cachedYtHighlights = list.map((h) => ({
        ...h,
        title: ytTitleKuCache.get(h.id) || h.title,
      }));
    })
    .finally(() => {
      ytRefreshRunning = false;
    });
}

// Meta / Leagues / Ticker / Quotes (NON-BLOCKING & INSTANT!)
app.get('/api/bootstrap', async (_req, res) => {
  const todayDate = getBaghdadDateString(0);
  const cachedToday = getCached<{ matches: MatchItem[]; source: DataSourceKind }>(`matches:${todayDate}`);
  const matchData = cachedToday ?? (await getMatchesData(todayDate));

  // Kick off highlights & news refresh in background — NEVER block bootstrap!
  const cachedNews = getCached<{ articles: NewsArticle[]; source: DataSourceKind }>('rss_news_kurdish');
  const activeArticles =
    (cachedNews && isKurdishNewsList(cachedNews.articles) ? cachedNews.articles : null) ||
    lastKurdishNewsBundle?.articles ||
    cachedNews?.articles ||
    [];
  if (!cachedNews) {
    void fetchAndTranslateRssNews(false);
  }
  if (cachedYtHighlights.length === 0) {
    refreshHighlightsInBackground();
  }
  if (autoCoachQuotes.length === 0 || Date.now() - autoQuotesLastFetchedAt > 10 * 60 * 1000) {
    void refreshAutoCoachQuotes(false);
  }

  const liveCount = matchData.matches.filter((m) => m.status === 'live').length;
  const mergedQuotes = mergeAllQuotes();
  const mergedHighlights = [...highlights, ...cachedYtHighlights];
  const kurdishArticlesForTicker = activeArticles.filter((a) => {
    const t = (a.title || '').trim();
    if (!t) return false;
    // Skip untranslated English-only strings in the Kurdish breaking ticker
    const arabicChars = (t.match(/[\u0600-\u06FF]/g) || []).length;
    const latinChars = (t.match(/[a-zA-Z]/g) || []).length;
    return arabicChars >= 6 && arabicChars >= latinChars;
  });

  const dedupeTicker = (items: TickerItem[]): TickerItem[] => {
    const seen = new Set<string>();
    const out: TickerItem[] = [];
    for (const item of items) {
      const norm = item.text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 48);
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      out.push(item);
      if (out.length >= 8) break;
    }
    return out;
  };

  const effectiveTicker: TickerItem[] = dedupeTicker(
    tickerItems.length > 0
      ? tickerItems
      : kurdishArticlesForTicker.length > 0
        ? kurdishArticlesForTicker.slice(0, 12).map((a) => ({
            id: `t-${a.id}`,
            text: a.title,
            createdAt: new Date().toISOString(),
          }))
        : matchData.matches.slice(0, 10).map((m) => ({
            id: `tm-${m.id}`,
            text: `${m.homeTeam.name} × ${m.awayTeam.name} — ${m.status === 'live' ? `${m.homeScore ?? 0}-${m.awayScore ?? 0} (${m.statusLabel})` : m.status === 'finished' ? `${m.homeScore ?? 0}-${m.awayScore ?? 0} (کۆتایی)` : m.baghdadTime}`,
            createdAt: new Date().toISOString(),
          })),
  );

  res.json({
    leagues: getDiscovered365Leagues(LEAGUES),
    ticker: effectiveTicker,
    quotes: mergedQuotes,
    highlights: mergedHighlights,
    liveCount,
    todayDate,
    yesterdayDate: getBaghdadDateString(-1),
    tomorrowDate: getBaghdadDateString(1),
    dataSource: matchData.source,
    analytics: getAnalyticsSnapshot(),
  });
});

// Matches (ALL world leagues & cups from 365Scores with instant SWR caching)
app.get('/api/matches', async (req, res) => {
  const dateParam = typeof req.query.date === 'string' ? req.query.date.trim() : undefined;
  const forceRefresh = req.query.refresh === '1';
  const data = await getMatchesData(dateParam, { forceRefresh });
  res.json({
    matches: data.matches,
    leagues: getDiscovered365Leagues(LEAGUES),
    source: data.source,
    liveCount: data.matches.filter((m) => m.status === 'live').length,
  });
});

const inFlightMatchDetail = new Map<number, Promise<Awaited<ReturnType<typeof fetch365MatchDetail>>>>();

// Live Match Full Detail (events, H2H stats, lineups, venue)
app.get('/api/match/:gameId', async (req, res) => {
  const gameId = Number(req.params.gameId);
  if (!Number.isInteger(gameId) || gameId <= 0) {
    res.status(400).json({ error: 'ناسنامەی یاری نادروستە.' });
    return;
  }
  const cacheKey = `match_detail:${gameId}`;
  const forceRefresh = req.query.refresh === '1';
  if (!forceRefresh) {
    const cached = getCached<Awaited<ReturnType<typeof fetch365MatchDetail>>>(cacheKey);
    if (cached) {
      res.json({ detail: cached });
      return;
    }
  }
  let pending = inFlightMatchDetail.get(gameId);
  if (!pending) {
    pending = fetch365MatchDetail(gameId).finally(() => {
      inFlightMatchDetail.delete(gameId);
    });
    inFlightMatchDetail.set(gameId, pending);
  }
  const detail = await pending;
  if (!detail) {
    const stale = getLastGood<Awaited<ReturnType<typeof fetch365MatchDetail>>>(cacheKey);
    if (stale) {
      res.json({ detail: stale, stale: true });
      return;
    }
    res.status(404).json({ error: 'وردەکاری ئەم یارییە بەردەست نییە.' });
    return;
  }
  setCached(cacheKey, detail, 8 * 1000);
  res.json({ detail });
});

const inFlightH2H = new Map<number, Promise<Awaited<ReturnType<typeof fetch365H2H>>>>();

// Head-to-Head (H2H) history for a match from 365Scores
app.get('/api/match/:gameId/h2h', async (req, res) => {
  const gameId = Number(req.params.gameId);
  if (!Number.isInteger(gameId) || gameId <= 0) {
    res.status(400).json({ error: 'ناسنامەی یاری نادروستە.' });
    return;
  }
  const cacheKey = `match_h2h:${gameId}`;
  const forceRefresh = req.query.refresh === '1';
  if (!forceRefresh) {
    const cached = getCached<Awaited<ReturnType<typeof fetch365H2H>>>(cacheKey);
    if (cached) {
      res.json({ h2h: cached });
      return;
    }
  }
  let pending = inFlightH2H.get(gameId);
  if (!pending) {
    pending = fetch365H2H(gameId).finally(() => {
      inFlightH2H.delete(gameId);
    });
    inFlightH2H.set(gameId, pending);
  }
  const h2h = await pending;
  if (!h2h) {
    const stale = getLastGood<Awaited<ReturnType<typeof fetch365H2H>>>(cacheKey);
    if (stale) {
      res.json({ h2h: stale, stale: true });
      return;
    }
    res.status(404).json({ error: 'مێژووی ڕووبەڕووبوونەوە بەردەست نییە.' });
    return;
  }
  setCached(cacheKey, h2h, 5 * 60 * 1000);
  res.json({ h2h });
});

// Embedded In-App Highlight Video Search for Finished Matches
app.get('/api/match/:gameId/highlight-video', async (req, res) => {
  const gameId = Number(req.params.gameId);
  const home = typeof req.query.home === 'string' ? req.query.home.trim().slice(0, 80) : '';
  const away = typeof req.query.away === 'string' ? req.query.away.trim().slice(0, 80) : '';
  const leagueId = Number(req.query.leagueId) || 0;

  if (!home || !away) {
    res.status(400).json({ error: 'ناوی تیپەکان دیاری نەکراوە.', videos: [] });
    return;
  }

  const cacheKey = `match_hl_video:${gameId}:${home}:${away}`.toLowerCase();
  const forceRefresh = req.query.refresh === '1';
  if (!forceRefresh) {
    const cached = getCached<Awaited<ReturnType<typeof searchMatchHighlightVideos>>>(cacheKey);
    if (cached) {
      res.json({ videos: cached });
      return;
    }
  }

  try {
    const videos = await searchMatchHighlightVideos(home, away, leagueId || undefined);
    setCached(cacheKey, videos, videos.length > 0 ? 6 * 60 * 60 * 1000 : 10 * 60 * 1000);
    res.json({ videos });
  } catch {
    res.json({ videos: [] });
  }
});

// Standings (strictly limited to the 7 allowed leagues)
app.get('/api/standings', async (req, res) => {
  const requestedId = Number(req.query.leagueId) || 542;
  const leagueId = SUPPORTED_LEAGUE_IDS.has(requestedId) ? requestedId : 542;
  const forceRefresh = req.query.refresh === '1';
  if (forceRefresh) {
    cache.delete(`standings:${leagueId}`);
  }
  const { standings, source } = await getStandingsData(leagueId);
  const allLeagues = getDiscovered365Leagues(LEAGUES);
  const league = allLeagues.find((l) => l.id === leagueId) || null;
  res.json({ league, standings, source });
});

const playerKuNameCache = new Map<string, string>();
let playerNameWarmInFlight = false;

function transliterateArabicNameToKurdish(raw: string): string {
  const clean = raw.trim();
  if (!clean) return clean;
  const cached = playerKuNameCache.get(clean);
  if (cached) return cached;
  return clean
    .replace(/محمد صلاح/g, 'محەمەد سەڵاح')
    .replace(/كيليان مبابي/g, 'کیلیان مباپێ')
    .replace(/إيرلينج هالاند|إيرلينغ هالاند/g, 'ئێرلینگ هالاند')
    .replace(/فينيسيوس جونيور/g, 'ڤینیسیۆس جونیۆر')
    .replace(/جود بيلينجهام|جود بيلينغهام/g, 'جود بێلینگهام')
    .replace(/لامين يامال/g, 'لامین یامال')
    .replace(/روبرت ليفاندوفسكي/g, 'ڕۆبەرت لیڤاندۆڤسکی')
    .replace(/هاري كين/g, 'هاری کەین')
    .replace(/كريستيانو رونالدو/g, 'کریستیانۆ ڕۆناڵدۆ')
    .replace(/ليونيل ميسي/g, 'لیۆنێل مێسی')
    .replace(/فيكتور أوسيمين/g, 'ڤیکتۆر ئۆسیمین')
    .replace(/دوشان فلاهوفيتش/g, 'دوشان ڤلاهۆڤیچ')
    .replace(/ماسون جرينوود/g, 'ماسۆن گرینوود')
    .replace(/كول بالمر/g, 'کۆڵ پاڵمەر')
    .replace(/بوكايو ساكا/g, 'بوکایۆ ساکا')
    .replace(/برونو فيرنانديز|برونو فرنانديز/g, 'برونۆ فێرناندێز')
    .replace(/رافينيا/g, 'ڕافینیا')
    .replace(/لاوتارو مارتينيز/g, 'لاوتارۆ مارتینێز')
    .replace(/كريم بنزيما/g, 'کەریم بێنزێما')
    .replace(/جيفت أوربان/g, 'گیفت ئۆربان')
    .replace(/ي/g, 'ی')
    .replace(/ى/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة\b/g, 'ە')
    .replace(/أ|إ|آ/g, 'ئ');
}

function warmPlayerNamesKurdish(players: Array<{ name: string }>): void {
  if (playerNameWarmInFlight) return;
  const todo = Array.from(
    new Set(
      players
        .slice(0, 45)
        .map((p) => p.name.trim())
        .filter((n) => n && !playerKuNameCache.has(n) && /[\u0600-\u06FF]/.test(n)),
    ),
  );
  if (!todo.length) return;
  playerNameWarmInFlight = true;
  void (async () => {
    try {
      for (const name of todo.slice(0, 30)) {
        const tx = await translateTextToKurdishFree(name);
        if (tx && /[\u0600-\u06FF]/.test(tx)) {
          playerKuNameCache.set(name, tx);
        }
      }
    } finally {
      playerNameWarmInFlight = false;
    }
  })();
}

// Players leaderboard (all 9 curated leagues or single league)
app.get('/api/players', async (req, res) => {
  const rawId = req.query.leagueId !== undefined ? Number(req.query.leagueId) : 0;
  const leagueId = rawId === 0 || SUPPORTED_LEAGUE_IDS.has(rawId) ? rawId : 0;
  const players = await getPlayersData(leagueId);
  const localized = players.map((p) => ({
    ...p,
    name: transliterateArabicNameToKurdish(p.name),
  }));
  warmPlayerNamesKurdish(players);
  res.json({ players: localized });
});

// Player Search (365Scores real-time, Kurdish / Arabic / English)
app.get('/api/players/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2) {
    res.json({ players: [] });
    return;
  }
  const cacheKey = `player_search:${q.toLowerCase()}`;
  const cached = getCached<Awaited<ReturnType<typeof search365Players>>>(cacheKey);
  if (cached) {
    res.json({ players: cached });
    return;
  }
  const players = await search365Players(q);
  setCached(cacheKey, players, 5 * 60 * 1000);
  res.json({ players });
});

// Full Player Profile (365Scores real bio, stats, trophies, recent matches)
app.get('/api/players/:id', async (req, res) => {
  const playerId = Number(req.params.id);
  if (!Number.isInteger(playerId) || playerId <= 0) {
    res.status(400).json({ error: 'ناسنامەی یاریزان نادروستە.' });
    return;
  }
  const cacheKey = `player_profile:${playerId}`;
  const cached = getCached<Awaited<ReturnType<typeof fetch365PlayerProfile>>>(cacheKey);
  if (cached) {
    res.json({ profile: cached });
    return;
  }
  const profile = await fetch365PlayerProfile(playerId);
  if (!profile) {
    const stale = getLastGood<Awaited<ReturnType<typeof fetch365PlayerProfile>>>(cacheKey);
    if (stale) {
      res.json({ profile: stale, stale: true });
      return;
    }
    res.status(404).json({ error: 'زانیاری ئەم یاریزانە نەدۆزرایەوە.' });
    return;
  }
  setCached(cacheKey, profile, 3 * 60 * 1000);
  res.json({ profile });
});

// News (non-blocking & instant!)
app.get('/api/news', async (req, res) => {
  const forceRefresh = req.query.refresh === '1';
  if (forceRefresh) {
    cache.delete('rss_news_kurdish');
  }
  const { articles, source } = await fetchAndTranslateRssNews(forceRefresh);
  if (cachedYtHighlights.length === 0 || forceRefresh) {
    refreshHighlightsInBackground();
  }
  if (forceRefresh || autoCoachQuotes.length === 0 || Date.now() - autoQuotesLastFetchedAt > 10 * 60 * 1000) {
    // Non-blocking so /api/news returns immediately without waiting for WP/translation
    void refreshAutoCoachQuotes(forceRefresh);
  }
  const mergedQuotes = mergeAllQuotes();
  res.json({ articles, source, quotes: mergedQuotes, highlights: [...highlights, ...cachedYtHighlights] });
});

// In-app full article reader (fetches full 365Scores article text & translates to Kurdish Sorani with caching)
app.get('/api/news/article/:id', async (req, res) => {
  const rawId = String(req.params.id || '').trim();
  const cacheKey = `article_detail:${rawId}`;
  const cached = getCached<{
    id: string;
    title: string;
    paragraphs: string[];
    image: string;
    dateLabel: string;
    source: string;
  }>(cacheKey);
  if (cached) {
    res.json({ article: cached });
    return;
  }

  const wpMatch = rawId.match(/^s365-(\d+)$/);
  if (!wpMatch) {
    res.status(404).json({ error: 'ئەم بابەتە تەنها کورتەکەی بەردەستە.' });
    return;
  }
  const wpId = Number(wpMatch[1]);
  const detail = await fetch365ArticleDetail(wpId);
  if (!detail) {
    res.status(404).json({ error: 'دەقی تەواوی هەواڵەکە نەدۆزرایەوە.' });
    return;
  }

  const translatedTitle = (await translateTextToKurdishFree(detail.title)) || detail.title;
  const rawParagraphs = detail.paragraphs.slice(0, 10);
  const translatedParagraphs: string[] = [];
  for (let i = 0; i < rawParagraphs.length; i += 2) {
    const batch = rawParagraphs.slice(i, i + 2);
    const out = await Promise.all(
      batch.map(async (p) => {
        const t = await translateTextToKurdishFree(p);
        return normalizeKurdishSportsTerms(t || p, 0);
      }),
    );
    translatedParagraphs.push(...out);
  }

  const payload = {
    id: rawId,
    title: normalizeKurdishSportsTerms(translatedTitle, 0),
    paragraphs: translatedParagraphs,
    image: detail.image || IMG_STADIUM_HERO,
    dateLabel: detail.dateLabel,
    source: '365Scores',
  };
  setCached(cacheKey, payload, 60 * 60 * 1000);
  res.json({ article: payload });
});

// Club Search (Kurdish, Arabic, or English)
app.get('/api/clubs/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2) {
    res.json({ clubs: [] });
    return;
  }
  const cacheKey = `club_search:${q.toLowerCase()}`;
  const cached = getCached<Awaited<ReturnType<typeof search365Clubs>>>(cacheKey);
  if (cached) {
    res.json({ clubs: cached });
    return;
  }
  const clubs = await search365Clubs(q, LEAGUES);
  setCached(cacheKey, clubs, 5 * 60 * 1000);
  res.json({ clubs });
});

// Full Club Profile (info, standing, recent results, upcoming fixtures, squad)
app.get('/api/clubs/:id', async (req, res) => {
  const clubId = Number(req.params.id);
  if (!Number.isInteger(clubId) || clubId <= 0) {
    res.status(400).json({ error: 'ناسنامەی یانە نادروستە.' });
    return;
  }
  const cacheKey = `club_profile:${clubId}`;
  const cached = getCached<Awaited<ReturnType<typeof fetch365TeamProfile>>>(cacheKey);
  if (cached) {
    res.json({ profile: cached });
    return;
  }
  const profile = await fetch365TeamProfile(clubId, LEAGUES);
  if (!profile) {
    res.status(404).json({ error: 'زانیاری ئەم یانەیە نەدۆزرایەوە.' });
    return;
  }
  setCached(cacheKey, profile, 60 * 1000);
  res.json({ profile });
});

// Highlights
app.get('/api/highlights', async (_req, res) => {
  const ytHighlights = await fetchOfficialYouTubeHighlights();
  res.json({ highlights: [...highlights, ...ytHighlights] });
});

// AI Match Predictor (grounded in real standings & top league players)
const TTL_PREDICT_MS = 20 * 60 * 1000;
const predictSchema = z.object({
  matchId: z.number().int().positive(),
  leagueId: z.number().int().positive(),
  leagueName: z.string().min(1).max(120).optional(),
  homeTeamName: z.string().min(1).max(120),
  awayTeamName: z.string().min(1).max(120),
  homeScore: z.number().int().min(0).max(30).nullable().optional(),
  awayScore: z.number().int().min(0).max(30).nullable().optional(),
  status: z.enum(['live', 'upcoming', 'finished']),
  statusLabel: z.string().max(60).optional(),
  stadium: z.string().max(160).optional(),
  round: z.string().max(120).optional(),
});

function toStandingSummary(row: StandingRow): TeamStandingSummary {
  return {
    rank: row.rank,
    name: row.team.name,
    played: row.played,
    win: row.win,
    draw: row.draw,
    loss: row.loss,
    goalsFor: row.goalsFor,
    goalsAgainst: row.goalsAgainst,
    goalsDiff: row.goalsDiff,
    points: row.points,
    form: row.form,
  };
}

function findTeamStanding(rows: StandingRow[], teamName: string): TeamStandingSummary | null {
  const target = teamName.trim().toLowerCase();
  if (!target || rows.length === 0) return null;
  const exact = rows.find((r) => r.team.name.trim().toLowerCase() === target);
  if (exact) return toStandingSummary(exact);
  const partial = rows.find(
    (r) =>
      r.team.name.toLowerCase().includes(target) ||
      target.includes(r.team.name.toLowerCase()),
  );
  return partial ? toStandingSummary(partial) : null;
}

function normalizeProbabilities(h: number, d: number, a: number): [number, number, number] {
  const safeH = Math.max(0, Number.isFinite(h) ? h : 33);
  const safeD = Math.max(0, Number.isFinite(d) ? d : 34);
  const safeA = Math.max(0, Number.isFinite(a) ? a : 33);
  const total = safeH + safeD + safeA;
  if (total <= 0) return [34, 32, 34];
  const ph = Math.round((safeH / total) * 100);
  const pd = Math.round((safeD / total) * 100);
  const pa = Math.max(0, 100 - ph - pd);
  return [ph, pd, pa];
}

const inFlightPredictions = new Map<string, Promise<MatchPrediction | null>>();

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

app.post('/api/predict', async (req, res) => {
  const parsed = predictSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'زانیاری یارییەکە نەگونجاوە.' });
    return;
  }

  const input = parsed.data;
  const cacheKey = `predict:${input.matchId}:${input.status}:${input.homeScore ?? 'x'}:${input.awayScore ?? 'x'}`;
  const cached = getCached<MatchPrediction>(cacheKey);
  if (cached) {
    res.json({ prediction: cached, cached: true });
    return;
  }

  // Pull REAL standings & league leaders with a fast 2s cap so slow feeds never stall AI predictions
  const [standingsRes, players] = await Promise.all([
    withTimeout(
      getStandingsData(input.leagueId),
      2000,
      { standings: [] as StandingRow[], source: 'api' as const },
    ),
    withTimeout(getPlayersData(input.leagueId), 2000, [] as PlayerStat[]),
  ]);
  const { standings } = standingsRes;

  const homeStats = findTeamStanding(standings, input.homeTeamName);
  const awayStats = findTeamStanding(standings, input.awayTeamName);
  const homePlayers = players
    .filter((p) => p.teamName.toLowerCase().includes(input.homeTeamName.toLowerCase()) || input.homeTeamName.toLowerCase().includes(p.teamName.toLowerCase()))
    .slice(0, 3)
    .map((p) => ({ name: p.name, goals: p.goals, assists: p.assists, appearances: p.appearances }));
  const awayPlayers = players
    .filter((p) => p.teamName.toLowerCase().includes(input.awayTeamName.toLowerCase()) || input.awayTeamName.toLowerCase().includes(p.teamName.toLowerCase()))
    .slice(0, 3)
    .map((p) => ({ name: p.name, goals: p.goals, assists: p.assists, appearances: p.appearances }));

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'خزمەتگوزاری پێشبینی زیرەکی دەستکرد لە ئێستادا بەردەست نییە.',
      homeStats,
      awayStats,
    });
    return;
  }

  if (isGeminiRateLimited()) {
    res.status(429).json({
      error: 'سیستەمی زیرەکی دەستکرد لە چاوەڕوانی سنووری داواکارییەکاندایە. تکایە خولەکێک چاوەڕوان بە و دووبارە هەوڵ بدەرەوە.',
      homeStats,
      awayStats,
    });
    return;
  }

  const contextPayload = {
    league: input.leagueName || LEAGUES.find((l) => l.id === input.leagueId)?.name || 'تۆپی پێ',
    round: input.round || '',
    stadium: input.stadium || '',
    status: input.status,
    statusLabel: input.statusLabel || '',
    currentScore:
      input.homeScore !== null && input.homeScore !== undefined && input.awayScore !== null && input.awayScore !== undefined
        ? `${input.homeScore}-${input.awayScore}`
        : null,
    homeTeam: {
      name: input.homeTeamName,
      standing: homeStats,
      keyPlayers: homePlayers,
    },
    awayTeam: {
      name: input.awayTeamName,
      standing: awayStats,
      keyPlayers: awayPlayers,
    },
  };

  let pending = inFlightPredictions.get(cacheKey);
  if (!pending) {
    pending = (async (): Promise<MatchPrediction | null> => {
      try {
        // Direct fast call using gemini-3.5-flash-lite (skips the 30s background grounding queue!)
        const interaction = await withTimeout(
          ai.interactions.create({
            model: 'gemini-3.5-flash-lite',
            system_instruction:
              'You are an expert Kurdish Sorani (کوردیی ناوەندی, Arabic script) football tactical analyst. Analyze the provided REAL match context, league standings, goal stats, and key players to predict the match outcome. If the match is already live, incorporate the current score and remaining time context. If the match is finished, give a concise tactical recap and probability assessment of the result/replay outlook. All text fields (verdict, analysis, keyFactors) MUST be written in natural, fluent Kurdish Sorani ONLY. Probabilities must sum to 100. Keep analysis concise (2-3 crisp sentences) and provide exactly 3 short key factors.',
            input: JSON.stringify(contextPayload),
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  homeWinProb: { type: 'integer' },
                  drawProb: { type: 'integer' },
                  awayWinProb: { type: 'integer' },
                  predictedHomeScore: { type: 'integer' },
                  predictedAwayScore: { type: 'integer' },
                  confidence: { type: 'string', enum: ['بەرز', 'مامناوەند', 'کەم'] },
                  verdict: { type: 'string' },
                  analysis: { type: 'string' },
                  keyFactors: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
                required: [
                  'homeWinProb',
                  'drawProb',
                  'awayWinProb',
                  'predictedHomeScore',
                  'predictedAwayScore',
                  'confidence',
                  'verdict',
                  'analysis',
                  'keyFactors',
                ],
              },
            },
          }),
          15000,
          null,
        );

        if (!interaction) return null;

        const raw = parseJsonFromText<{
          homeWinProb: number;
          drawProb: number;
          awayWinProb: number;
          predictedHomeScore: number;
          predictedAwayScore: number;
          confidence: 'بەرز' | 'مامناوەند' | 'کەم';
          verdict: string;
          analysis: string;
          keyFactors: string[];
        }>(interaction.output_text);

        if (!raw || !raw.analysis) return null;

        const [homeWinProb, drawProb, awayWinProb] = normalizeProbabilities(
          raw.homeWinProb,
          raw.drawProb,
          raw.awayWinProb,
        );
        const built: MatchPrediction = {
          matchId: input.matchId,
          homeWinProb,
          drawProb,
          awayWinProb,
          predictedHomeScore: Math.max(0, Math.min(9, Math.round(raw.predictedHomeScore || 0))),
          predictedAwayScore: Math.max(0, Math.min(9, Math.round(raw.predictedAwayScore || 0))),
          confidence: ['بەرز', 'مامناوەند', 'کەم'].includes(raw.confidence) ? raw.confidence : 'مامناوەند',
          verdict: String(raw.verdict || '').trim(),
          analysis: String(raw.analysis || '').trim(),
          keyFactors: Array.isArray(raw.keyFactors) ? raw.keyFactors.slice(0, 3).map((s) => String(s).trim()).filter(Boolean) : [],
          homeStats,
          awayStats,
          generatedAt: new Date().toISOString(),
        };
        setCached(cacheKey, built, 45 * 60 * 1000);
        return built;
      } catch (err) {
        handleGeminiError(`Match prediction (${input.homeTeamName} vs ${input.awayTeamName})`, err);
        return null;
      } finally {
        inFlightPredictions.delete(cacheKey);
      }
    })();
    inFlightPredictions.set(cacheKey, pending);
  }

  const prediction = await pending;
  if (!prediction) {
    res.status(isGeminiRateLimited() ? 429 : 502).json({
      error: isGeminiRateLimited()
        ? 'سنووری کاتی داواکارییەکانی AI پڕ بووە. تکایە خولەکێکی تر دووبارە هەوڵ بدەرەوە.'
        : 'نەتوانرا شیکاری AI ئامادە بکرێت. تکایە دووبارە هەوڵ بدەرەوە.',
      homeStats,
      awayStats,
    });
    return;
  }

  res.json({ prediction, cached: false });
});

// Analytics tracking
const visitSchema = z.object({
  sessionId: z.string().min(4).max(128),
  isMobile: z.boolean().optional(),
});

app.post('/api/analytics/visit', (req, res) => {
  const parsed = visitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'زانیاری نەگونجاو' });
    return;
  }
  const { sessionId, isMobile } = parsed.data;
  const isReturning = uniqueSessions.has(sessionId);
  uniqueSessions.add(sessionId);
  onlineSessions.set(sessionId, Date.now());
  totalVisitsCount += 1;

  const todayKey = getBaghdadDateString(0);
  if (!dailyVisitorSets.has(todayKey)) {
    dailyVisitorSets.set(todayKey, new Set());
  }
  dailyVisitorSets.get(todayKey)!.add(sessionId);

  const timeLabel = new Intl.DateTimeFormat('ckb-IQ', {
    timeZone: 'Asia/Baghdad',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  recentVisits.unshift({
    id: crypto.randomUUID(),
    sessionId,
    timestamp: Date.now(),
    dateBaghdad: todayKey,
    timeLabel,
    visitType: isReturning ? 'گەڕانەوە' : 'سەردانیکەری نوێ',
    deviceType: isMobile ? 'مۆبایل' : 'کۆمپیوتەر',
  });
  if (recentVisits.length > 50) recentVisits.length = 50;
  saveRealAnalytics();

  res.json({ analytics: getAnalyticsSnapshot() });
});

app.get('/api/analytics', (_req, res) => {
  res.json({ analytics: getAnalyticsSnapshot() });
});

// -----------------------------
// Admin Authentication & CRUD Endpoints
// -----------------------------
app.get('/api/admin/status', (req, res) => {
  const hasEnv = getEnvAdminPassword().length > 0;
  const needsSetup = !hasEnv && claimedAdminHash === null;
  res.json({
    needsSetup,
    authenticated: isValidAdminToken(req),
  });
});

const passwordSchema = z.object({
  password: z.string().min(4).max(128),
});

app.post('/api/admin/setup', (req, res) => {
  if (getEnvAdminPassword().length > 0 || claimedAdminHash !== null) {
    res.status(409).json({ error: 'وشەی نهێنی پێشتر دانراوە' });
    return;
  }
  const parsed = passwordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'وشەی نهێنی دەبێت لانیکەم ٤ پیت بێت' });
    return;
  }
  claimedAdminHash = hashPassword(parsed.data.password);
  const token = crypto.randomBytes(32).toString('hex');
  activeAdminSessions.set(token, Date.now() + SESSION_TTL_MS);
  res.json({ token });
});

app.post('/api/admin/login', (req, res) => {
  const parsed = passwordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'تکایە وشەی نهێنی بنووسە' });
    return;
  }
  const envPw = getEnvAdminPassword();
  let ok = false;
  if (envPw.length > 0) {
    ok = timingSafeMatchString(parsed.data.password, envPw);
  } else if (claimedAdminHash !== null) {
    ok = verifyPasswordHash(parsed.data.password, claimedAdminHash);
  }
  if (!ok) {
    res.status(401).json({ error: 'وشەی نهێنی هەڵەیە' });
    return;
  }
  const token = crypto.randomBytes(32).toString('hex');
  activeAdminSessions.set(token, Date.now() + SESSION_TTL_MS);
  res.json({ token });
});

app.post('/api/admin/logout', (req, res) => {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    activeAdminSessions.delete(authHeader.slice(7).trim());
  }
  res.json({ ok: true });
});

// Ticker CRUD
const tickerBodySchema = z.object({ text: z.string().min(4).max(300) });
app.post('/api/admin/ticker', requireAdmin, (req, res) => {
  const parsed = tickerBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'دەقی هەواڵ دروست نییە' });
    return;
  }
  const item: TickerItem = {
    id: `t-${Date.now()}`,
    text: parsed.data.text.trim(),
    createdAt: new Date().toISOString(),
  };
  tickerItems = [item, ...tickerItems];
  res.json({ ticker: tickerItems });
});

app.delete('/api/admin/ticker/:id', requireAdmin, (req, res) => {
  tickerItems = tickerItems.filter((t) => t.id !== req.params.id);
  res.json({ ticker: tickerItems });
});

// Coach Quote CRUD
const quoteBodySchema = z.object({
  coachName: z.string().min(2).max(80),
  clubName: z.string().min(2).max(80),
  quote: z.string().min(8).max(400),
  matchContext: z.string().max(120).optional(),
});
app.post('/api/admin/quotes', requireAdmin, (req, res) => {
  const parsed = quoteBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'زانیاری لێدوان ناتەواوە' });
    return;
  }
  const item: CoachQuote = {
    id: `q-${Date.now()}`,
    coachName: parsed.data.coachName.trim(),
    clubName: parsed.data.clubName.trim(),
    quote: parsed.data.quote.trim(),
    matchContext: parsed.data.matchContext?.trim() || 'لێدوانی فەرمی',
    dateLabel: 'ئەمڕۆ',
    accentColor: '#0ea5e9',
    backdropImage: '/src/assets/images/coach_press_conference_1798124227660.jpg',
  };
  coachQuotes = [item, ...coachQuotes];
  res.json({ quotes: coachQuotes });
});

app.delete('/api/admin/quotes/:id', requireAdmin, (req, res) => {
  coachQuotes = coachQuotes.filter((q) => q.id !== req.params.id);
  res.json({ quotes: coachQuotes });
});

// Channel, live stream & external link overrides
app.get('/api/admin/channels', requireAdmin, (_req, res) => {
  res.json({ channels: Array.from(channelOverrides.values()) });
});

const channelBodySchema = z.object({
  matchId: z.number().int().positive(),
  tvChannel: z.string().min(1).max(80),
  streamUrl: z.string().max(600).optional().default(''),
  externalUrl: z.string().max(600).optional().default(''),
  matchLabel: z.string().max(160).optional().default(''),
});

app.post('/api/admin/channels', requireAdmin, (req, res) => {
  const parsed = channelBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'زانیاری کەناڵ و لینک نەگونجاوە' });
    return;
  }
  const cleanStream = parsed.data.streamUrl ? sanitizeHttpUrl(parsed.data.streamUrl) : '';
  if (parsed.data.streamUrl && !cleanStream) {
    res.status(400).json({ error: 'لینکی پەخشی ڕاستەوخۆ دەبێت https یان http بێت' });
    return;
  }
  const cleanExternal = parsed.data.externalUrl ? sanitizeHttpUrl(parsed.data.externalUrl) : '';
  if (parsed.data.externalUrl && !cleanExternal) {
    res.status(400).json({ error: 'لینکی دەرەکی دەبێت https یان http بێت' });
    return;
  }
  channelOverrides.set(parsed.data.matchId, {
    matchId: parsed.data.matchId,
    tvChannel: parsed.data.tvChannel.trim(),
    streamUrl: cleanStream || '',
    externalUrl: cleanExternal || cleanStream || '',
    matchLabel: parsed.data.matchLabel.trim(),
  });
  saveChannelOverrides();
  res.json({ ok: true, channels: Array.from(channelOverrides.values()) });
});

app.delete('/api/admin/channels/:matchId', requireAdmin, (req, res) => {
  const matchId = Number(req.params.matchId);
  if (Number.isInteger(matchId) && matchId > 0) {
    channelOverrides.delete(matchId);
    saveChannelOverrides();
  }
  res.json({ ok: true, channels: Array.from(channelOverrides.values()) });
});

// Highlight YouTube URL update
const highlightBodySchema = z.object({
  id: z.string().min(1).max(60),
  youtubeUrl: z.string().min(8).max(400),
  title: z.string().min(3).max(160).optional(),
});
app.post('/api/admin/highlights', requireAdmin, (req, res) => {
  const parsed = highlightBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'زانیاری کورتکراوە هەڵەیە' });
    return;
  }
  const cleanUrl = sanitizeHttpUrl(parsed.data.youtubeUrl);
  if (!cleanUrl) {
    res.status(400).json({ error: 'لینکی یوتیوب دروست نییە' });
    return;
  }
  let hostname = '';
  try {
    hostname = new URL(cleanUrl).hostname.toLowerCase();
  } catch {
    res.status(400).json({ error: 'لینک دروست نییە' });
    return;
  }
  if (!['www.youtube.com', 'youtube.com', 'youtu.be', 'm.youtube.com'].includes(hostname)) {
    res.status(400).json({ error: 'تەنها لینکی فەرمی یوتیوب ڕێگەپێدراوە' });
    return;
  }
  highlights = highlights.map((h) =>
    h.id === parsed.data.id
      ? { ...h, youtubeUrl: cleanUrl, title: parsed.data.title?.trim() || h.title }
      : h,
  );
  res.json({ highlights });
});

// -----------------------------
// Vite Dev Middleware or Static Production Build
// -----------------------------
async function start() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

function warmUpServerCaches(): void {
  const today = getBaghdadDateString(0);
  const yesterday = getBaghdadDateString(-1);
  const tomorrow = getBaghdadDateString(1);
  // Warm up fast 365Scores feeds in parallel right after boot
  void Promise.allSettled([
    getMatchesData(today),
    getMatchesData(yesterday),
    getMatchesData(tomorrow),
    getMatchesData('all'),
    getPlayersData(0),
    ...LEAGUES.map((l) => getStandingsData(l.id)),
  ]);
  refreshHighlightsInBackground();
  void fetchAndTranslateRssNews(true);
  void refreshAutoCoachQuotes(true);
  // Keep yesterday, today, tomorrow & week slate warm so users always get instant <15ms responses
  setInterval(() => {
    const curToday = getBaghdadDateString(0);
    const curYesterday = getBaghdadDateString(-1);
    const curTomorrow = getBaghdadDateString(1);
    void Promise.allSettled([
      getMatchesData(curToday),
      getMatchesData(curYesterday),
      getMatchesData(curTomorrow),
      getMatchesData('all'),
    ]);
  }, 40 * 1000);
  // Auto-poll 365Scores news & coach quotes every 5 minutes 24/7 so brand-new items appear automatically in Kurdish!
  setInterval(() => {
    void fetchAndTranslateRssNews(true);
    void refreshAutoCoachQuotes(true);
  }, TTL_NEWS_MS);
}

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KurdSport server running on http://0.0.0.0:${PORT}`);
    setTimeout(warmUpServerCaches, 300);
  });
}

start().catch((err) => {
  console.error('Failed to start KurdSport server:', err);
  process.exit(1);
});
