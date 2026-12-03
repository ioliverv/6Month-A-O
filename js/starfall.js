import { BLOOM_SPRITES } from "./sprites.js";
import { drawTaperedRibbon, emitMicroDust, emitArrivalBurst } from "./stars3d.js";

const FALLING_THEMES = [
  { sprite: BLOOM_SPRITES.whiteBlue, rgb: [188, 240, 255], sec: [64, 158, 255], bias: 0 },
  { sprite: BLOOM_SPRITES.cyan,      rgb: [96, 232, 255],  sec: [38, 128, 248], bias: 0 },
  { sprite: BLOOM_SPRITES.mint,      rgb: [108, 250, 232], sec: [44, 174, 255], bias: 4 },
  { sprite: BLOOM_SPRITES.violet,    rgb: [192, 148, 255], sec: [78, 128, 255], bias: 3 },
  { sprite: BLOOM_SPRITES.whiteBlue, rgb: [216, 248, 255], sec: [92, 198, 255], bias: 1 }
];

const fallingStars = [];
const writerStars = [];
const frameTracers = [];
const wishStars = [];
const collapseStars = [];
const pointDroppers = [];
let starfallInitialized = false;

function resetFallingStar(s, width, height, initialStagger = false) {
  const layer = s.layer;
  const theme = FALLING_THEMES[Math.floor(Math.random() * FALLING_THEMES.length)];

  s.x = -width * 0.12 + Math.random() * (width * 1.2);
  s.y = initialStagger
    ? -40 - Math.random() * (height * 1.1)
    : -25 - Math.random() * (height * 0.28);

  const baseSpeed = layer === 0 ? 95 : layer === 1 ? 158 : 228;
  const speed = baseSpeed * (0.8 + Math.random() * 0.42);
  const angle = 0.14 + Math.random() * 0.22;

  s.vx = Math.sin(angle) * speed;
  s.vy = Math.cos(angle) * speed;
  s.ax = (Math.random() - 0.35) * (layer === 2 ? 32 : 18);
  s.swayAmp = layer === 0 ? 10 : layer === 1 ? 18 : 26;
  s.swayFreq = 1.2 + Math.random() * 1.1;

  s.scale = layer === 0 ? 0.30 : layer === 1 ? 0.50 : 0.76;
  s.baseCore = layer === 0 ? 1.35 : layer === 1 ? 1.85 : 2.35;
  s.baseBloom = layer === 0 ? 16 : layer === 1 ? 28 : 42;
  s.alphaBase = layer === 0 ? 0.34 : layer === 1 ? 0.50 : 0.66;
  s.maxHistory = layer === 0 ? 12 : layer === 1 ? 18 : 22;

  s.sprite = theme.sprite;
  s.tailRgb = theme.rgb;
  s.tailSecondaryRgb = theme.sec;
  s.dustBias = theme.bias;
  s.seed = Math.random() * 20;
  s.dustTimer = 0;
  s.history = [];
}

function ensureFallingStars(width, height) {
  if (starfallInitialized || !width || !height) return;
  starfallInitialized = true;
  const counts = [24, 16, 8];
  counts.forEach((count, layer) => {
    for (let i = 0; i < count; i += 1) {
      const s = { layer };
      resetFallingStar(s, width, height, true);
      fallingStars.push(s);
    }
  });
}

// Update and render background falling stars
export function updateAndDrawFallingStars(ctx, width, height, starfallAlpha, time, dt) {
  if (starfallAlpha <= 0.005) return;
  ensureFallingStars(width, height);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < fallingStars.length; i += 1) {
    const s = fallingStars[i];

    s.vx += s.ax * dt;
    const swayVx = Math.cos(time * s.swayFreq + s.seed) * s.swayAmp;
    const stepVx = s.vx + swayVx;
    s.x += stepVx * dt;
    s.y += s.vy * dt;

    if (s.y > height + 130 || s.x > width + 180 || s.x < -180) {
      resetFallingStar(s, width, height, false);
      continue;
    }

    if (s.y > -70) {
      s.history.push({ x: s.x, y: s.y, scale: s.scale });
      if (s.history.length > s.maxHistory) s.history.shift();
    }

    if (s.y < -40 || s.history.length < 3) continue;

    if (s.layer >= 1 && s.y > 0 && s.y < height && starfallAlpha > 0.25) {
      s.dustTimer += dt;
      const emitInterval = s.layer === 2 ? 0.022 : 0.045;
      if (s.dustTimer >= emitInterval) {
        s.dustTimer = 0;
        emitMicroDust(s.x, s.y, stepVx, s.vy, 2.2 * s.scale, s.layer === 2 ? 2 : 1, s.dustBias);
      }
    }

    const fadeIn = Math.max(0, Math.min(1, (s.y + 40) / 110));
    const fadeOut = Math.max(0, Math.min(1, (height + 90 - s.y) / 160));
    const alpha = starfallAlpha * s.alphaBase * fadeIn * fadeOut;
    if (alpha <= 0.015) continue;

    drawTaperedRibbon(
      ctx,
      s.history,
      s.tailRgb,
      s.tailSecondaryRgb,
      s.baseCore,
      alpha,
      time,
      s.seed
    );

    const bloom = s.baseBloom * (0.93 + 0.07 * Math.sin(time * 8 + s.seed));
    ctx.globalAlpha = alpha;
    ctx.drawImage(s.sprite, s.x - bloom * 0.5, s.y - bloom * 0.5, bloom, bloom);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

// Launch a starlight writer to reveal a text element
export function spawnStarlightWriter(getRect, options, onWriteProgress, onDone) {
  const {
    duration = 1.9,
    sprite = BLOOM_SPRITES.whiteBlue,
    tailRgb = [126, 240, 255],
    tailSecondaryRgb = [62, 152, 255],
    bloomSize = 54,
    dustBias = 0
  } = options || {};

  writerStars.push({
    getRect,
    elapsed: 0,
    duration,
    sprite,
    tailRgb,
    tailSecondaryRgb,
    bloomSize,
    dustBias,
    onWriteProgress,
    onDone,
    completedWrite: false,
    prevX: 0,
    prevY: 0,
    seed: Math.random() * 10,
    history: []
  });
}

function drawHeroStarHead(ctx, x, y, bloom, sprite, alpha, rayRgb = [255, 240, 196]) {
  if (alpha <= 0.01 || bloom <= 1) return;
  ctx.globalAlpha = alpha;
  ctx.drawImage(sprite, x - bloom * 0.5, y - bloom * 0.5, bloom, bloom);
  ctx.drawImage(BLOOM_SPRITES.whiteBlue, x - bloom * 0.34, y - bloom * 0.34, bloom * 0.68, bloom * 0.68);

  const arm = bloom * 0.52;
  const hGrad = ctx.createLinearGradient(x - arm, y, x + arm, y);
  hGrad.addColorStop(0.0, `rgba(${rayRgb[0]}, ${rayRgb[1]}, ${rayRgb[2]}, 0)`);
  hGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`);
  hGrad.addColorStop(1.0, `rgba(${rayRgb[0]}, ${rayRgb[1]}, ${rayRgb[2]}, 0)`);
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.ellipse(x, y, arm, Math.max(1.2, bloom * 0.032), 0, 0, Math.PI * 2);
  ctx.fill();

  const vArm = arm * 0.78;
  const vGrad = ctx.createLinearGradient(x, y - vArm, x, y + vArm);
  vGrad.addColorStop(0.0, `rgba(${rayRgb[0]}, ${rayRgb[1]}, ${rayRgb[2]}, 0)`);
  vGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(3)})`);
  vGrad.addColorStop(1.0, `rgba(${rayRgb[0]}, ${rayRgb[1]}, ${rayRgb[2]}, 0)`);
  ctx.fillStyle = vGrad;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(1.1, bloom * 0.028), vArm, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
}

// Spawn falling stars that assemble a card frame
export function spawnCardFrameStars(getRect, onFillProgress, onComplete, theme = "cyan") {
  const isGold = theme === "gold";
  const pal = isGold
    ? [
        { sprite: BLOOM_SPRITES.coral,   rgb: [255, 232, 156], sec: [242, 174, 78] },
        { sprite: BLOOM_SPRITES.coral,   rgb: [255, 242, 192], sec: [236, 188, 96] },
        { sprite: BLOOM_SPRITES.magenta, rgb: [255, 214, 168], sec: [244, 146, 128] }
      ]
    : [
        { sprite: BLOOM_SPRITES.coral,   rgb: [255, 234, 164], sec: [248, 178, 92] },
        { sprite: BLOOM_SPRITES.magenta, rgb: [255, 194, 236], sec: [198, 124, 255] },
        { sprite: BLOOM_SPRITES.coral,   rgb: [255, 242, 198], sec: [242, 192, 108] }
      ];

  const coords = [
    { kind: "corner", cornerIdx: 0, nx: 0.0, ny: 0.0, delay: 0.00, dur: 0.88 },
    { kind: "corner", cornerIdx: 1, nx: 1.0, ny: 0.0, delay: 0.22, dur: 0.88 },
    { kind: "corner", cornerIdx: 2, nx: 1.0, ny: 1.0, delay: 0.44, dur: 0.92 },
    { kind: "corner", cornerIdx: 3, nx: 0.0, ny: 1.0, delay: 0.66, dur: 0.92 },
    { kind: "fill", nx: 0.24, ny: 0.34, delay: 0.84, dur: 0.86 },
    { kind: "fill", nx: 0.74, ny: 0.32, delay: 1.02, dur: 0.86 },
    { kind: "fill", nx: 0.50, ny: 0.52, delay: 1.20, dur: 0.86 },
    { kind: "fill", nx: 0.20, ny: 0.72, delay: 1.38, dur: 0.86 },
    { kind: "fill", nx: 0.80, ny: 0.72, delay: 1.56, dur: 0.86 },
    { kind: "fill", nx: 0.42, ny: 0.76, delay: 1.74, dur: 0.86 },
    { kind: "fill", nx: 0.62, ny: 0.24, delay: 1.92, dur: 0.86 },
    { kind: "medallion", nx: 0.50, ny: 0.0, delay: 2.14, dur: 0.92 }
  ];

  const builders = coords.map((sp, idx) => {
    const p = pal[idx % pal.length];
    return {
      ...sp,
      sprite: p.sprite,
      rgb: p.rgb,
      sec: p.sec,
      arrived: false,
      impactAge: 0,
      prevX: 0,
      prevY: 0,
      seed: idx * 2.1 + Math.random() * 4,
      driftOffset: 80 + (idx % 4) * 32 + Math.random() * 24,
      history: []
    };
  });

  frameTracers.push({
    getRect,
    onFillProgress,
    onComplete,
    isGold,
    elapsed: 0,
    totalDuration: 3.75,
    sealed: false,
    builders,
    cornerLit: [0, 0, 0, 0],
    fillHits: 0
  });
}

// Collapse a card or stage rect into a star that launches skyward
export function collapseRectIntoStar(rect, theme = "cyan", onLaunched = null) {
  if (!rect || rect.width <= 0) {
    if (onLaunched) onLaunched();
    return;
  }

  const isGold = theme === "gold";
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const motes = [];

  for (let i = 0; i < 62; i += 1) {
    const onEdge = i < 36;
    let px;
    let py;
    if (onEdge) {
      const side = i % 4;
      const u = Math.random();
      if (side === 0) {
        px = rect.left + u * rect.width;
        py = rect.top;
      } else if (side === 1) {
        px = rect.right;
        py = rect.top + u * rect.height;
      } else if (side === 2) {
        px = rect.left + u * rect.width;
        py = rect.bottom;
      } else {
        px = rect.left;
        py = rect.top + u * rect.height;
      }
    } else {
      px = rect.left + Math.random() * rect.width;
      py = rect.top + Math.random() * rect.height;
    }

    const dx = px - cx;
    const dy = py - cy;
    motes.push({
      angle: Math.atan2(dy, dx),
      dist: Math.hypot(dx, dy),
      turns: (i % 2 === 0 ? 1 : -1) * (1.2 + Math.random() * 0.9),
      r: 0.9 + Math.random() * 1.4,
      rgb: isGold
        ? i % 2 === 0
          ? [255, 232, 168]
          : [255, 206, 118]
        : i % 2 === 0
          ? [148, 244, 255]
          : [112, 224, 255],
      phase: Math.random() * Math.PI * 2
    });
  }

  collapseStars.push({
    cx,
    cy,
    x: cx,
    y: cy,
    motes,
    isGold,
    onLaunched,
    launched: false,
    elapsed: 0,
    compressDur: 1.18,
    flightDur: 2.05,
    rippleAge: 0,
    dirSign: Math.random() > 0.5 ? 1 : -1,
    seed: Math.random() * 10,
    history: []
  });
}

// Spawn individual falling stars targeting constellation coordinates
export function spawnDroppingStarsToTargets(getTargets, onEachLanded, options = {}) {
  const { baseDelay = 0.15, stagger = 0.3, dur = 0.68, theme = "cyan", onAllLanded = null } = options;
  const targets = getTargets ? getTargets() : [];
  if (targets.length === 0) {
    if (onAllLanded) onAllLanded();
    return;
  }

  let landedCount = 0;
  const total = targets.length;

  targets.forEach((_, idx) => {
    pointDroppers.push({
      idx,
      getTargets,
      onEachLanded: (i) => {
        if (onEachLanded) onEachLanded(i);
        landedCount += 1;
        if (landedCount === total && onAllLanded) {
          onAllLanded();
        }
      },
      isGold: theme === "gold",
      elapsed: 0,
      delay: baseDelay + idx * stagger,
      dur,
      landed: false,
      impactAge: 0,
      prevX: 0,
      prevY: 0,
      driftOffset: 85 + (idx % 3) * 35,
      seed: idx * 2.4 + Math.random() * 3,
      history: []
    });
  });
}

function drawGlowingEdgeSegment(ctx, x1, y1, x2, y2, progress, alpha, isGold = false) {
  if (progress <= 0.005 || alpha <= 0.005) return;
  const ex = x1 + (x2 - x1) * progress;
  const ey = y1 + (y2 - y1) * progress;

  ctx.lineCap = "round";
  ctx.strokeStyle = isGold
    ? `rgba(244, 208, 132, ${(alpha * 0.36).toFixed(3)})`
    : `rgba(98, 224, 255, ${(alpha * 0.35).toFixed(3)})`;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.strokeStyle = isGold
    ? `rgba(255, 244, 208, ${(alpha * 0.94).toFixed(3)})`
    : `rgba(226, 250, 255, ${(alpha * 0.92).toFixed(3)})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(ex, ey);
  ctx.stroke();
}

// Launch shooting star arcs for the finale wish
export function launchWishShootingStar(width, height, originX = null, originY = null) {
  const hasOrigin = Number.isFinite(originX) && Number.isFinite(originY);
  const dir = Math.random() > 0.42 ? 1 : -1;

  if (hasOrigin) {
    wishStars.push({
      sx: originX,
      sy: originY,
      c1x: originX - dir * width * 0.12,
      c1y: originY - height * 0.28,
      c2x: originX + dir * width * 0.28,
      c2y: Math.max(height * 0.08, originY - height * 0.56),
      ex: dir > 0 ? width * 1.1 : -width * 0.1,
      ey: height * 0.12,
      x: originX,
      y: originY,
      originX,
      originY,
      rippleAge: 0,
      hasRipple: true,
      isCyan: false,
      elapsed: 0,
      delay: 0,
      duration: 2.15,
      seed: Math.random() * 12,
      history: []
    });

    wishStars.push({
      sx: dir > 0 ? -width * 0.06 : width * 1.06,
      sy: height * 0.34,
      c1x: width * (dir > 0 ? 0.32 : 0.68),
      c1y: height * 0.12,
      c2x: width * (dir > 0 ? 0.72 : 0.28),
      c2y: height * 0.16,
      ex: dir > 0 ? width * 1.1 : -width * 0.1,
      ey: height * 0.28,
      x: dir > 0 ? -width * 0.06 : width * 1.06,
      y: height * 0.34,
      originX: 0,
      originY: 0,
      rippleAge: 0,
      hasRipple: false,
      isCyan: true,
      elapsed: 0,
      delay: 0.22,
      duration: 2.25,
      seed: Math.random() * 12 + 4,
      history: []
    });
    return;
  }

  wishStars.push({
    sx: -width * 0.08,
    sy: height * 0.52,
    c1x: width * 0.3,
    c1y: height * 0.14,
    c2x: width * 0.7,
    c2y: height * 0.17,
    ex: width * 1.12,
    ey: height * 0.38,
    x: -width * 0.08,
    y: height * 0.52,
    originX: 0,
    originY: 0,
    rippleAge: 0,
    hasRipple: false,
    isCyan: false,
    elapsed: 0,
    delay: 0,
    duration: 2.25,
    seed: Math.random() * 12,
    history: []
  });
}

// Update and render active writer, frame, wish, collapse, and target stars
export function updateAndDrawWriterStars(ctx, width, height, time, dt) {
  if (
    writerStars.length === 0 &&
    frameTracers.length === 0 &&
    wishStars.length === 0 &&
    collapseStars.length === 0 &&
    pointDroppers.length === 0
  ) {
    return;
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (let i = writerStars.length - 1; i >= 0; i -= 1) {
    const w = writerStars[i];
    w.elapsed += dt;
    const u = Math.min(1, w.elapsed / w.duration);

    const rect = w.getRect ? w.getRect() : null;
    if (!rect || rect.width <= 0) {
      if (w.onWriteProgress) w.onWriteProgress(1);
      if (w.onDone) w.onDone();
      writerStars.splice(i, 1);
      continue;
    }

    const cy = rect.top + rect.height * 0.5;
    const leftX = rect.left - 8;
    const rightX = rect.right + 10;

    let x = leftX;
    let y = cy;
    let alpha = 1;

    if (u < 0.28) {
      const t = u / 0.28;
      const eased = 1 - Math.pow(1 - t, 2.2);
      const sx = Math.max(-40, leftX - 140);
      const sy = -30;
      const ctrlX = leftX - 42;
      const ctrlY = cy + 10;
      const inv = 1 - eased;
      x = inv * inv * sx + 2 * inv * eased * ctrlX + eased * eased * leftX;
      y = inv * inv * sy + 2 * inv * eased * ctrlY + eased * eased * cy;
      alpha = Math.min(1, t * 2.5);
    } else if (u < 0.78) {
      const t = (u - 0.28) / 0.5;
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      x = leftX + (rightX - leftX) * eased;
      y = cy + Math.sin(t * Math.PI * 2) * 1.6;
      if (w.onWriteProgress) w.onWriteProgress(eased);
    } else {
      if (!w.completedWrite) {
        w.completedWrite = true;
        if (w.onWriteProgress) w.onWriteProgress(1);
        if (w.onDone) w.onDone();
      }
      const t = (u - 0.78) / 0.22;
      const eased = t * t;
      const endX = Math.min(width + 70, rightX + 150);
      const endY = cy + 135;
      const ctrlX = rightX + 82;
      const ctrlY = cy + 20;
      const inv = 1 - eased;
      x = inv * inv * rightX + 2 * inv * eased * ctrlX + eased * eased * endX;
      y = inv * inv * cy + 2 * inv * eased * ctrlY + eased * eased * endY;
      alpha = Math.max(0, 1 - t);
    }

    const vx = w.history.length ? (x - w.prevX) / Math.max(dt, 0.004) : 120;
    const vy = w.history.length ? (y - w.prevY) / Math.max(dt, 0.004) : 20;
    w.prevX = x;
    w.prevY = y;

    if (u >= 0.22 && u <= 0.85) {
      emitMicroDust(x, y, vx, vy, 2.6, 2, w.dustBias);
    }

    w.history.push({ x, y, scale: 1.05 });
    if (w.history.length > 34) w.history.shift();

    drawTaperedRibbon(
      ctx,
      w.history,
      [255, 234, 164],
      [246, 174, 92],
      3.4,
      alpha,
      time,
      w.seed
    );

    const pulse = 0.93 + 0.07 * Math.sin(time * 10 + w.seed);
    const bloom = Math.max(76, w.bloomSize * 1.48) * pulse;
    drawHeroStarHead(ctx, x, y, bloom, BLOOM_SPRITES.coral, alpha, [255, 236, 178]);

    if (u >= 1) {
      if (!w.completedWrite) {
        if (w.onWriteProgress) w.onWriteProgress(1);
        if (w.onDone) w.onDone();
      }
      writerStars.splice(i, 1);
    }
  }

  for (let i = frameTracers.length - 1; i >= 0; i -= 1) {
    const f = frameTracers[i];
    f.elapsed += dt;

    const rect = f.getRect ? f.getRect() : null;
    if (!rect || rect.width <= 0) {
      if (f.onFillProgress) f.onFillProgress(1);
      if (f.onComplete) f.onComplete();
      frameTracers.splice(i, 1);
      continue;
    }

    const corners = [
      { x: rect.left, y: rect.top },
      { x: rect.right, y: rect.top },
      { x: rect.right, y: rect.bottom },
      { x: rect.left, y: rect.bottom }
    ];

    const frameFade = f.elapsed > 2.95 ? Math.max(0, 1 - (f.elapsed - 2.95) / 0.78) : 1;
    const dustColorBias = f.isGold ? 5 : 0;

    for (let bIdx = 0; bIdx < f.builders.length; bIdx += 1) {
      const b = f.builders[bIdx];
      const localTime = f.elapsed - b.delay;
      if (localTime < 0) continue;

      const tx = rect.left + b.nx * rect.width;
      const ty = rect.top + b.ny * rect.height;

      if (!b.arrived) {
        const rawT = Math.min(1, localTime / b.dur);
        const t = 1 - Math.pow(1 - rawT, 2.0);
        const sx = tx - b.driftOffset;
        const sy = -36 - (bIdx % 3) * 22;
        const ctrlX = sx + (tx - sx) * 0.42 + 18;
        const ctrlY = sy + (ty - sy) * 0.58;
        const inv = 1 - t;

        const x = inv * inv * sx + 2 * inv * t * ctrlX + t * t * tx;
        const y = inv * inv * sy + 2 * inv * t * ctrlY + t * t * ty;

        const vx = b.history.length ? (x - b.prevX) / Math.max(dt, 0.004) : 95;
        const vy = b.history.length ? (y - b.prevY) / Math.max(dt, 0.004) : 220;
        b.prevX = x;
        b.prevY = y;

        const scale = b.kind === "medallion" ? 1.18 : 0.95;
        b.history.push({ x, y, scale });
        if (b.history.length > 26) b.history.shift();

        if (y > -20) {
          emitMicroDust(x, y, vx, vy, 2.8 * scale, 2, 5);
        }

        const alpha = Math.min(1, rawT * 2.6);
        if (b.history.length >= 3) {
          drawTaperedRibbon(ctx, b.history, b.rgb, b.sec, b.kind === "medallion" ? 3.8 : 3.2, alpha, time, b.seed);
        }

        const bloom = (b.kind === "medallion" ? 96 : 74) * (0.93 + 0.07 * Math.sin(time * 10 + b.seed));
        drawHeroStarHead(ctx, x, y, bloom, b.sprite, alpha, [255, 238, 184]);

        if (rawT >= 1) {
          b.arrived = true;
          b.impactAge = 0;

          if (b.kind === "corner") {
            f.cornerLit[b.cornerIdx] = 0.001;
            emitArrivalBurst(tx, ty, dustColorBias);
          } else if (b.kind === "fill") {
            f.fillHits += 1;
            emitArrivalBurst(tx, ty, f.isGold ? 5 : bIdx % 2 === 0 ? 0 : 4);
            if (f.onFillProgress) {
              f.onFillProgress(Math.min(0.92, (f.fillHits / 7) * 0.92));
            }
          } else if (b.kind === "medallion") {
            emitArrivalBurst(tx, ty, dustColorBias);
            emitArrivalBurst(tx, ty, f.isGold ? 5 : 4);
            if (!f.sealed) {
              f.sealed = true;
              if (f.onFillProgress) f.onFillProgress(1);
              if (f.onComplete) f.onComplete();
            }
          }
        }
      } else {
        b.impactAge += dt;
        const flashLife = Math.max(0, 1 - b.impactAge / (b.kind === "medallion" ? 0.72 : 0.48));
        if (flashLife > 0.01) {
          const r = (b.kind === "medallion" ? 96 : 64) * (1.25 - flashLife * 0.45);
          ctx.globalAlpha = Math.pow(flashLife, 1.5) * 0.85;
          ctx.drawImage(b.sprite, tx - r * 0.5, ty - r * 0.5, r, r);
          ctx.globalAlpha = 1;
        }
      }
    }

    if (frameFade > 0.01) {
      const nodeSprite = f.isGold ? BLOOM_SPRITES.coral : BLOOM_SPRITES.whiteBlue;
      for (let c = 0; c < 4; c += 1) {
        if (f.cornerLit[c] > 0) {
          f.cornerLit[c] += dt;
          const p = Math.min(1, f.cornerLit[c] / 0.48);
          const easedP = 1 - Math.pow(1 - p, 2.2);
          const c0 = corners[c];
          const c1 = corners[(c + 1) % 4];
          drawGlowingEdgeSegment(ctx, c0.x, c0.y, c1.x, c1.y, easedP, frameFade, f.isGold);

          const nodeR = 26 * frameFade;
          ctx.globalAlpha = frameFade * 0.78;
          ctx.drawImage(nodeSprite, c0.x - nodeR * 0.5, c0.y - nodeR * 0.5, nodeR, nodeR);
          ctx.globalAlpha = 1;
        }
      }
    }

    if (f.elapsed >= f.totalDuration) {
      if (!f.sealed) {
        f.sealed = true;
        if (f.onFillProgress) f.onFillProgress(1);
        if (f.onComplete) f.onComplete();
      }
      frameTracers.splice(i, 1);
    }
  }

  for (let i = wishStars.length - 1; i >= 0; i -= 1) {
    const w = wishStars[i];
    w.elapsed += dt;
    const activeTime = w.elapsed - (w.delay || 0);
    if (activeTime < 0) continue;

    if (w.hasRipple && w.rippleAge < 0.9) {
      w.rippleAge += dt;
      const rp = Math.min(1, w.rippleAge / 0.9);
      const rad = 14 + (1 - Math.pow(1 - rp, 2.2)) * Math.min(width, height) * 0.14;
      ctx.strokeStyle = `rgba(255, 228, 152, ${(Math.pow(1 - rp, 1.8) * 0.52).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.7, 2.2 * (1 - rp));
      ctx.beginPath();
      ctx.arc(w.originX, w.originY, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    const rawT = Math.min(1, activeTime / w.duration);
    const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
    const inv = 1 - t;

    const nextX =
      inv * inv * inv * w.sx +
      3 * inv * inv * t * w.c1x +
      3 * inv * t * t * w.c2x +
      t * t * t * w.ex;
    const nextY =
      inv * inv * inv * w.sy +
      3 * inv * inv * t * w.c1y +
      3 * inv * t * t * w.c2y +
      t * t * t * w.ey;

    const vx = (nextX - w.x) / Math.max(dt, 0.004);
    const vy = (nextY - w.y) / Math.max(dt, 0.004);
    w.x = nextX;
    w.y = nextY;

    const scale = 1.04 + Math.sin(rawT * Math.PI) * 0.55;
    w.history.push({ x: w.x, y: w.y, scale });
    if (w.history.length > 48) w.history.shift();

    emitMicroDust(w.x, w.y, vx, vy, 4.2 * scale, 4, w.isCyan ? 0 : 5);

    const fade = Math.min(1, rawT / 0.08) * (rawT > 0.8 ? Math.max(0, 1 - (rawT - 0.8) / 0.2) : 1);
    const mainRgb = w.isCyan ? [154, 244, 255] : [255, 232, 154];
    const secRgb = w.isCyan ? [76, 178, 255] : [248, 174, 84];
    if (w.history.length >= 3) {
      drawTaperedRibbon(ctx, w.history, mainRgb, secRgb, 4.1, fade, time, w.seed);
    }

    const bloom = 108 * scale * (0.93 + 0.07 * Math.sin(time * 11 + w.seed));
    drawHeroStarHead(
      ctx,
      w.x,
      w.y,
      bloom,
      w.isCyan ? BLOOM_SPRITES.whiteBlue : BLOOM_SPRITES.coral,
      fade,
      w.isCyan ? [196, 248, 255] : [255, 240, 186]
    );

    if (rawT >= 1) {
      wishStars.splice(i, 1);
    }
  }

  for (let i = collapseStars.length - 1; i >= 0; i -= 1) {
    const cs = collapseStars[i];
    cs.elapsed += dt;
    const sprite = cs.isGold ? BLOOM_SPRITES.coral : BLOOM_SPRITES.whiteBlue;
    const tailRgb = cs.isGold ? [255, 224, 148] : [140, 242, 255];
    const tailSec = cs.isGold ? [232, 168, 78] : [62, 152, 255];
    const dustBias = cs.isGold ? 5 : 0;

    if (cs.elapsed < cs.compressDur) {
      const p = cs.elapsed / cs.compressDur;
      const eased = p * p * (3 - 2 * p);
      const absorb = Math.max(0, 1 - Math.pow(Math.max(0, (eased - 0.65) / 0.35), 1.8));

      if (absorb > 0.01) {
        for (let m = 0; m < cs.motes.length; m += 1) {
          const mt = cs.motes[m];
          const d = mt.dist * (1 - eased);
          const ang = mt.angle + mt.turns * Math.sin(eased * Math.PI * 0.8);
          const mx = cs.cx + Math.cos(ang) * d;
          const my = cs.cy + Math.sin(ang) * d;
          const a = absorb * (0.65 + 0.35 * Math.sin(time * 8 + mt.phase)) * 0.85;
          ctx.fillStyle = `rgba(${mt.rgb[0]}, ${mt.rgb[1]}, ${mt.rgb[2]}, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mx, my, mt.r * (1 + eased * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const coreP = Math.max(0, (p - 0.28) / 0.72);
      if (coreP > 0.01) {
        const bloom = (24 + coreP * 92) * (0.94 + 0.06 * Math.sin(time * 9));
        ctx.globalAlpha = Math.min(1, coreP * 1.1);
        ctx.drawImage(sprite, cs.cx - bloom * 0.5, cs.cy - bloom * 0.5, bloom, bloom);
        ctx.drawImage(BLOOM_SPRITES.whiteBlue, cs.cx - bloom * 0.3, cs.cy - bloom * 0.3, bloom * 0.6, bloom * 0.6);
        ctx.globalAlpha = 1;
      }
    } else {
      if (!cs.launched) {
        cs.launched = true;
        cs.history.push({ x: cs.cx, y: cs.cy, scale: 0.95 });
        if (cs.onLaunched) cs.onLaunched();
      }

      const ft = Math.min(1, (cs.elapsed - cs.compressDur) / cs.flightDur);
      const t = Math.pow(ft, 1.75);
      const inv = 1 - t;

      cs.rippleAge += dt;
      const rProg = Math.min(1, cs.rippleAge / 0.85);
      if (rProg < 0.99) {
        const rRad = 12 + (1 - Math.pow(1 - rProg, 2.2)) * Math.min(width, height) * 0.13;
        ctx.strokeStyle = cs.isGold
          ? `rgba(255, 224, 148, ${(Math.pow(1 - rProg, 1.8) * 0.45).toFixed(3)})`
          : `rgba(156, 238, 255, ${(Math.pow(1 - rProg, 1.8) * 0.45).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.6, 2.2 * (1 - rProg));
        ctx.beginPath();
        ctx.arc(cs.cx, cs.cy, rRad, 0, Math.PI * 2);
        ctx.stroke();
      }

      const ex = cs.dirSign > 0 ? width * 1.14 : -width * 0.14;
      const ey = -height * 0.12;
      const c1x = cs.cx - cs.dirSign * width * 0.08;
      const c1y = cs.cy + height * 0.08;
      const c2x = cs.cx + cs.dirSign * width * 0.26;
      const c2y = cs.cy - height * 0.22;

      const nextX = inv * inv * inv * cs.cx + 3 * inv * inv * t * c1x + 3 * inv * t * t * c2x + t * t * t * ex;
      const nextY = inv * inv * inv * cs.cy + 3 * inv * inv * t * c1y + 3 * inv * t * t * c2y + t * t * t * ey;
      const vx = (nextX - cs.x) / Math.max(dt, 0.004);
      const vy = (nextY - cs.y) / Math.max(dt, 0.004);
      cs.x = nextX;
      cs.y = nextY;

      const scale = 0.95 + Math.sin(ft * Math.PI) * 0.35;
      cs.history.push({ x: cs.x, y: cs.y, scale });
      if (cs.history.length > 42) cs.history.shift();

      if (ft > 0.04 && ft < 0.92) {
        emitMicroDust(cs.x, cs.y, vx, vy, 3.0 * scale, 3, dustBias);
      }

      const alpha = ft > 0.76 ? Math.max(0, 1 - (ft - 0.76) / 0.24) : 1;
      if (cs.history.length >= 3) {
        drawTaperedRibbon(ctx, cs.history, [255, 234, 166], [244, 168, 86], 4.0, alpha, time, cs.seed);
      }

      const bloom = 132 * (1 - ft * 0.22) * (0.94 + 0.06 * Math.sin(time * 9));
      drawHeroStarHead(ctx, cs.x, cs.y, bloom, BLOOM_SPRITES.coral, alpha, [255, 240, 188]);

      if (ft >= 1) {
        collapseStars.splice(i, 1);
      }
    }
  }

  for (let i = pointDroppers.length - 1; i >= 0; i -= 1) {
    const pd = pointDroppers[i];
    pd.elapsed += dt;
    const localTime = pd.elapsed - pd.delay;
    if (localTime < 0) continue;

    const list = pd.getTargets ? pd.getTargets() : [];
    const target = list[pd.idx];
    if (!target) {
      pointDroppers.splice(i, 1);
      continue;
    }

    if (!pd.landed) {
      const rawT = Math.min(1, localTime / pd.dur);
      const t = 1 - Math.pow(1 - rawT, 2.0);
      const sx = target.x - pd.driftOffset;
      const sy = -36;
      const ctrlX = sx + (target.x - sx) * 0.45 + 16;
      const ctrlY = sy + (target.y - sy) * 0.55;
      const inv = 1 - t;

      const x = inv * inv * sx + 2 * inv * t * ctrlX + t * t * target.x;
      const y = inv * inv * sy + 2 * inv * t * ctrlY + t * t * target.y;
      const vx = pd.history.length ? (x - pd.prevX) / Math.max(dt, 0.004) : 90;
      const vy = pd.history.length ? (y - pd.prevY) / Math.max(dt, 0.004) : 210;
      pd.prevX = x;
      pd.prevY = y;

      pd.history.push({ x, y, scale: 1.05 });
      if (pd.history.length > 26) pd.history.shift();

      if (y > -20) emitMicroDust(x, y, vx, vy, 2.8, 3, pd.isGold ? 5 : 2);

      const alpha = Math.min(1, rawT * 2.5);
      const rgb = pd.isGold ? [255, 234, 158] : [255, 184, 232];
      const sec = pd.isGold ? [242, 168, 76] : [188, 114, 255];
      const sprite = pd.isGold ? BLOOM_SPRITES.coral : BLOOM_SPRITES.magenta;
      const rayRgb = pd.isGold ? [255, 238, 182] : [255, 206, 240];
      if (pd.history.length >= 3) {
        drawTaperedRibbon(ctx, pd.history, rgb, sec, 3.4, alpha, time, pd.seed);
      }
      const bloom = 82 * (0.93 + 0.07 * Math.sin(time * 10 + pd.seed));
      drawHeroStarHead(ctx, x, y, bloom, sprite, alpha, rayRgb);

      if (rawT >= 1) {
        pd.landed = true;
        emitArrivalBurst(target.x, target.y, pd.isGold ? 5 : 0);
        if (pd.onEachLanded) pd.onEachLanded(pd.idx);
      }
    } else {
      pd.impactAge += dt;
      const life = Math.max(0, 1 - pd.impactAge / 0.42);
      if (life > 0.01) {
        const sprite = pd.isGold ? BLOOM_SPRITES.coral : BLOOM_SPRITES.whiteBlue;
        const r = 68 * (1.2 - life * 0.4);
        ctx.globalAlpha = Math.pow(life, 1.5) * 0.8;
        ctx.drawImage(sprite, target.x - r * 0.5, target.y - r * 0.5, r, r);
        ctx.globalAlpha = 1;
      } else {
        pointDroppers.splice(i, 1);
      }
    }
  }

  ctx.restore();
}
