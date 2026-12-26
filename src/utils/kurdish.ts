import type { KurdishDialect } from '../contexts/LocaleContext';

export function safeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0];
    } else if (['www.youtube.com', 'youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com', 'youtube-nocookie.com'].includes(host)) {
      const pathMatch = parsed.pathname.match(/^\/(embed|live|shorts)\/([a-zA-Z0-9_-]{6,20})/);
      if (pathMatch) {
        videoId = pathMatch[2];
      } else {
        videoId = parsed.searchParams.get('v') || '';
      }
    }
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return null;
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1&modestbranding=1`;
  } catch {
    return null;
  }
}

export function getOrCreateVisitorSessionId(): string {
  const key = 'kurdsport_visitor_sid';
  try {
    let existing = window.localStorage.getItem(key);
    if (!existing || existing.length < 8) {
      existing = `ks-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return `ks-mem-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function loadFavorites(): number[] {
  try {
    const raw = window.localStorage.getItem('kurdsport_favorites');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: number[]): void {
  try {
    window.localStorage.setItem('kurdsport_favorites', JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

export function loadFavoriteClubs(): number[] {
  try {
    const raw = window.localStorage.getItem('kurdsport_favorite_clubs');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

export function saveFavoriteClubs(ids: number[]): void {
  try {
    window.localStorage.setItem('kurdsport_favorite_clubs', JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

export type AlertMode = 'favorites' | 'off';

export function loadAlertMode(): AlertMode {
  try {
    const raw = window.localStorage.getItem('kurdsport_alert_mode');
    if (raw === 'off') return 'off';
    return 'favorites';
  } catch {
    return 'favorites';
  }
}

export function saveAlertMode(mode: AlertMode): void {
  try {
    window.localStorage.setItem('kurdsport_alert_mode', mode);
  } catch {
    // ignore storage errors
  }
}

export function isMobileViewport(): boolean {
  return window.innerWidth < 768 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
}

const WEEKDAYS_SORANI: Record<string, string> = {
  Sun: 'یەکشەممە',
  Mon: 'دووشەممە',
  Tue: 'سێشەممە',
  Wed: 'چوارشەممە',
  Thu: 'پێنجشەممە',
  Fri: 'هەینی',
  Sat: 'شەممە',
};

const WEEKDAYS_BADINI: Record<string, string> = {
  Sun: 'ئێکشەمبی',
  Mon: 'دوشەمبی',
  Tue: 'سێشەمبی',
  Wed: 'چارشەمبی',
  Thu: 'پێنجشەمبی',
  Fri: 'ئەینی',
  Sat: 'شەمبی',
};

const MONTHS_SORANI: Record<number, string> = {
  1: 'کانوونی دووەم',
  2: 'شوبات',
  3: 'ئازار',
  4: 'نیسان',
  5: 'ئایار',
  6: 'حوزەیران',
  7: 'تەمووز',
  8: 'ئاب',
  9: 'ئەیلوول',
  10: 'تشرینی یەکەم',
  11: 'تشرینی دووەم',
  12: 'کانوونی یەکەم',
};

const MONTHS_BADINI: Record<number, string> = {
  1: 'کانوونا دووێ',
  2: 'شوبات',
  3: 'ئادار',
  4: 'نیسان',
  5: 'گولان',
  6: 'حوزەیران',
  7: 'تیرمەه',
  8: 'تەباخ',
  9: 'ئیلۆن',
  10: 'چریا ئێکێ',
  11: 'چریا دووێ',
  12: 'کانوونا ئێکێ',
};

export function formatBaghdadTodayLabel(locale: KurdishDialect = 'sorani'): string {
  const now = new Date();
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Baghdad',
      weekday: 'short',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(now);
    const weekdayEn = parts.find((p) => p.type === 'weekday')?.value || '';
    const year = parts.find((p) => p.type === 'year')?.value || String(now.getFullYear());
    const monthNum = Number(parts.find((p) => p.type === 'month')?.value || now.getMonth() + 1);
    const day = parts.find((p) => p.type === 'day')?.value || String(now.getDate());
    const weekdays = locale === 'badini' ? WEEKDAYS_BADINI : WEEKDAYS_SORANI;
    const months = locale === 'badini' ? MONTHS_BADINI : MONTHS_SORANI;
    const wd = weekdays[weekdayEn] || '';
    const mo = months[monthNum] || '';
    return `${wd}، ${day}ی ${mo} ${year}`.trim();
  } catch {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
}

const POSITION_MAP: Array<[RegExp, string, string]> = [
  [/حارس\s*مرمى|goalkeeper|^gk$/i, 'گۆڵپارێز', 'گۆڵپارێز'],
  [/المهاجم\s*الصريح|رأس\s*حربة|center\s*forward|centre\s*forward|striker|^st$|^cf$/i, 'هێرشبەری ناوەند', 'هێرشبەرێ ناڤێندێ'],
  [/مهاجم\s*أيمن|جناح\s*أيمن|right\s*wing|right\s*forward|^rw$/i, 'باڵی ڕاست', 'چەپەرێ ڕاستێ'],
  [/مهاجم\s*أيسر|جناح\s*أيسر|left\s*wing|left\s*forward|^lw$/i, 'باڵی چەپ', 'چەپەرێ چەپێ'],
  [/مهاجم|forward|attacker|^fw$/i, 'هێرشبەر', 'هێرشبەر'],
  [/لاعب\s*وسط\s*مهاجم|وسط\s*هجومي|attacking\s*mid|^cam$|^am$/i, 'ناوەڕاستی هێرشبەری', 'ناڤێندا هێرشبەری'],
  [/لاعب\s*وسط\s*دفاعي|وسط\s*دفاعي|محور|defensive\s*mid|^cdm$|^dm$/i, 'ناوەڕاستی بەرگری', 'ناڤێندا بەرگریێ'],
  [/وسط\s*أيمن|جناح\s*وسط\s*أيمن|right\s*mid|^rm$/i, 'ناوەڕاستی ڕاست', 'ناڤێندا ڕاستێ'],
  [/وسط\s*أيسر|left\s*mid|^lm$/i, 'ناوەڕاستی چەپ', 'ناڤێندا چەپێ'],
  [/وسط|لاعب\s*وسط|midfield|^cm$|^mf$/i, 'ناوەڕاست', 'ناڤێند'],
  [/قلب\s*دفاع|مدافع\s*مركزي|center\s*back|centre\s*back|^cb$/i, 'بەرگریکاری ناوەند', 'بەرگریکارێ ناڤێندێ'],
  [/ظهير\s*أيمن|right\s*back|^rb$|^rwb$/i, 'بەرگریکاری ڕاست', 'بەرگریکارێ ڕاستێ'],
  [/ظهير\s*أيسر|left\s*back|^lb$|^lwb$/i, 'بەرگریکاری چەپ', 'بەرگریکارێ چەپێ'],
  [/مدافع|defender|دفاع|^df$/i, 'بەرگریکار', 'بەرگریکار'],
  [/مدرب|coach|manager/i, 'ڕاهێنەر', 'ڕاهێنەر'],
];

export function translatePositionToKurdish(rawPos?: string, locale: KurdishDialect = 'sorani'): string {
  const clean = (rawPos || '').trim();
  if (!clean) return locale === 'badini' ? 'یاریزان' : 'یاریزان';
  for (const [re, sorani, badini] of POSITION_MAP) {
    if (re.test(clean)) return locale === 'badini' ? badini : sorani;
  }
  return clean;
}

export async function shareContent(payload: {
  title: string;
  text: string;
  url?: string;
}): Promise<'shared' | 'copied' | 'failed'> {
  const targetUrl =
    payload.url || (typeof window !== 'undefined' ? window.location.origin : 'https://kurdsport15.ai.studio');
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: payload.title,
        text: payload.text,
        url: targetUrl,
      });
      return 'shared';
    } catch (err) {
      // User dismissed share sheet vs unsupported — try clipboard on non-Abort errors
      if (err instanceof Error && err.name === 'AbortError') return 'failed';
    }
  }
  const combined = `${payload.title}\n${payload.text}\n${targetUrl}`.trim();
  try {
    await navigator.clipboard.writeText(combined);
    return 'copied';
  } catch {
    return 'failed';
  }
}
