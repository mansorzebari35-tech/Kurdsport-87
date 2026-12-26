// Lightweight client-side stale-while-revalidate memory cache
// so switching tabs, leagues, or reopening clubs is 0ms instant!
interface Entry<T> {
  data: T;
  ts: number;
}

const memCache = new Map<string, Entry<unknown>>();

export function getFastCache<T>(key: string, maxAgeMs: number): T | null {
  const entry = memCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > maxAgeMs) return entry.data as T; // return stale immediately for SWR
  return entry.data as T;
}

export function isFastCacheFresh(key: string, maxAgeMs: number): boolean {
  const entry = memCache.get(key);
  if (!entry) return false;
  return Date.now() - entry.ts <= maxAgeMs;
}

export function setFastCache<T>(key: string, data: T): T {
  memCache.set(key, { data, ts: Date.now() });
  return data;
}

export function getBaghdadDateKeyClient(offsetDays = 0): string {
  const now = new Date();
  now.setUTCDate(now.getUTCDate() + offsetDays);
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Baghdad',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}
