import React, { useId } from 'react';

// 6 vértices del hexágono exterior centrados en (60, 60) con radio 44
const HEX_RADIUS = 44;
const INNER_RADIUS = 26;
const CX = 60;
const CY = 60;

function polygonPoint(radius, index) {
  const angleDeg = -90 + index * 60;
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((CX + Math.cos(rad) * radius).toFixed(2)),
    y: Number((CY + Math.sin(rad) * radius).toFixed(2)),
  };
}

const OUTER_POINTS = Array.from({ length: 6 }, (_, i) => polygonPoint(HEX_RADIUS, i));
const INNER_POINTS = Array.from({ length: 6 }, (_, i) => polygonPoint(INNER_RADIUS, i));

const OUTER_HEX_PATH = `${OUTER_POINTS.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')} Z`;

// 6 facetas triangulares internas (estilo BMW Vision Next 100)
const FACETS = Array.from({ length: 6 }, (_, i) => {
  const p1 = INNER_POINTS[i];
  const p2 = INNER_POINTS[(i + 1) % 6];
  return {
    index: i,
    d: `M ${CX} ${CY} L ${p1.x} ${p1.y} L ${p2.x} ${p2.y} Z`,
    delayMs: i * 110,
    liveDelayS: `${(i * 0.45).toFixed(2)}s`,
  };
});

// Líneas de circuito radiales que unen el núcleo facetado con el hexágono exterior
const CIRCUIT_SPOKES = OUTER_POINTS.map((outer, i) => ({
  index: i,
  d: `M ${INNER_POINTS[i].x} ${INNER_POINTS[i].y} L ${outer.x} ${outer.y}`,
  outer,
  delayMs: 280 + i * 75,
}));

export function AppLogo({ size = 40, mode = 'live', className = '' }) {
  const rawId = useId();
  const safeId = rawId.replace(/[:]/g, '');
  const gradId = `neural-grad-${safeId}`;
  const glowId = `neural-glow-${safeId}`;

  const isSplash = mode === 'splash';
  const isLive = mode === 'live';

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 overflow-visible ${isSplash ? 'hud-logo-splash-pulse' : ''} ${className}`}
      aria-label="Logo NEURAL_OS"
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="12" x2="108" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00F0FF" />
          <stop offset="52%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
        <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation={isSplash ? '3.6' : '2.2'} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Anillo orbital exterior sutil (referencia física/átomo) */}
      <circle
        cx={CX}
        cy={CY}
        r="53"
        stroke="rgba(0, 240, 255, 0.22)"
        strokeWidth="1"
        strokeDasharray="6 8"
        pathLength={isSplash ? '100' : undefined}
        className={isSplash ? 'hud-logo-draw' : ''}
        style={isSplash ? { animationDelay: '0ms', animationDuration: '1100ms' } : undefined}
      />

      {/* Marco hexagonal exterior */}
      <path
        d={OUTER_HEX_PATH}
        stroke={`url(#${gradId})`}
        strokeWidth={isSplash ? '2.8' : '3'}
        strokeLinejoin="round"
        fill="rgba(15, 23, 38, 0.55)"
        filter={`url(#${glowId})`}
        pathLength={isSplash ? '100' : undefined}
        className={isSplash ? 'hud-logo-draw' : ''}
        style={isSplash ? { animationDelay: '60ms', animationDuration: '920ms' } : undefined}
      />

      {/* Líneas de circuito radiales */}
      {CIRCUIT_SPOKES.map((spoke) => (
        <path
          key={`spoke-${spoke.index}`}
          d={spoke.d}
          stroke={spoke.index % 2 === 0 ? '#00F0FF' : '#A855F7'}
          strokeWidth="1.5"
          strokeOpacity={isSplash ? 0.9 : 0.55}
          strokeLinecap="round"
          pathLength={isSplash ? '100' : undefined}
          className={isSplash ? 'hud-logo-draw' : ''}
          style={
            isSplash
              ? { animationDelay: `${spoke.delayMs}ms`, animationDuration: '540ms' }
              : undefined
          }
        />
      ))}

      {/* 6 Facetas triangulares internas (vivas en mode="live") */}
      {FACETS.map((facet) => (
        <path
          key={`facet-${facet.index}`}
          d={facet.d}
          fill={
            isLive
              ? undefined
              : facet.index % 2 === 0
                ? 'rgba(0, 240, 255, 0.16)'
                : 'rgba(168, 85, 247, 0.16)'
          }
          stroke={
            isLive
              ? undefined
              : facet.index % 2 === 0
                ? 'rgba(0, 240, 255, 0.65)'
                : 'rgba(168, 85, 247, 0.65)'
          }
          strokeWidth="1.4"
          strokeLinejoin="round"
          pathLength={isSplash ? '100' : undefined}
          className={
            isSplash ? 'hud-logo-draw' : isLive ? 'hud-logo-facet-live' : ''
          }
          style={
            isSplash
              ? { animationDelay: `${facet.delayMs}ms`, animationDuration: '700ms' }
              : isLive
                ? { animationDelay: facet.liveDelayS }
                : undefined
          }
        />
      ))}

      {/* Nodos en vértices exteriores */}
      {OUTER_POINTS.map((pt, idx) => (
        <circle
          key={`node-${idx}`}
          cx={pt.x}
          cy={pt.y}
          r={idx % 2 === 0 ? '2.6' : '2.2'}
          fill={idx === 3 ? '#FF6B6B' : idx % 2 === 0 ? '#00F0FF' : '#A855F7'}
          opacity={isSplash ? 0.95 : 0.85}
          filter={`url(#${glowId})`}
        />
      ))}

      {/* Núcleo central */}
      <circle
        cx={CX}
        cy={CY}
        r="5.6"
        fill="#070B12"
        stroke="#00F0FF"
        strokeWidth="2"
        className={isLive ? 'hud-logo-core-live' : ''}
      />
      <circle
        cx={CX}
        cy={CY}
        r="2.4"
        fill="#00F0FF"
        filter={`url(#${glowId})`}
        className={isLive ? 'hud-logo-core-live' : ''}
      />
    </svg>
  );
}
