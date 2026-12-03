function createSoftCircleSprite(r, g, b, innerAlpha, midAlpha, size = 64) {
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  const half = size * 0.5;

  const grad = octx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, `rgba(255, 255, 255, ${innerAlpha})`);
  grad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, ${midAlpha})`);
  grad.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, ${(midAlpha * 0.28).toFixed(3)})`);
  grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);

  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

function createBokehGlowSprite(r, g, b, size = 96) {
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  const half = size * 0.5;

  const grad = octx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, `rgba(255, 248, 224, 0.78)`);
  grad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.42)`);
  grad.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, 0.12)`);
  grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);

  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

const SNOW_SPRITE = createSoftCircleSprite(226, 246, 255, 0.92, 0.52, 48);
const GOLD_SPARK_SPRITE = createSoftCircleSprite(255, 214, 128, 0.96, 0.58, 48);
const BOKEH_SPRITES = [
  createBokehGlowSprite(255, 206, 118),
  createBokehGlowSprite(255, 228, 166),
  createBokehGlowSprite(255, 176, 102)
];

const snowflakes = Array.from({ length: 68 }, (_, i) => {
  const layer = i < 34 ? 0 : i < 56 ? 1 : 2;
  return {
    layer,
    x: Math.random(),
    y: Math.random(),
    vy: layer === 0 ? 15 + Math.random() * 11 : layer === 1 ? 26 + Math.random() * 15 : 38 + Math.random() * 18,
    driftX: (Math.random() - 0.35) * (layer === 2 ? 16 : 9),
    swayAmp: layer === 0 ? 8 + Math.random() * 8 : layer === 1 ? 14 + Math.random() * 12 : 20 + Math.random() * 16,
    swayFreq: 0.45 + Math.random() * 0.65,
    phase: Math.random() * Math.PI * 2,
    size: layer === 0 ? 2.8 + Math.random() * 2.0 : layer === 1 ? 5.2 + Math.random() * 3.0 : 8.8 + Math.random() * 4.5,
    alpha: layer === 0 ? 0.24 + Math.random() * 0.16 : layer === 1 ? 0.34 + Math.random() * 0.18 : 0.28 + Math.random() * 0.18
  };
});

const bottomBokehLights = Array.from({ length: 18 }, (_, i) => ({
  x: (i + 0.3 + Math.random() * 0.5) / 18,
  y: 0.90 + Math.random() * 0.10,
  swayAmpX: 0.008 + Math.random() * 0.012,
  swayAmpY: 0.006 + Math.random() * 0.009,
  swayFreq: 0.25 + Math.random() * 0.35,
  pulseSpeed: 0.65 + Math.random() * 1.05,
  phase: Math.random() * Math.PI * 2,
  size: 28 + (i % 4) * 16 + Math.random() * 14,
  baseAlpha: 0.16 + Math.random() * 0.18,
  sprite: BOKEH_SPRITES[i % BOKEH_SPRITES.length]
}));

const warmGoldSparks = Array.from({ length: 20 }, (_, i) => ({
  x: Math.random(),
  y: 0.12 + Math.random() * 0.85,
  vx: (Math.random() - 0.5) * 0.007,
  vy: -0.0025 - Math.random() * 0.0045,
  swayAmpX: 0.006 + Math.random() * 0.009,
  swayFreq: 0.4 + Math.random() * 0.5,
  pulseSpeed: 1.1 + Math.random() * 1.5,
  phase: Math.random() * Math.PI * 2,
  size: 5.5 + (i % 3) * 2.8,
  hasCross: i % 2 === 0
}));

// Update and render winter snow, bokeh, and warm gold sparks
export function updateAndDrawChristmasAtmosphere(ctx, width, height, alphaGlobal, time, dt, auroraAlpha = 0) {
  if (alphaGlobal <= 0.005 || !width || !height) return;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < bottomBokehLights.length; i += 1) {
    const b = bottomBokehLights[i];
    const px = (b.x + Math.sin(time * b.swayFreq + b.phase) * b.swayAmpX) * width;
    const py = (b.y + Math.cos(time * b.swayFreq * 0.8 + b.phase) * b.swayAmpY) * height;
    const breath = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * b.pulseSpeed + b.phase));
    const a = alphaGlobal * b.baseAlpha * breath;
    if (a <= 0.01) continue;

    const r = b.size * (0.9 + 0.18 * breath);
    ctx.globalAlpha = a;
    ctx.drawImage(b.sprite, px - r * 0.5, py - r * 0.5, r, r);
  }

  for (let i = 0; i < warmGoldSparks.length; i += 1) {
    const g = warmGoldSparks[i];
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    if (g.y < -0.04) {
      g.y = 1.04;
      g.x = Math.random();
    }
    if (g.x < -0.04) g.x = 1.04;
    if (g.x > 1.04) g.x = -0.04;

    const px = g.x * width + Math.sin(time * g.swayFreq + g.phase) * (g.swayAmpX * width);
    const py = g.y * height;

    const inAurora = auroraAlpha > 0.01 ? Math.max(0, 1 - Math.pow((g.y - 0.47) / 0.2, 2)) : 0;
    const damp = 1 - inAurora * auroraAlpha * 0.55;

    const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(time * g.pulseSpeed + g.phase), 1.8);
    const a = alphaGlobal * pulse * 0.48 * damp;
    if (a <= 0.015) continue;

    const sz = g.size * (0.85 + 0.25 * pulse);
    ctx.globalAlpha = a;
    ctx.drawImage(GOLD_SPARK_SPRITE, px - sz * 0.5, py - sz * 0.5, sz, sz);

    if (g.hasCross && pulse > 0.62) {
      const sp = sz * 0.58;
      ctx.globalAlpha = 1;
      ctx.strokeStyle = `rgba(255, 240, 198, ${(a * (pulse - 0.62) * 1.5).toFixed(3)})`;
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(px - sp, py);
      ctx.lineTo(px + sp, py);
      ctx.moveTo(px, py - sp);
      ctx.lineTo(px, py + sp);
      ctx.stroke();
    }
  }

  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < snowflakes.length; i += 1) {
    const f = snowflakes[i];
    f.y += (f.vy * dt) / height;
    f.x += ((f.driftX + Math.sin(time * f.swayFreq + f.phase) * f.swayAmp) * dt) / width;

    if (f.y > 1.04) {
      f.y = -0.04;
      f.x = Math.random();
    }
    if (f.x < -0.04) f.x = 1.04;
    if (f.x > 1.04) f.x = -0.04;

    const px = f.x * width;
    const py = f.y * height;

    const inAurora = auroraAlpha > 0.01 ? Math.max(0, 1 - Math.pow((f.y - 0.47) / 0.22, 2)) : 0;
    const damp = 1 - inAurora * auroraAlpha * 0.35;
    const twinkle = 0.8 + 0.2 * Math.sin(time * 2.2 + f.phase);
    const a = alphaGlobal * f.alpha * twinkle * damp;
    if (a <= 0.015) continue;

    ctx.globalAlpha = a;
    ctx.drawImage(SNOW_SPRITE, px - f.size * 0.5, py - f.size * 0.5, f.size, f.size);
  }

  ctx.restore();
}
