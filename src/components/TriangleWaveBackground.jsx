import React, { useEffect, useRef } from 'react';
import {
  MAX_ACTIVE_WAVES,
  MAX_APERTURE,
  SPRING_DAMPING,
  SPRING_K,
  WAVE_CONFIG,
  computeBreathingOpen,
  pushWaveCapped,
} from '../lib/triangleWavePhysics.js';

function pickTriangleSide(width) {
  if (width < 768) return 68; // móvil: malla ligera para cuidar batería y 60fps
  if (width < 1280) return 56;
  return 52; // desktop: mayor densidad de escamas
}

function buildMeshBuffers(width, height) {
  const side = pickTriangleSide(width);
  const h = side * 0.8660254; // sqrt(3) / 2
  const half = side * 0.5;
  const cols = Math.ceil(width / half) + 3;
  const rows = Math.ceil(height / h) + 2;
  const startX = -side;
  const startY = -h;
  const count = rows * cols;

  const cx = new Float32Array(count);
  const cy = new Float32Array(count);
  const distCenter = new Float32Array(count);
  const dx0 = new Float32Array(count);
  const dy0 = new Float32Array(count);
  const dx1 = new Float32Array(count);
  const dy1 = new Float32Array(count);
  const dx2 = new Float32Array(count);
  const dy2 = new Float32Array(count);
  const sign = new Float32Array(count);
  const open = new Float32Array(count);
  const vel = new Float32Array(count);
  const energy = new Float32Array(count);

  const screenCx = width * 0.5;
  const screenCy = height * 0.5;

  let idx = 0;
  for (let row = 0; row < rows; row += 1) {
    const y0 = startY + row * h;
    const y1 = y0 + h;
    const rowShift = row % 2 === 0 ? 0 : half;

    for (let col = 0; col < cols; col += 1) {
      const x = startX + col * half + rowShift;
      const pointingUp = (row + col) % 2 === 0;

      let v0x;
      let v0y;
      let v1x;
      let v1y;
      let v2x;
      let v2y;

      if (pointingUp) {
        v0x = x;
        v0y = y1;
        v1x = x + side;
        v1y = y1;
        v2x = x + half;
        v2y = y0;
      } else {
        v0x = x;
        v0y = y0;
        v1x = x + side;
        v1y = y0;
        v2x = x + half;
        v2y = y1;
      }

      const tcx = (v0x + v1x + v2x) / 3;
      const tcy = (v0y + v1y + v2y) / 3;
      const dcx = tcx - screenCx;
      const dcy = tcy - screenCy;
      const dist = Math.sqrt(dcx * dcx + dcy * dcy);

      cx[idx] = tcx;
      cy[idx] = tcy;
      distCenter[idx] = dist;
      dx0[idx] = v0x - tcx;
      dy0[idx] = v0y - tcy;
      dx1[idx] = v1x - tcx;
      dy1[idx] = v1y - tcy;
      dx2[idx] = v2x - tcx;
      dy2[idx] = v2y - tcy;
      sign[idx] = pointingUp ? 1 : -1;
      open[idx] = computeBreathingOpen(0, dist);
      vel[idx] = 0;
      energy[idx] = 0;
      idx += 1;
    }
  }

  return {
    count,
    cx,
    cy,
    distCenter,
    dx0,
    dy0,
    dx1,
    dy1,
    dx2,
    dy2,
    sign,
    open,
    vel,
    energy,
  };
}

export function TriangleWaveBackground({ enabled = true, onBackgroundPulse }) {
  const canvasRef = useRef(null);
  const pulseCallbackRef = useRef(onBackgroundPulse);

  useEffect(() => {
    pulseCallbackRef.current = onBackgroundPulse;
  }, [onBackgroundPulse]);

  useEffect(() => {
    if (!enabled) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let mesh = buildMeshBuffers(width, height);
    let rafId = null;
    let resizeTimer = null;
    let isVisible = document.visibilityState !== 'hidden';
    let lastTimestamp = performance.now();
    let elapsed = 0;

    // Máximo 4 ondas simultáneas activas en memoria
    const activeWaves = [];
    let lastMoveSpawnAt = 0;
    let lastMoveX = -999;
    let lastMoveY = -999;
    let lastTouchAt = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mesh = buildMeshBuffers(width, height);
    };

    const spawnWave = (x, y, kind) => {
      const cfg = WAVE_CONFIG[kind];
      if (!cfg) return;
      pushWaveCapped(
        activeWaves,
        {
          x,
          y,
          bornAt: elapsed,
          kind,
          speed: cfg.speed,
          bandWidth: cfg.bandWidth,
          maxAge: cfg.maxAge,
          decay: cfg.decay,
          strength: cfg.strength,
          openBoost: cfg.openBoost,
          impulse: cfg.impulse,
        },
        MAX_ACTIVE_WAVES,
      );
    };

    const handleMouseMove = (e) => {
      const now = performance.now();
      if (now - lastTouchAt < 450) return; // ignora eventos sintéticos tras toque
      const dx = e.clientX - lastMoveX;
      const dy = e.clientY - lastMoveY;
      if (now - lastMoveSpawnAt < 95 || dx * dx + dy * dy < 42 * 42) return;
      lastMoveSpawnAt = now;
      lastMoveX = e.clientX;
      lastMoveY = e.clientY;
      spawnWave(e.clientX, e.clientY, 'move');
    };

    const isInteractiveTarget = (target) => {
      if (!target || typeof target.closest !== 'function') return false;
      return Boolean(target.closest('button, a, input, textarea, select, [role="button"]'));
    };

    const handleMouseDown = (e) => {
      if (performance.now() - lastTouchAt < 450) return;
      spawnWave(e.clientX, e.clientY, 'pulse');
      if (!isInteractiveTarget(e.target) && typeof pulseCallbackRef.current === 'function') {
        pulseCallbackRef.current();
      }
    };

    const handleTouchMove = (e) => {
      const touch = e.touches && e.touches[0];
      if (!touch) return;
      const now = performance.now();
      lastTouchAt = now;
      const dx = touch.clientX - lastMoveX;
      const dy = touch.clientY - lastMoveY;
      if (now - lastMoveSpawnAt < 110 || dx * dx + dy * dy < 42 * 42) return;
      lastMoveSpawnAt = now;
      lastMoveX = touch.clientX;
      lastMoveY = touch.clientY;
      spawnWave(touch.clientX, touch.clientY, 'move');
    };

    const handleTouchStart = (e) => {
      const touch = e.touches && e.touches[0];
      if (!touch) return;
      lastTouchAt = performance.now();
      spawnWave(touch.clientX, touch.clientY, 'pulse');
      if (!isInteractiveTarget(e.target) && typeof pulseCallbackRef.current === 'function') {
        pulseCallbackRef.current();
      }
    };

    const handleResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 120);
    };

    const drawFrame = (now) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      elapsed += dt;

      // Expirar ondas antiguas
      for (let w = activeWaves.length - 1; w >= 0; w -= 1) {
        if (elapsed - activeWaves[w].bornAt > activeWaves[w].maxAge) {
          activeWaves.splice(w, 1);
        }
      }

      const waveCount = activeWaves.length;
      const {
        count,
        cx,
        cy,
        distCenter,
        dx0,
        dy0,
        dx1,
        dy1,
        dx2,
        dy2,
        sign,
        open,
        vel,
        energy,
      } = mesh;

      ctx.clearRect(0, 0, width, height);

      // Reloj compartido con useSoundEngine para sincronizar la respiración visual y sonora
      const sharedClock = now / 1000;

      for (let i = 0; i < count; i += 1) {
        const tcx = cx[i];
        const tcy = cy[i];
        const dCenter = distCenter[i];
        const sgn = sign[i];

        // 1. Respiración armónica en reposo (5% a 12%, ~4.2s)
        const baseOpen = computeBreathingOpen(sharedClock, dCenter);

        // 2. Superposición de ondas radiales activas (r = v * t)
        let waveOpenBoost = 0;
        let waveEnergy = 0;
        let waveImpulse = 0;
        let violetBias = 0;

        for (let w = 0; w < waveCount; w += 1) {
          const wave = activeWaves[w];
          const age = elapsed - wave.bornAt;
          const radius = age * wave.speed;
          const rx = tcx - wave.x;
          const ry = tcy - wave.y;
          const dist = Math.sqrt(rx * rx + ry * ry);
          const band = dist - radius;
          const halfBand = wave.bandWidth;

          if (band > -halfBand && band < halfBand) {
            const norm = Math.cos((band / halfBand) * 1.5707963);
            const ring = norm * norm;
            const timeAtten = Math.exp(-age * wave.decay);
            const distAtten = Math.exp(-dist * 0.00085);
            const factor = ring * timeAtten * distAtten * wave.strength;

            if (factor > 0.002) {
              waveOpenBoost += factor * wave.openBoost;
              waveImpulse += factor * wave.impulse;
              if (factor > waveEnergy) {
                waveEnergy = factor;
                violetBias = wave.kind === 'pulse' ? Math.max(0, Math.min(1, -band / halfBand * 0.65 + 0.35)) : 0.2;
              }
            }
          }
        }

        // 3. Física de resorte amortiguado (Spring-Damper)
        const targetOpen = Math.min(0.56, baseOpen + waveOpenBoost);
        let curOpen = open[i];
        let curVel = vel[i] + waveImpulse * dt * 12;

        const accel = (targetOpen - curOpen) * SPRING_K - curVel * SPRING_DAMPING;
        curVel += accel * dt;
        curOpen += curVel * dt;

        if (curOpen < 0) {
          curOpen = 0;
          if (curVel < 0) curVel = -curVel * 0.25;
        } else if (curOpen > MAX_APERTURE) {
          curOpen = MAX_APERTURE;
          if (curVel > 0) curVel = -curVel * 0.2;
        }

        open[i] = curOpen;
        vel[i] = curVel;

        // Energía luminosa suavizada
        let curEnergy = energy[i] * Math.exp(-dt * 2.2);
        if (waveEnergy > curEnergy) curEnergy = waveEnergy;
        energy[i] = curEnergy;

        // Mezcla cromática Cian (#00F0FF) <-> Violeta (#A855F7)
        const colorMix = Math.min(
          1,
          Math.max(
            0,
            violetBias * 0.72 +
              (0.5 + 0.5 * Math.sin(elapsed * 0.55 + dCenter * 0.0038)) * 0.38,
          ),
        );
        const cr = Math.round(168 * colorMix);
        const cg = Math.round(240 * (1 - colorMix) + 85 * colorMix);
        const cb = Math.round(255 * (1 - colorMix) + 247 * colorMix);

        const v0x = dx0[i];
        const v0y = dy0[i];
        const v1x = dx1[i];
        const v1y = dy1[i];
        const v2x = dx2[i];
        const v2y = dy2[i];

        // 4. CAPA A: Núcleo luminoso interno revelado al abrirse la escama
        const coreVisibility = Math.min(1, Math.max(0, (curOpen - 0.042) / 0.42));
        if (coreVisibility > 0.02) {
          const cavScale = 0.94;
          const cavAlpha = Math.min(0.34, coreVisibility * 0.17 + curEnergy * 0.22);

          ctx.beginPath();
          ctx.moveTo(tcx + v0x * cavScale, tcy + v0y * cavScale);
          ctx.lineTo(tcx + v1x * cavScale, tcy + v1y * cavScale);
          ctx.lineTo(tcx + v2x * cavScale, tcy + v2y * cavScale);
          ctx.closePath();
          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${cavAlpha.toFixed(3)})`;
          ctx.fill();

          // Destello interno brillante cuando la onda abre drásticamente la escama
          if (curEnergy > 0.14 || curOpen > 0.22) {
            const innerGlow = Math.min(0.52, curEnergy * 0.38 + (curOpen - 0.18) * 0.45);
            const innerScale = 0.54 + curOpen * 0.28;
            ctx.beginPath();
            ctx.moveTo(tcx + v0x * innerScale, tcy + v0y * innerScale);
            ctx.lineTo(tcx + v1x * innerScale, tcy + v1y * innerScale);
            ctx.lineTo(tcx + v2x * innerScale, tcy + v2y * innerScale);
            ctx.closePath();
            ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${innerGlow.toFixed(3)})`;
            ctx.fill();
          }
        }

        // 5. CAPA B: Escama/flap exterior que se retrae y gira desde el centroide
        const flapScale = Math.max(0.42, 1 - curOpen * 0.92);
        const angle = sgn * curOpen * 0.42;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const liftY = -sgn * curOpen * 5.2;

        const r0x = (v0x * cosA - v0y * sinA) * flapScale;
        const r0y = (v0x * sinA + v0y * cosA) * flapScale;
        const r1x = (v1x * cosA - v1y * sinA) * flapScale;
        const r1y = (v1x * sinA + v1y * cosA) * flapScale;
        const r2x = (v2x * cosA - v2y * sinA) * flapScale;
        const r2y = (v2x * sinA + v2y * cosA) * flapScale;

        ctx.beginPath();
        ctx.moveTo(tcx + r0x, tcy + r0y + liftY);
        ctx.lineTo(tcx + r1x, tcy + r1y + liftY);
        ctx.lineTo(tcx + r2x, tcy + r2y + liftY);
        ctx.closePath();

        // Superficie obsidiana metálica que adquiere tinte neón al abrirse
        const tint = Math.min(0.28, curEnergy * 0.24 + Math.max(0, curOpen - 0.12) * 0.25);
        const flapR = Math.round(9 * (1 - tint) + cr * tint);
        const flapG = Math.round(15 * (1 - tint) + cg * tint);
        const flapB = Math.round(26 * (1 - tint) + cb * tint);
        ctx.fillStyle = `rgba(${flapR}, ${flapG}, ${flapB}, 0.86)`;
        ctx.fill();

        // Borde iluminado proporcional a la apertura / energía de onda
        const strokeAlpha = Math.min(
          0.62,
          0.07 + curOpen * 0.45 + curEnergy * 0.36,
        );
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${strokeAlpha.toFixed(3)})`;
        ctx.lineWidth = curOpen > 0.2 ? 1.35 : 0.85;
        ctx.stroke();
      }

      if (isVisible) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const startLoop = () => {
      if (rafId !== null) return;
      lastTimestamp = performance.now();
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibilityChange = () => {
      isVisible = document.visibilityState !== 'hidden';
      if (isVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    resize();
    startLoop();

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopLoop();
      if (resizeTimer) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
