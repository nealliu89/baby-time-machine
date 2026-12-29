/**
 * Multi-Strand Animated Gradient Neural Connection Renderer
 * - Tracks live moving rects during desk shift & drawer pop-out at 60fps
 * - Automatically hides cleanly on narrow/mobile viewports (<=900px) where the drawer overlays the calendar
 * - Pauses when document.hidden is true
 */

const GRADIENT_STOPS = [
  '#FF3E9D',
  '#FF8A7A',
  '#B8F524',
  '#3EDAC4',
  '#B292FF',
  '#FF3E9D',
];

function evalCubicBezier(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

function strokePartialBezier(ctx, p0, p1, p2, p3, progress) {
  if (progress <= 0.005) return;
  const steps = Math.max(8, Math.ceil(42 * progress));
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  for (let i = 1; i <= steps; i++) {
    const t = (i / steps) * progress;
    const pt = evalCubicBezier(p0, p1, p2, p3, t);
    ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function sampleCycleColor(phase, alpha = 1) {
  const count = GRADIENT_STOPS.length - 1;
  const wrapped = ((phase % 1) + 1) % 1;
  const scaled = wrapped * count;
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const a = hexToRgb(GRADIENT_STOPS[idx]);
  const b = hexToRgb(GRADIENT_STOPS[idx + 1]);
  const r = Math.round(a.r + (b.r - a.r) * frac);
  const g = Math.round(a.g + (b.g - a.g) * frac);
  const bl = Math.round(a.b + (b.b - a.b) * frac);
  return `rgba(${r}, ${g}, ${bl}, ${alpha})`;
}

export function createNeuralLinks(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = window.innerWidth;
  let height = window.innerHeight;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  const STRAND_COUNT = 7;
  const strands = Array.from({ length: STRAND_COUNT }, (_, i) => {
    const norm = i / (STRAND_COUNT - 1) - 0.5;
    return {
      index: i,
      norm,
      srcOffsetY: norm * 0.56,
      dstOffsetY: norm * 0.68,
      archBiasY: norm * 110 + (i % 2 === 0 ? -16 : 16),
      swayAmp: 12 + (i % 3) * 7,
      swayFreq: 1.15 + i * 0.24,
      phase: i * 0.92,
      lineWidth: i === 3 ? 2.6 : i % 2 === 0 ? 1.85 : 1.35,
      colorShift: i * 0.14,
      staggerDelay: Math.abs(norm) * 0.22 + i * 0.025,
      pulseSpeed: 0.42 + (i % 4) * 0.13,
      pulseOffset: (i * 0.29) % 1,
    };
  });

  let sourceEl = null;
  let targetEl = null;
  let active = false;
  let fadingOut = false;
  let startTime = 0;
  let fadeOutStart = 0;
  let rafId = 0;

  function drawNodeGlow(x, y, radius, color, alpha) {
    ctx.save();
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius * 3.2);
    grad.addColorStop(0, `rgba(255, 254, 250, ${alpha})`);
    grad.addColorStop(0.32, color);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius * 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function render(nowMs) {
    if (!active && !fadingOut) {
      rafId = 0;
      return;
    }

    if (document.hidden) {
      rafId = requestAnimationFrame(render);
      return;
    }

    const t = nowMs * 0.001;
    const elapsed = (nowMs - startTime) * 0.001;

    let globalAlpha = 1;
    if (fadingOut) {
      const fadeElapsed = (nowMs - fadeOutStart) * 0.001;
      globalAlpha = Math.max(0, 1 - fadeElapsed / 0.34);
      if (globalAlpha <= 0) {
        fadingOut = false;
        sourceEl = null;
        targetEl = null;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        rafId = 0;
        return;
      }
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // On narrow screens (<=900px) where the drawer floats over the calendar, skip horizontal neural strands cleanly
    if (width <= 900 || !sourceEl || !targetEl || !sourceEl.isConnected || !targetEl.isConnected) {
      ctx.restore();
      rafId = requestAnimationFrame(render);
      return;
    }

    const srcRect = sourceEl.getBoundingClientRect();
    const dstRect = targetEl.getBoundingClientRect();

    if (srcRect.width < 4 || dstRect.width < 4 || dstRect.left <= srcRect.right - 20) {
      ctx.restore();
      rafId = requestAnimationFrame(render);
      return;
    }

    const srcBaseX = srcRect.right - 4;
    const srcBaseY = srcRect.top + srcRect.height * 0.52;
    const dstBaseX = dstRect.left + 4;
    const dstBaseY = dstRect.top + dstRect.height * 0.48;
    const spanX = Math.max(60, dstBaseX - srcBaseX);

    drawNodeGlow(
      srcBaseX,
      srcBaseY,
      4.5 + Math.sin(t * 5) * 0.9,
      sampleCycleColor(t * 0.35, 0.72 * globalAlpha),
      0.85 * globalAlpha
    );

    strands.forEach((s) => {
      const rawProg = Math.min(1, Math.max(0, (elapsed - s.staggerDelay) / 0.52));
      const progress = 1 - Math.pow(1 - rawProg, 3);
      if (progress <= 0.01) return;

      const p0 = { x: srcBaseX, y: srcBaseY + s.srcOffsetY * srcRect.height };
      const p3 = { x: dstBaseX, y: dstBaseY + s.dstOffsetY * (dstRect.height * 0.72) };

      const sway1 = Math.sin(t * s.swayFreq + s.phase) * s.swayAmp;
      const sway2 = Math.cos(t * (s.swayFreq * 0.85) + s.phase * 1.3) * (s.swayAmp * 1.15);

      const p1 = { x: p0.x + spanX * (0.34 + s.norm * 0.14), y: p0.y + s.archBiasY * 0.65 + sway1 };
      const p2 = { x: p3.x - spanX * (0.34 - s.norm * 0.12), y: p3.y + s.archBiasY * 0.45 + sway2 };

      const flowGrad = ctx.createLinearGradient(p0.x, p0.y, p3.x, p3.y);
      const shift = t * 0.36 + s.colorShift;
      flowGrad.addColorStop(0.0, sampleCycleColor(shift, 0.88 * globalAlpha));
      flowGrad.addColorStop(0.28, sampleCycleColor(shift + 0.22, 0.92 * globalAlpha));
      flowGrad.addColorStop(0.55, sampleCycleColor(shift + 0.48, 0.95 * globalAlpha));
      flowGrad.addColorStop(0.82, sampleCycleColor(shift + 0.74, 0.9 * globalAlpha));
      flowGrad.addColorStop(1.0, sampleCycleColor(shift + 0.98, 0.84 * globalAlpha));

      ctx.save();
      ctx.strokeStyle = flowGrad;
      ctx.lineWidth = s.lineWidth * 3.4;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.22 * globalAlpha;
      strokePartialBezier(ctx, p0, p1, p2, p3, progress);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = flowGrad;
      ctx.lineWidth = s.lineWidth;
      ctx.lineCap = 'round';
      ctx.shadowColor = sampleCycleColor(shift + 0.35, 0.65);
      ctx.shadowBlur = 10;
      strokePartialBezier(ctx, p0, p1, p2, p3, progress);
      ctx.restore();

      if (s.index % 2 === 1) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.42 * globalAlpha})`;
        ctx.lineWidth = 0.75;
        ctx.lineCap = 'round';
        strokePartialBezier(ctx, p0, p1, p2, p3, progress);
        ctx.restore();
      }

      if (progress > 0.25) {
        for (let k = 0; k < 2; k++) {
          const pulseT = (t * s.pulseSpeed + s.pulseOffset + k * 0.5) % 1;
          if (pulseT <= progress) {
            const pt = evalCubicBezier(p0, p1, p2, p3, pulseT);
            const pulseCol = sampleCycleColor(shift + pulseT * 0.65, 0.9 * globalAlpha);
            drawNodeGlow(pt.x, pt.y, s.lineWidth * 1.45, pulseCol, 0.95 * globalAlpha);
          }
        }
      }

      if (progress > 0.92) {
        const dockAlpha = ((progress - 0.92) / 0.08) * globalAlpha;
        drawNodeGlow(
          p3.x,
          p3.y,
          2.6 + Math.sin(t * 4.2 + s.phase) * 0.5,
          sampleCycleColor(shift + 0.85, 0.85 * dockAlpha),
          0.9 * dockAlpha
        );
      }
    });

    ctx.restore();
    rafId = requestAnimationFrame(render);
  }

  return {
    connect(cellEl, panelEl) {
      sourceEl = cellEl;
      targetEl = panelEl;
      active = true;
      fadingOut = false;
      startTime = performance.now();
      if (!rafId) rafId = requestAnimationFrame(render);
    },
    disconnect() {
      if (!active) return;
      active = false;
      fadingOut = true;
      fadeOutStart = performance.now();
      if (!rafId) rafId = requestAnimationFrame(render);
    },
    destroy() {
      active = false;
      fadingOut = false;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    },
  };
}
