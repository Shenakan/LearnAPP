import React, { useState } from 'react';
import {
  Brain,
  Code2,
  Cpu,
  Database,
  GitBranch,
  LayoutDashboard,
  Sigma,
  Table2,
  Terminal,
} from 'lucide-react';

const FALLBACK_ICONS = {
  gnubash: Terminal,
  git: GitBranch,
  github: GitBranch,
  python: Code2,
  numpy: Sigma,
  pandas: Table2,
  jupyter: Sigma,
  postgresql: Database,
  streamlit: LayoutDashboard,
  scikitlearn: Cpu,
  pytorch: Brain,
  huggingface: Brain,
};

const STATUS_STYLE = {
  DOMINADO: {
    hex: 'A855F7',
    box: 'border-[#A855F7]/70 bg-[#A855F7]/15 shadow-glow-violet',
    img: 'opacity-100 drop-shadow-[0_0_8px_rgba(168,85,247,0.9)]',
    fallback: 'text-[#C084FC] drop-shadow-[0_0_8px_rgba(168,85,247,0.9)]',
  },
  ACTIVE: {
    hex: '00F0FF',
    box: 'border-[#00F0FF]/45 bg-[#00F0FF]/10 shadow-[0_0_12px_rgba(0,240,255,0.18)]',
    img: 'opacity-100 drop-shadow-[0_0_6px_rgba(0,240,255,0.65)]',
    fallback: 'text-[#00F0FF] drop-shadow-[0_0_6px_rgba(0,240,255,0.65)]',
  },
  PENDING: {
    hex: '94A3B8',
    box: 'border-slate-500/35 bg-[#070B12]/70',
    img: 'opacity-55',
    fallback: 'text-slate-400 opacity-55',
  },
};

export function TechIconBadge({ slug, label, status = 'PENDING' }) {
  const style = STATUS_STYLE[status] || STATUS_STYLE.PENDING;
  const iconKey = `${slug}-${style.hex}`;
  const [failedKey, setFailedKey] = useState(null);
  const hasFailed = failedKey === iconKey;
  const FallbackIcon = FALLBACK_ICONS[slug] || Code2;

  return (
    <span
      title={label}
      aria-label={label}
      className={`hud-chamfer-xs inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center border transition-all duration-300 ${style.box}`}
    >
      {hasFailed ? (
        <FallbackIcon className={`h-4 w-4 transition-all duration-300 ${style.fallback}`} />
      ) : (
        <img
          src={`https://cdn.simpleicons.org/${slug}/${style.hex}`}
          alt={label}
          width={16}
          height={16}
          loading="lazy"
          decoding="async"
          onError={() => setFailedKey(iconKey)}
          className={`h-4 w-4 object-contain transition-all duration-300 ${style.img}`}
        />
      )}
    </span>
  );
}
