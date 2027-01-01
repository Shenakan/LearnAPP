import React from 'react';
import { Cloud, CloudOff, HardDrive, RefreshCw } from 'lucide-react';

const VARIANT_STYLES = {
  cyan: {
    border: 'bg-[rgba(0,240,255,0.22)]',
    corner: 'border-[#00F0FF]/70',
    label: 'text-[#00F0FF]',
    glow: 'shadow-[0_0_24px_rgba(0,240,255,0.08)]',
  },
  violet: {
    border: 'bg-[rgba(168,85,247,0.28)]',
    corner: 'border-[#A855F7]/75',
    label: 'text-[#C084FC]',
    glow: 'shadow-[0_0_26px_rgba(168,85,247,0.10)]',
  },
  coral: {
    border: 'bg-[rgba(255,107,107,0.28)]',
    corner: 'border-[#FF6B6B]/75',
    label: 'text-[#FF8787]',
    glow: 'shadow-[0_0_26px_rgba(255,107,107,0.10)]',
  },
  amber: {
    border: 'bg-[rgba(255,159,67,0.28)]',
    corner: 'border-[#FF9F43]/75',
    label: 'text-[#FFB36B]',
    glow: 'shadow-[0_0_24px_rgba(255,159,67,0.08)]',
  },
  neutral: {
    border: 'bg-[rgba(0,240,255,0.16)]',
    corner: 'border-slate-500/50',
    label: 'text-slate-400',
    glow: '',
  },
};

export function HudCard({
  children,
  variant = 'cyan',
  label,
  statusTag,
  className = '',
  innerClassName = '',
  onClick,
  chamfer = 'md',
}) {
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.cyan;
  const chamferClass = chamfer === 'sm' ? 'hud-chamfer-sm' : 'hud-chamfer';

  const Wrapper = onClick ? 'button' : 'div';
  const interactiveProps = onClick
    ? {
        type: 'button',
        onClick,
      }
    : {};

  return (
    <Wrapper
      {...interactiveProps}
      className={`relative block w-full text-left p-[1px] transition-all duration-200 ${chamferClass} ${styles.border} ${styles.glow} ${
        onClick ? 'cursor-pointer hover:brightness-110 active:scale-[0.99]' : ''
      } ${className}`}
    >
      <div
        className={`relative h-full w-full ${chamferClass} bg-[#0F1726]/70 backdrop-blur-[8px] ${innerClassName}`}
      >
        {/* Detalles técnicos en esquinas */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 right-1.5 h-2.5 w-2.5 border-t border-r ${styles.corner}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b border-l ${styles.corner}`}
        />

        {(label || statusTag) && (
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/5 pb-2">
            {label ? (
              <span
                className={`font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] ${styles.label}`}
              >
                {label}
              </span>
            ) : (
              <span />
            )}
            {statusTag && (
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
                {statusTag}
              </span>
            )}
          </div>
        )}

        {children}
      </div>
    </Wrapper>
  );
}

const BAR_COLORS = {
  cyan: {
    active: 'bg-[#00F0FF] shadow-[0_0_8px_rgba(0,240,255,0.65)]',
    inactive: 'bg-[#00F0FF]/10 border border-[#00F0FF]/15',
  },
  violet: {
    active: 'bg-[#A855F7] shadow-[0_0_8px_rgba(168,85,247,0.65)]',
    inactive: 'bg-[#A855F7]/10 border border-[#A855F7]/15',
  },
  coral: {
    active: 'bg-[#FF6B6B] shadow-[0_0_8px_rgba(255,107,107,0.65)]',
    inactive: 'bg-[#FF6B6B]/10 border border-[#FF6B6B]/15',
  },
  amber: {
    active: 'bg-[#FF9F43] shadow-[0_0_8px_rgba(255,159,67,0.65)]',
    inactive: 'bg-[#FF9F43]/10 border border-[#FF9F43]/15',
  },
};

export function SegmentedBar({
  percent = 0,
  segments = 16,
  color = 'cyan',
  height = 'md',
  className = '',
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const activeCount = clamped === 0 ? 0 : Math.max(1, Math.round((clamped / 100) * segments));
  const palette = BAR_COLORS[color] || BAR_COLORS.cyan;
  const heightClass = height === 'sm' ? 'h-2' : height === 'lg' ? 'h-3.5' : 'h-2.5';

  return (
    <div
      className={`flex w-full items-center gap-[3px] ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {Array.from({ length: segments }).map((_, idx) => {
        const isActive = idx < activeCount;
        return (
          <span
            key={idx}
            className={`flex-1 rounded-[1px] transition-all duration-300 ${heightClass} ${
              isActive ? palette.active : palette.inactive
            }`}
            style={{
              transitionDelay: isActive ? `${Math.min(idx * 18, 220)}ms` : '0ms',
            }}
          />
        );
      })}
    </div>
  );
}

export function RadialGauge({
  percent = 0,
  exactPercent = '0.0',
  completed = 0,
  total = 0,
  masteredModules = 0,
  totalModules = 0,
  size = 216,
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const center = size / 2;
  const radius = size * 0.39;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const tickCount = 36;
  const ticks = Array.from({ length: tickCount }).map((_, idx) => {
    const angle = (idx / tickCount) * 360 - 90;
    const rad = (angle * Math.PI) / 180;
    const innerR = size * 0.45;
    const outerR = idx % 3 === 0 ? size * 0.49 : size * 0.475;
    const isLit = (idx / tickCount) * 100 < clamped;
    return {
      x1: center + Math.cos(rad) * innerR,
      y1: center + Math.sin(rad) * innerR,
      x2: center + Math.cos(rad) * outerR,
      y2: center + Math.sin(rad) * outerR,
      isLit,
      major: idx % 3 === 0,
    };
  });

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full overflow-visible">
        <defs>
          <linearGradient id="hudGaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00F0FF" />
            <stop offset="55%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
          <filter id="hudGaugeGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Ticks radiales externos estilo telemetría */}
        {ticks.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.isLit ? '#00F0FF' : 'rgba(148,163,184,0.22)'}
            strokeWidth={t.major ? 2 : 1.1}
            strokeLinecap="round"
            opacity={t.isLit ? 0.95 : 0.65}
          />
        ))}

        {/* Anillo interior sutil */}
        <circle
          cx={center}
          cy={center}
          r={size * 0.315}
          fill="none"
          stroke="rgba(0, 240, 255, 0.12)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {/* Pista base */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(15, 23, 38, 0.95)"
          strokeWidth={12}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(0, 240, 255, 0.12)"
          strokeWidth={12}
        />

        {/* Progreso activo segmentado */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="url(#hudGaugeGradient)"
          strokeWidth={12}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="butt"
          transform={`rotate(-90 ${center} ${center})`}
          filter="url(#hudGaugeGlow)"
          className="transition-all duration-700 ease-out"
        />
      </svg>

      {/* Lectura central de telemetría */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00F0FF]/80">
          GLOBAL_SYNC
        </span>
        <span className="mt-0.5 font-mono text-4xl font-bold tracking-tight text-white drop-shadow-[0_0_12px_rgba(0,240,255,0.4)]">
          {exactPercent}%
        </span>
        <span className="mt-1 font-mono text-xs text-slate-300">
          <span className="text-[#00F0FF] font-semibold">{completed}</span>
          <span className="text-slate-500"> / </span>
          <span>{total} ÍTEMS</span>
        </span>
        <span className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#C084FC]">
          {masteredModules}/{totalModules} DOMINADOS
        </span>
      </div>
    </div>
  );
}

/**
 * Renderiza texto enriquecido seguro (código entre backticks y énfasis entre asteriscos)
 * sin utilizar dangerouslySetInnerHTML.
 */
export function CodeText({ text = '', className = '' }) {
  const parts = String(text).split(/(`[^`]+`|\*[^*]+\*)/g);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="mx-0.5 inline break-words rounded-[3px] border border-[#00F0FF]/25 bg-[#00F0FF]/10 px-1.5 py-[1px] font-mono text-[0.84em] text-[#7CF7FF]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
          return (
            <em key={idx} className="italic text-[#E2C6FF]">
              {part.slice(1, -1)}
            </em>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}

export function SyncBadge({ status = 'local', onClick, compact = false }) {
  const config = {
    cloud: {
      label: 'SYNC: CLOUD',
      short: 'CLOUD',
      dot: 'bg-[#00F0FF] text-[#00F0FF]',
      border: 'border-[#00F0FF]/40 bg-[#00F0FF]/10 text-[#9BF8FF]',
      Icon: Cloud,
    },
    syncing: {
      label: 'SYNC: SYNCING',
      short: 'SYNC...',
      dot: 'bg-[#A855F7] text-[#A855F7]',
      border: 'border-[#A855F7]/45 bg-[#A855F7]/15 text-[#E3C2FF]',
      Icon: RefreshCw,
    },
    offline: {
      label: 'SYNC: OFFLINE',
      short: 'OFFLINE',
      dot: 'bg-[#FF6B6B] text-[#FF6B6B]',
      border: 'border-[#FF6B6B]/45 bg-[#FF6B6B]/10 text-[#FFB1B1]',
      Icon: CloudOff,
    },
    local: {
      label: 'SYNC: LOCAL',
      short: 'LOCAL',
      dot: 'bg-[#FF9F43] text-[#FF9F43]',
      border: 'border-[#FF9F43]/35 bg-[#FF9F43]/10 text-[#FFC991]',
      Icon: HardDrive,
    },
  };

  const c = config[status] || config.local;
  const Icon = c.Icon;
  const isInteractive = typeof onClick === 'function';
  const Wrapper = isInteractive ? 'button' : 'div';
  const extraProps = isInteractive
    ? {
        type: 'button',
        onClick,
        title: 'Abrir configuración de sincronización',
      }
    : {
        role: 'status',
      };

  return (
    <Wrapper
      {...extraProps}
      className={`hud-chamfer-xs inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] ${
        isInteractive ? 'cursor-pointer transition-all hover:brightness-125 active:scale-95' : 'select-none'
      } ${c.border}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${c.dot} ${
          status === 'syncing' || status === 'cloud' ? 'animate-hud-pulse' : ''
        }`}
      />
      <Icon className={`h-3 w-3 ${status === 'syncing' ? 'animate-spin' : ''}`} />
      <span>{compact ? c.short : c.label}</span>
    </Wrapper>
  );
}
