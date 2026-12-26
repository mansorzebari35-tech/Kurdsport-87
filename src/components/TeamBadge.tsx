import { useState } from 'react';
import type { TeamInfo } from '../types';

interface TeamBadgeProps {
  team: Pick<TeamInfo, 'name' | 'shortName' | 'logo' | 'primaryColor' | 'secondaryColor'>;
  size?: 'sm' | 'md' | 'lg';
}

export function TeamBadge({ team, size = 'md' }: TeamBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-7 h-7 text-[11px]'
      : size === 'lg'
        ? 'w-11 h-11 text-xs'
        : 'w-9 h-9 text-[11px]';

  if (team.logo && !imgFailed) {
    return (
      <div className={`${dims} shrink-0 rounded-full bg-slate-200/90 ring-1 ring-slate-300/80 dark:bg-white/10 dark:ring-white/15 flex items-center justify-center overflow-hidden p-1 shadow-xs`}>
        <img
          src={team.logo}
          alt={team.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  const label = team.shortName || team.name.slice(0, 2);
  const bgIsLight = team.primaryColor.toLowerCase() === '#f8fafc' || team.primaryColor.toLowerCase() === '#facc15' || team.primaryColor.toLowerCase() === '#eab308';

  return (
    <div
      className={`${dims} shrink-0 rounded-full flex items-center justify-center font-bold border border-white/15 shadow-sm select-none`}
      style={{
        background: `linear-gradient(135deg, ${team.primaryColor}, ${team.secondaryColor})`,
        color: bgIsLight ? '#0f172a' : '#ffffff',
      }}
      aria-label={team.name}
    >
      <span className="drop-shadow-xs leading-none">{label.slice(0, 3)}</span>
    </div>
  );
}
