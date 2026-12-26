import Hls from 'hls.js';
import { AlertCircle, ExternalLink, Loader2, Radio, Tv } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { safeExternalUrl } from '../utils/kurdish';

interface LiveStreamPlayerProps {
  streamUrl: string;
  tvChannel?: string;
  title?: string;
  externalFallbackUrl?: string;
}

type StreamKind = 'youtube' | 'hls' | 'video' | 'iframe' | 'invalid';

function extractYouTubeId(urlStr: string): string | null {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.replace(/^www\.|^m\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname.startsWith('/watch')) {
        const v = u.searchParams.get('v');
        return v && /^[a-zA-Z0-9_-]{6,20}$/.test(v) ? v : null;
      }
      const match = u.pathname.match(/^\/(embed|live|shorts)\/([a-zA-Z0-9_-]{6,20})/);
      if (match) return match[2];
    }
    return null;
  } catch {
    return null;
  }
}

function classifyStream(rawUrl: string): { kind: StreamKind; resolvedUrl: string } {
  const safe = safeExternalUrl(rawUrl);
  if (!safe) return { kind: 'invalid', resolvedUrl: '' };

  const ytId = extractYouTubeId(safe);
  if (ytId) {
    return {
      kind: 'youtube',
      resolvedUrl: `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&playsinline=1&modestbranding=1`,
    };
  }

  const lower = safe.toLowerCase();
  if (/\.m3u8(\?|$|#)/i.test(lower)) {
    return { kind: 'hls', resolvedUrl: safe };
  }
  if (/\.(mp4|webm|ogg)(\?|$|#)/i.test(lower)) {
    return { kind: 'video', resolvedUrl: safe };
  }

  return { kind: 'iframe', resolvedUrl: safe };
}

export function LiveStreamPlayer({
  streamUrl,
  tvChannel,
  title = 'پەخشی ڕاستەوخۆ',
  externalFallbackUrl,
}: LiveStreamPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { kind, resolvedUrl } = useMemo(() => classifyStream(streamUrl), [streamUrl]);
  const openUrl = safeExternalUrl(externalFallbackUrl) || safeExternalUrl(streamUrl);

  useEffect(() => {
    setErrorMsg(null);
    setLoading(kind === 'hls' || kind === 'video' || kind === 'iframe' || kind === 'youtube');

    if (kind !== 'hls') return;
    const video = videoRef.current;
    if (!video || !resolvedUrl) return;

    let hls: Hls | null = null;
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = resolvedUrl;
      video.play().catch(() => undefined);
      return;
    }

    if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hls.loadSource(resolvedUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false);
        video.play().catch(() => undefined);
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setLoading(false);
          setErrorMsg('نەتوانرا ئەم لینکەی پەخش لێرەدا لێبدرێت. دەتوانیت لە دەرەوە بیکەیتەوە.');
        }
      });
    } else {
      setLoading(false);
      setErrorMsg('وێبگەڕەکەت پشتگیری پەخشی HLS ناکات.');
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [kind, resolvedUrl]);

  if (kind === 'invalid') {
    return (
      <div className="rounded-2xl bg-slate-950 border border-slate-800 p-8 text-center text-xs text-slate-300">
        لینکی پەخش دروست نییە یان هێشتا دانەنراوە.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Player Stage */}
      <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-[#1f2d25]">
        {loading && !errorMsg && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/75 text-white text-xs font-bold pointer-events-none">
            <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
            <span>ئامادەکردنی پەخشی ڕاستەوخۆ...</span>
          </div>
        )}

        {errorMsg ? (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 p-6 text-center bg-slate-950 text-white">
            <AlertCircle className="w-8 h-8 text-amber-400" />
            <p className="text-xs sm:text-sm font-bold max-w-sm leading-relaxed">{errorMsg}</p>
            {openUrl && (
              <a
                href={openUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>کردنەوە لە پەنجەرەی نوێ</span>
              </a>
            )}
          </div>
        ) : kind === 'hls' || kind === 'video' ? (
          <video
            ref={videoRef}
            src={kind === 'video' ? resolvedUrl : undefined}
            controls
            autoPlay
            playsInline
            onCanPlay={() => setLoading(false)}
            onLoadedData={() => setLoading(false)}
            onError={() => {
              setLoading(false);
              setErrorMsg('نەتوانرا ڤیدیۆی پەخشەکە لێبدرێت. تکایە لە پەنجەرەی نوێ بیکەرەوە.');
            }}
            className="w-full h-full object-contain bg-black"
          />
        ) : (
          <iframe
            src={resolvedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setLoading(false)}
            className="w-full h-full border-0 bg-black"
          />
        )}
      </div>

      {/* Subtle Broadcast Caption & External Fallback Action */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <Radio className="w-3.5 h-3.5 text-rose-500 shrink-0" />
          <span className="font-bold text-slate-800 dark:text-slate-200">پەخشی ڕاستەوخۆ</span>
          {tvChannel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Tv className="w-3.5 h-3.5 text-emerald-500" />
                {tvChannel}
              </span>
            </>
          )}
        </div>
        {openUrl && (
          <a
            href={openUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
          >
            <span>کردنەوە لە دەرەوە</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}
