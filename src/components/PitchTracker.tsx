import type { MatchItem } from '../types';

interface PitchTrackerProps {
  match: MatchItem;
  compact?: boolean;
}

export function PitchTracker({ match, compact = false }: PitchTrackerProps) {
  const tracker = match.tracker;
  const ballX = tracker?.ballX ?? 50;
  const ballY = tracker?.ballY ?? 50;
  const arrowDir = ballX >= 50 ? 1 : -1;

  const homePlayers = tracker?.homePlayers ?? [
    { num: 1, name: 'گۆڵپارێز', x: 7, y: 50 },
    { num: 4, name: 'بەرگریکار', x: 22, y: 30 },
    { num: 5, name: 'بەرگریکار', x: 22, y: 70 },
    { num: 8, name: 'ناوەڕاست', x: 38, y: 50 },
    { num: 9, name: 'هێرشبەر', x: 47, y: 38 },
  ];
  const awayPlayers = tracker?.awayPlayers ?? [
    { num: 22, name: 'گۆڵپارێز', x: 93, y: 50 },
    { num: 14, name: 'بەرگریکار', x: 78, y: 30 },
    { num: 15, name: 'بەرگریکار', x: 78, y: 70 },
    { num: 17, name: 'ناوەڕاست', x: 62, y: 50 },
    { num: 21, name: 'هێرشبەر', x: 53, y: 62 },
  ];

  const lastAlert = tracker?.lastAlert || 'پەخشی زیندووی چالاکییەکانی ناو یاریگا';
  const alertType = tracker?.lastAlertType || 'attack';
  const alertClass =
    alertType === 'goal'
      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
      : alertType === 'yellow'
        ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
        : alertType === 'red'
          ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
          : 'bg-sky-500/20 text-sky-200 border-sky-400/40';

  return (
    <div className="space-y-3" dir="ltr">
      {/* 2D SVG Green Football Pitch */}
      <div className={`relative w-full overflow-hidden rounded-xl border border-emerald-700/50 shadow-inner ${compact ? 'aspect-[16/10]' : 'aspect-[16/9]'}`}>
        <svg viewBox="0 0 1000 620" className="w-full h-full block" role="img" aria-label={`نەخشەی زیندووی یاریی ${match.homeTeam.name} و ${match.awayTeam.name}`}>
          <defs>
            <linearGradient id={`pitch-bg-${match.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#14532d" />
              <stop offset="50%" stopColor="#15803d" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
            <pattern id={`stripes-${match.id}`} width="100" height="620" patternUnits="userSpaceOnUse">
              <rect width="50" height="620" fill="#166534" fillOpacity="0.45" />
              <rect x="50" width="50" height="620" fill="#15803d" fillOpacity="0.2" />
            </pattern>
          </defs>

          {/* Grass base & mowed stripes */}
          <rect width="1000" height="620" fill={`url(#pitch-bg-${match.id})`} />
          <rect width="1000" height="620" fill={`url(#stripes-${match.id})`} />

          {/* Outer boundary */}
          <rect x="28" y="28" width="944" height="564" fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="4" rx="4" />

          {/* Halfway line & center circle */}
          <line x1="500" y1="28" x2="500" y2="592" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
          <circle cx="500" cy="310" r="82" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
          <circle cx="500" cy="310" r="6" fill="rgba(255,255,255,0.85)" />

          {/* Left penalty box */}
          <rect x="28" y="140" width="150" height="340" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
          <rect x="28" y="220" width="56" height="180" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
          <circle cx="132" cy="310" r="5" fill="rgba(255,255,255,0.85)" />
          <path d="M 178 245 A 78 78 0 0 1 178 375" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
          {/* Left goal */}
          <rect x="10" y="264" width="18" height="92" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.85)" strokeWidth="3" />

          {/* Right penalty box */}
          <rect x="822" y="140" width="150" height="340" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
          <rect x="916" y="220" width="56" height="180" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
          <circle cx="868" cy="310" r="5" fill="rgba(255,255,255,0.85)" />
          <path d="M 822 245 A 78 78 0 0 0 822 375" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="4" />
          {/* Right goal */}
          <rect x="972" y="264" width="18" height="92" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.85)" strokeWidth="3" />

          {/* Direction attack wave */}
          <g transform={`translate(${(ballX / 100) * 944 + 28}, ${(ballY / 100) * 564 + 28})`} style={{ transition: 'transform 1.1s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <polygon
              points={arrowDir > 0 ? '24,-10 56,0 24,10' : '-24,-10 -56,0 -24,10'}
              fill="#38bdf8"
              fillOpacity="0.65"
            />
            {/* Ball glow halo */}
            <circle r="22" fill="#ffffff" className="animate-ball-pulse" />
            {/* Actual ball */}
            <circle r="11" fill="#ffffff" stroke="#0f172a" strokeWidth="3" />
            <circle r="4" fill="#0f172a" />
          </g>

          {/* Home Team Dots */}
          {homePlayers.map((p) => (
            <g
              key={`h-${p.num}`}
              transform={`translate(${(p.x / 100) * 944 + 28}, ${(p.y / 100) * 564 + 28})`}
            >
              <circle r={compact ? 17 : 19} fill={match.homeTeam.primaryColor || '#0ea5e9'} stroke="#ffffff" strokeWidth="2.5" />
              <text
                y="5"
                textAnchor="middle"
                fill={match.homeTeam.primaryColor === '#f8fafc' || match.homeTeam.primaryColor === '#eab308' || match.homeTeam.primaryColor === '#facc15' ? '#0f172a' : '#ffffff'}
                fontSize={compact ? '13' : '15'}
                fontWeight="700"
              >
                {p.num}
              </text>
            </g>
          ))}

          {/* Away Team Dots */}
          {awayPlayers.map((p) => (
            <g
              key={`a-${p.num}`}
              transform={`translate(${(p.x / 100) * 944 + 28}, ${(p.y / 100) * 564 + 28})`}
            >
              <circle r={compact ? 17 : 19} fill={match.awayTeam.primaryColor || '#ef4444'} stroke="#0f172a" strokeWidth="2.5" />
              <text
                y="5"
                textAnchor="middle"
                fill={match.awayTeam.primaryColor === '#f8fafc' || match.awayTeam.primaryColor === '#eab308' || match.awayTeam.primaryColor === '#facc15' ? '#0f172a' : '#ffffff'}
                fontSize={compact ? '13' : '15'}
                fontWeight="700"
              >
                {p.num}
              </text>
            </g>
          ))}
        </svg>

        {/* Live event alert overlay at bottom of pitch */}
        <div
          dir="rtl"
          className={`absolute bottom-2.5 inset-x-2.5 px-3 py-1.5 rounded-lg border backdrop-blur-md text-xs font-semibold flex items-center justify-between gap-2 ${alertClass}`}
        >
          <span className="truncate">{lastAlert}</span>
          <span className="shrink-0 tabular-nums opacity-90">{tracker?.pressureLabel || 'پەخشی زیندوو'}</span>
        </div>
      </div>

      {/* Quick live possession & xG strip */}
      {tracker && (
        <div dir="rtl" className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-slate-100 dark:bg-[#0b111e] px-2.5 py-2 border border-slate-200 dark:border-slate-800/80">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">کۆنتڕۆڵی تۆپ</div>
            <div className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {tracker.possessionHome}% - {100 - tracker.possessionHome}%
            </div>
          </div>
          <div className="rounded-lg bg-slate-100 dark:bg-[#0b111e] px-2.5 py-2 border border-slate-200 dark:border-slate-800/80">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">لێدان بۆ گۆڵ</div>
            <div className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {tracker.shotsHome} - {tracker.shotsAway}
            </div>
          </div>
          <div className="rounded-lg bg-slate-100 dark:bg-[#0b111e] px-2.5 py-2 border border-slate-200 dark:border-slate-800/80">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">کۆڕنەر</div>
            <div className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {tracker.cornersHome} - {tracker.cornersAway}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
