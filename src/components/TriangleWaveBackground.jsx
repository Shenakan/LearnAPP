import React, { useEffect, useRef } from 'react';

const MAX_RIPPLES = 6;
const RIPPLE_SPEED = 230; // px/s
const RIPPLE_MAX_AGE = 2.4; // segundos

function pickTriangleSide(width) {
  if (width < 768) return 68; // móvil: menos triángulos para cuidar batería y 60fps
  if (width < 1280) return 56;
  return 50; // desktop: malla más densa
}

function buildTriangleMesh(width, height) {
  const side = pickTriangleSide(width);
  const h = side * 0.8660254; // sqrt(3) / 2
  const half = side * 0.5;
  const cols = Math.ceil(width / half) + 3;
  const rows = Math.ceil(height / h) + 2;
  const startX = -side;
  const startY = -h;

  const triangles = [];

  for (let row = 0; row < rows; row += 1) {
    const y0 = startY + row * h;
    const y1 = y0 + h;
    const rowShift = row % 2 === 0 ? 0 : half;

    for (let col = 0; col < cols; col += 1) {
      const x = startX + col * half + rowShift;
      const pointingUp = (row + col) % 2 === 0;

      let v0;
      let v1;
      let v2;

      if (pointingUp) {
        v0 = { x, y: y1 };
        v1 = { x: x + side, y: y1 };
        v2 = { x: x + half, y: y0 };
      } else {
        v0 = { x, y: y0 };
        v1 = { x: x + side, y: y0 };
        v2 = { x: x + half, y: y1 };
      }

      const cx = (v0.x + v1.x + v2.x) / 3;
      const cy = (v0.y + v1.y + v2.y) / 3;

      triangles.push({
        cx,
        cy,
        pointingUp,
        dx0: v0.x - cx,
        dy0: v0.y - cy,
        dx1: v1.x - cx,
        dy1: v1.y - cy,
        dx2: v2.x - cx,
        dy2: v2.y - cy,
        phaseSeed: (row * 0.37 + col * 0.23) % (Math.PI * 2),
      });
    }
  }

  return triangles;
}

export function TriangleWaveBackground({ enabled = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let triangles = [];
    let rafId = null;
    let resizeTimer = null;
    let isVisible = document.visibilityState !== 'hidden';
    let lastTimestamp = performance.now();
    let elapsed = 0;

    const ripples = [];
    let lastPointerSpawn = 0;
    let lastPointerX = -999;
    let lastPointerY = -999;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      triangles = buildTriangleMesh(width, height);
    };

    const spawnRipple = (x, y, strength = 1) => {
      ripples.push({
        x,
        y,
        bornAt: elapsed,
        strength,
      });
      if (ripples.length > MAX_RIPPLES) {
        ripples.shift();
      }
    };

    const handlePointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      if (now - lastPointerSpawn < 110 || dx * dx + dy * dy < 36 * 36) return;
      lastPointerSpawn = now;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      spawnRipple(e.clientX, e.clientY, 0.7);
    };

    const handlePointerDown = (e) => {
      spawnRipple(e.clientX, e.clientY, 1.15);
    };

    const handleResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 120);
    };

    const drawFrame = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      elapsed += dt;

      // Limpiar ondas ya disipadas
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        if (elapsed - ripples[i].bornAt > RIPPLE_MAX_AGE) {
          ripples.splice(i, 1);
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Foco de onda que se desplaza lentamente por toda la pantalla
      const focalX = width * (0.5 + 0.34 * Math.sin(elapsed * 0.27));
      const focalY = height * (0.44 + 0.28 * Math.cos(elapsed * 0.21));
      const t = elapsed;

      for (let i = 0; i < triangles.length; i += 1) {
        const tri = triangles[i];
        const cx = tri.cx;
        const cy = tri.cy;

        // Onda 1: diagonal principal
        const w1 = Math.sin(cx * 0.0085 + cy * 0.0055 - t * 1.15);
        // Onda 2: contra-diagonal suave
        const w2 = Math.cos(cx * 0.005 - cy * 0.009 + t * 0.85);
        // Onda 3: pulso radial desde foco móvil
        const fdx = cx - focalX;
        const fdy = cy - focalY;
        const fdist = Math.sqrt(fdx * fdx + fdy * fdy);
        const w3 = Math.sin(fdist * 0.011 - t * 1.65);

        let wave = w1 * 0.42 + w2 * 0.30 + w3 * 0.28;

        // Sumar ondas interactivas (mouse/toque)
        let rippleBoost = 0;
        for (let r = 0; r < ripples.length; r += 1) {
          const rip = ripples[r];
          const age = elapsed - rip.bornAt;
          const radius = age * RIPPLE_SPEED;
          const rx = cx - rip.x;
          const ry = cy - rip.y;
          const dist = Math.sqrt(rx * rx + ry * ry);
          const band = dist - radius;
          if (Math.abs(band) < 95) {
            const envelope = Math.max(0, 1 - age / RIPPLE_MAX_AGE);
            const ring = Math.cos((band / 95) * Math.PI * 0.5);
            const energy = ring * ring * envelope * rip.strength;
            if (energy > rippleBoost) rippleBoost = energy;
          }
        }

        const totalEnergy = Math.min(1, Math.max(0, (wave + 1) * 0.5) + rippleBoost * 0.72);
        const crest = Math.max(0, wave * 0.7 + 0.3 + rippleBoost);
        const lift = (crest - 0.3) * 3.4;

        // Efecto "escama mecánica" BMW Vision Next 100: ligera escala y levantamiento en perspectiva
        const scale = 0.89 + totalEnergy * 0.075;
        const tilt = tri.pointingUp ? -lift * 0.45 : lift * 0.45;
        const drawCx = cx;
        const drawCy = cy - lift * 0.9;

        ctx.beginPath();
        ctx.moveTo(drawCx + tri.dx0 * scale, drawCy + tri.dy0 * scale + tilt * 0.35);
        ctx.lineTo(drawCx + tri.dx1 * scale, drawCy + tri.dy1 * scale + tilt * 0.35);
        ctx.lineTo(drawCx + tri.dx2 * scale, drawCy + tri.dy2 * scale - tilt * 0.7);
        ctx.closePath();

        // Mezcla de color sutil entre Cian (#00F0FF), Violeta (#A855F7) y toque Coral en picos interactivos
        const violetMix = (Math.sin(t * 0.45 + cx * 0.004 - cy * 0.003 + tri.phaseSeed * 0.3) + 1) * 0.5;
        let fillR = Math.round(0 * (1 - violetMix) + 168 * violetMix);
        let fillG = Math.round(240 * (1 - violetMix) + 85 * violetMix);
        let fillB = Math.round(255 * (1 - violetMix) + 247 * violetMix);

        if (rippleBoost > 0.35) {
          const coralMix = Math.min(0.65, (rippleBoost - 0.35) * 0.9);
          fillR = Math.round(fillR * (1 - coralMix) + 255 * coralMix);
          fillG = Math.round(fillG * (1 - coralMix) + 107 * coralMix);
          fillB = Math.round(fillB * (1 - coralMix) + 107 * coralMix);
        }

        const fillAlpha = Math.min(
          0.24,
          Math.pow(totalEnergy, 2.35) * 0.145 + rippleBoost * 0.135,
        );
        if (fillAlpha > 0.012) {
          ctx.fillStyle = `rgba(${fillR}, ${fillG}, ${fillB}, ${fillAlpha.toFixed(3)})`;
          ctx.fill();
        }

        const strokeAlpha = Math.min(
          0.34,
          0.038 + Math.pow(totalEnergy, 2) * 0.145 + rippleBoost * 0.17,
        );
        ctx.strokeStyle = `rgba(${fillR}, ${fillG}, ${fillB}, ${strokeAlpha.toFixed(3)})`;
        ctx.lineWidth = rippleBoost > 0.25 ? 1.15 : 0.85;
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
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopLoop();
      if (resizeTimer) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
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
