import { BLOOM_SPRITES, DUST_RGB } from "./sprites.js";

const MAX_DUST = 2600;
const dust = [];
const freeComets = [];
const letterStars = [];

const LETTER_STAR_THEMES = [
  { startX: 0.14, startY: 0.14, ctrlX: 0.22, ctrlY: 0.72, sprite: BLOOM_SPRITES.cyan, rgb: [92, 236, 255], sec: [36, 138, 255], bias: 0 },
  { startX: 0.86, startY: 0.12, ctrlX: 0.62, ctrlY: 0.76, sprite: BLOOM_SPRITES.mint, rgb: [112, 250, 234], sec: [42, 168, 255], bias: 4 },
  { startX: 0.12, startY: 0.84, ctrlX: 0.36, ctrlY: 0.18, sprite: BLOOM_SPRITES.whiteBlue, rgb: [168, 242, 255], sec: [44, 152, 255], bias: 0 },
  { startX: 0.88, startY: 0.82, ctrlX: 0.64, ctrlY: 0.20, sprite: BLOOM_SPRITES.cyan, rgb: [78, 228, 255], sec: [38, 128, 248], bias: 1 },
  { startX: 0.28, startY: 0.10, ctrlX: 0.76, ctrlY: 0.70, sprite: BLOOM_SPRITES.mint, rgb: [104, 248, 238], sec: [46, 174, 255], bias: 4 },
  { startX: 0.74, startY: 0.10, ctrlX: 0.38, ctrlY: 0.74, sprite: BLOOM_SPRITES.whiteBlue, rgb: [212, 250, 255], sec: [64, 212, 255], bias: 0 }
];

export function emitMicroDust(x, y, vx, vy, spread, count, paletteBias = -1) {
  const speedBase = Math.hypot(vx, vy) || 1;
  const dirX = -vx / speedBase;
  const dirY = -vy / speedBase;
  const perpX = -dirY;
  const perpY = dirX;

  for (let i = 0; i < count; i += 1) {
    if (dust.length >= MAX_DUST) dust.shift();

    const rgb =
      paletteBias >= 0 && Math.random() < 0.58
        ? DUST_RGB[paletteBias % DUST_RGB.length]
        : DUST_RGB[Math.floor(Math.random() * DUST_RGB.length)];

    const lateral = (Math.random() - 0.5) * spread;
    const backJitter = Math.random() * 8;
    const driftSpeed = 6 + Math.random() * 28;
    const driftAngle = Math.random() * Math.PI * 2;

    dust.push({
      x: x + perpX * lateral + dirX * backJitter,
      y: y + perpY * lateral + dirY * backJitter,
      vx: dirX * (6 + Math.random() * 18) + Math.cos(driftAngle) * driftSpeed * 0.4,
      vy: dirY * (6 + Math.random() * 18) + Math.sin(driftAngle) * driftSpeed * 0.4 + 2.5,
      r: 0.45 + Math.pow(Math.random(), 1.8) * 0.95,
      rgb,
      life: 1,
      decay: 0.48 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      twinkle: 5 + Math.random() * 8
    });
  }
}

export function emitArrivalBurst(x, y, paletteBias) {
  for (let i = 0; i < 22; i += 1) {
    if (dust.length >= MAX_DUST) dust.shift();
    const ang = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const spd = 18 + Math.random() * 58;
    const rgb =
      Math.random() < 0.6
        ? DUST_RGB[paletteBias % DUST_RGB.length]
        : DUST_RGB[Math.floor(Math.random() * DUST_RGB.length)];
    dust.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r: 0.6 + Math.random() * 1.1,
      rgb,
      life: 1,
      decay: 0.72 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      twinkle: 7 + Math.random() * 8
    });
  }
}

// Launch the first born star across the sky
export function launchFirstBornStar(width, height) {
  const sx = width * 0.5;
  const sy = height * 0.47;
  freeComets.push({
    sx,
    sy,
    c1x: width * 0.42,
    c1y: height * 0.55,
    c2x: width * 0.72,
    c2y: height * 0.34,
    ex: width * 1.14,
    ey: -height * 0.12,
    x: sx,
    y: sy,
    elapsed: 0,
    duration: 2.15,
    baseCore: 3.6,
    initialBloom: 130,
    sprite: BLOOM_SPRITES.whiteBlue,
    tailRgb: [132, 242, 255],
    tailSecondaryRgb: [62, 148, 255],
    dustBias: 0,
    maxHistory: 48,
    seed: 1.4,
    history: [{ x: sx, y: sy, scale: 1.0 }]
  });
}

// Launch one guided star toward its target letter
export function spawnStarToLetter(monthIdx, targetPos, width, height, onArrive) {
  const theme = LETTER_STAR_THEMES[monthIdx % LETTER_STAR_THEMES.length];
  const sx = theme.startX * width;
  const sy = theme.startY * height;
  const cx = theme.ctrlX * width;
  const cy = theme.ctrlY * height;

  letterStars.push({
    sx,
    sy,
    cx,
    cy,
    tx: targetPos.x,
    ty: targetPos.y,
    x: sx,
    y: sy,
    elapsed: 0,
    duration: 1.45,
    sprite: theme.sprite,
    tailRgb: theme.rgb,
    tailSecondaryRgb: theme.sec,
    dustBias: theme.bias,
    isFinal: monthIdx === 5,
    onArrive,
    history: [{ x: sx, y: sy, scale: 0.35 }]
  });
}

export function updateAndDrawDust(ctx, time, dt) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (let i = dust.length - 1; i >= 0; i -= 1) {
    const p = dust[i];
    p.life -= p.decay * dt;
    if (p.life <= 0) {
      dust.splice(i, 1);
      continue;
    }

    const curlX = Math.sin(time * 2.4 + p.y * 0.022 + p.phase) * 9;
    const curlY = Math.cos(time * 2.0 + p.x * 0.022 + p.phase) * 6;

    p.x += (p.vx + curlX) * dt;
    p.y += (p.vy + curlY) * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;

    const spark = 0.45 + 0.55 * Math.sin(time * p.twinkle + p.phase);
    const alpha = Math.pow(p.life, 1.35) * spark * 0.92;
    if (alpha <= 0.02) continue;

    const r = p.r * (0.45 + 0.55 * p.life);
    ctx.fillStyle = `rgba(${p.rgb[0]}, ${p.rgb[1]}, ${p.rgb[2]}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawTaperedRibbon(ctx, history, tailRgb, tailSecondaryRgb, baseCore, alpha, time, seed) {
  const len = history.length;
  if (len < 3) return;

  for (let k = 1; k < len; k += 1) {
    const t = k / (len - 1);
    const p0 = history[k - 1];
    const p1 = history[k];

    const r = Math.round(tailSecondaryRgb[0] + (tailRgb[0] - tailSecondaryRgb[0]) * t);
    const g = Math.round(tailSecondaryRgb[1] + (tailRgb[1] - tailSecondaryRgb[1]) * t);
    const b = Math.round(tailSecondaryRgb[2] + (tailRgb[2] - tailSecondaryRgb[2]) * t);

    const segScale = Math.min(3.4, p1.scale);
    const wobble = Math.sin(t * 14 - time * 10 + seed) * (1 - t) * 1.6 * segScale;

    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(Math.pow(t, 2.0) * alpha * 0.42).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.5, baseCore * segScale * (0.35 + Math.pow(t, 1.5) * 1.9));
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p0.x + wobble * 0.5, p0.y);
    ctx.lineTo(p1.x + wobble, p1.y);
    ctx.stroke();

    if (t > 0.42) {
      const innerT = (t - 0.42) / 0.58;
      ctx.strokeStyle = `rgba(242, 252, 255, ${(Math.pow(innerT, 1.8) * alpha * 0.86).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.5, baseCore * segScale * Math.pow(innerT, 1.4) * 0.72);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }
}

// Update and render flyby comets and guided letter stars
export function updateAndDrawFlybyComets(ctx, width, height, time, dt) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (let i = freeComets.length - 1; i >= 0; i -= 1) {
    const c = freeComets[i];
    c.elapsed += dt;
    const rawT = Math.min(1, c.elapsed / c.duration);
    const t = Math.pow(rawT, 1.85);
    const inv = 1 - t;

    const nextX =
      inv * inv * inv * c.sx +
      3 * inv * inv * t * c.c1x +
      3 * inv * t * t * c.c2x +
      t * t * t * c.ex;
    const nextY =
      inv * inv * inv * c.sy +
      3 * inv * inv * t * c.c1y +
      3 * inv * t * t * c.c2y +
      t * t * t * c.ey;

    const screenVx = (nextX - c.x) / Math.max(dt, 0.004);
    const screenVy = (nextY - c.y) / Math.max(dt, 0.004);
    c.x = nextX;
    c.y = nextY;

    const travelScale = 1.0 + Math.sin(rawT * Math.PI) * 0.42;
    c.history.push({ x: c.x, y: c.y, scale: travelScale });
    if (c.history.length > c.maxHistory) c.history.shift();

    if (rawT > 0.04 && rawT < 0.94) {
      emitMicroDust(c.x, c.y, screenVx, screenVy, 3.4 * travelScale, 3, c.dustBias);
    }

    const fadeOut = rawT > 0.78 ? Math.max(0, 1 - (rawT - 0.78) / 0.22) : 1;
    const alpha = fadeOut;

    if (c.history.length >= 3) {
      drawTaperedRibbon(ctx, c.history, c.tailRgb, c.tailSecondaryRgb, c.baseCore, alpha, time, c.seed);
    }

    const pulse = 0.94 + 0.06 * Math.sin(time * 8);
    const bloom = c.initialBloom * (1.0 - rawT * 0.22) * pulse;
    ctx.globalAlpha = alpha;
    ctx.drawImage(c.sprite, c.x - bloom * 0.5, c.y - bloom * 0.5, bloom, bloom);

    const flareFade = Math.max(0, 1 - rawT / 0.48) * alpha;
    if (flareFade > 0.01) {
      const flareW = Math.min(width * 0.22, bloom * 2.15) * (0.4 + 0.6 * flareFade);
      const fGrad = ctx.createLinearGradient(c.x - flareW, c.y, c.x + flareW, c.y);
      fGrad.addColorStop(0, "rgba(40, 150, 255, 0)");
      fGrad.addColorStop(0.34, `rgba(96, 224, 255, ${(flareFade * 0.36).toFixed(3)})`);
      fGrad.addColorStop(0.5, `rgba(242, 252, 255, ${(flareFade * 0.88).toFixed(3)})`);
      fGrad.addColorStop(0.66, `rgba(96, 224, 255, ${(flareFade * 0.36).toFixed(3)})`);
      fGrad.addColorStop(1, "rgba(40, 150, 255, 0)");
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, flareW, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (rawT >= 1) {
      freeComets.splice(i, 1);
    }
  }

  for (let i = letterStars.length - 1; i >= 0; i -= 1) {
    const s = letterStars[i];
    s.elapsed += dt;
    const rawT = Math.min(1, s.elapsed / s.duration);
    const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

    const inv = 1 - t;
    const nextX = inv * inv * s.sx + 2 * inv * t * s.cx + t * t * s.tx;
    const nextY = inv * inv * s.sy + 2 * inv * t * s.cy + t * t * s.ty;

    const vx = (nextX - s.x) / Math.max(dt, 0.004);
    const vy = (nextY - s.y) / Math.max(dt, 0.004);
    s.x = nextX;
    s.y = nextY;

    const growthScale = 0.32 + Math.pow(t, 0.85) * (s.isFinal ? 1.55 : 1.2);
    s.history.push({ x: s.x, y: s.y, scale: growthScale });
    if (s.history.length > 36) s.history.shift();

    emitMicroDust(s.x, s.y, vx, vy, 3.2 * growthScale, Math.max(3, Math.round(5 * growthScale)), s.dustBias);

    const alpha = Math.min(1, rawT / 0.15);
    drawTaperedRibbon(ctx, s.history, s.tailRgb, s.tailSecondaryRgb, 3.4, alpha, time, i * 1.7);

    const bloom = (s.isFinal ? 92 : 70) * growthScale;
    ctx.globalAlpha = alpha;
    ctx.drawImage(s.sprite, s.x - bloom * 0.5, s.y - bloom * 0.5, bloom, bloom);

    if (rawT >= 1) {
      emitArrivalBurst(s.tx, s.ty, s.dustBias);
      if (s.onArrive) s.onArrive();
      letterStars.splice(i, 1);
    }
  }

  ctx.restore();
}
