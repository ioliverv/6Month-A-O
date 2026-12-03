const FIREFLY_COLORS = [
  [255, 240, 196],
  [168, 248, 232],
  [172, 228, 255],
  [226, 198, 255]
];

const distantStars = Array.from({ length: 140 }, (_, i) => {
  const tier = i % 10;
  return {
    x: Math.random(),
    y: Math.random(),
    r: tier === 0 ? 1.05 : tier < 4 ? 0.72 : 0.45 + Math.random() * 0.25,
    baseAlpha: tier === 0 ? 0.44 : tier < 4 ? 0.30 : 0.16 + Math.random() * 0.14,
    twinkleSpeed: 0.75 + Math.random() * 1.9,
    phase: Math.random() * Math.PI * 2,
    rgb:
      i % 7 === 0
        ? [255, 242, 214]
        : i % 4 === 0
          ? [186, 226, 255]
          : i % 9 === 0
            ? [214, 246, 238]
            : [238, 246, 255],
    hasTinySpark: tier === 0
  };
});

const fireflies = Array.from({ length: 26 }, (_, i) => ({
  x: Math.random(),
  y: Math.random(),
  vx: (Math.random() - 0.5) * 0.008,
  vy: -0.0022 - Math.random() * 0.005,
  swayAmpX: 0.005 + Math.random() * 0.009,
  swayAmpY: 0.003 + Math.random() * 0.006,
  swayFreq: 0.35 + Math.random() * 0.55,
  pulseSpeed: 0.95 + Math.random() * 1.35,
  phase: Math.random() * Math.PI * 2,
  size: 0.72 + (i % 3) * 0.22,
  rgb: FIREFLY_COLORS[i % FIREFLY_COLORS.length],
  hasGleam: i % 3 === 0
}));

// Dampen particle brightness over the aurora band
function getAuroraVeilDamp(ny, auroraAlpha) {
  if (auroraAlpha <= 0.01) return 1;
  const distFromBand = Math.abs(ny - 0.44) / 0.19;
  const inBand = Math.max(0, 1 - distFromBand * distFromBand);
  return 1 - inBand * auroraAlpha * 0.65;
}

// Update and render distant stars and floating fireflies
export function updateAndDrawStarFireflies(ctx, width, height, globalAlpha, time, dt, auroraAlpha = 0) {
  if (globalAlpha <= 0.005) return;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < distantStars.length; i += 1) {
    const s = distantStars[i];
    const tw = 0.48 + 0.52 * Math.sin(time * s.twinkleSpeed + s.phase);
    const damp = getAuroraVeilDamp(s.y, auroraAlpha);
    const alpha = globalAlpha * s.baseAlpha * tw * damp;
    if (alpha <= 0.015) continue;

    const px = s.x * width;
    const py = s.y * height;

    ctx.fillStyle = `rgba(${s.rgb[0]}, ${s.rgb[1]}, ${s.rgb[2]}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(px, py, s.r, 0, Math.PI * 2);
    ctx.fill();

    if (s.hasTinySpark && tw > 0.72) {
      const sp = s.r * 2.4;
      const gA = alpha * (tw - 0.72) * 1.4;
      ctx.strokeStyle = `rgba(240, 248, 255, ${gA.toFixed(3)})`;
      ctx.lineWidth = 0.48;
      ctx.beginPath();
      ctx.moveTo(px - sp, py);
      ctx.lineTo(px + sp, py);
      ctx.moveTo(px, py - sp);
      ctx.lineTo(px, py + sp);
      ctx.stroke();
    }
  }

  for (let i = 0; i < fireflies.length; i += 1) {
    const f = fireflies[i];
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.y < -0.04) {
      f.y = 1.04;
      f.x = Math.random();
    }
    if (f.x < -0.04) f.x = 1.04;
    if (f.x > 1.04) f.x = -0.04;

    const px = f.x * width + Math.sin(time * f.swayFreq + f.phase) * (f.swayAmpX * width);
    const py = f.y * height + Math.cos(time * f.swayFreq * 0.8 + f.phase) * (f.swayAmpY * height);
    const ny = py / Math.max(1, height);

    const pulse = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(time * f.pulseSpeed + f.phase), 1.9);
    const damp = getAuroraVeilDamp(ny, auroraAlpha);
    const alpha = globalAlpha * pulse * 0.42 * damp;
    if (alpha <= 0.015) continue;

    const r = f.size * (0.85 + 0.2 * pulse);
    const haloR = r * 2.9;

    const grad = ctx.createRadialGradient(px, py, 0, px, py, haloR);
    grad.addColorStop(0.0, `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(3)})`);
    grad.addColorStop(0.32, `rgba(${f.rgb[0]}, ${f.rgb[1]}, ${f.rgb[2]}, ${(alpha * 0.4).toFixed(3)})`);
    grad.addColorStop(1.0, `rgba(${f.rgb[0]}, ${f.rgb[1]}, ${f.rgb[2]}, 0)`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, haloR, 0, Math.PI * 2);
    ctx.fill();

    if (f.hasGleam && pulse > 0.65) {
      const spike = r * 2.15;
      const glintA = alpha * (pulse - 0.65) * 1.35;
      ctx.strokeStyle = `rgba(255, 255, 255, ${glintA.toFixed(3)})`;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(px - spike, py);
      ctx.lineTo(px + spike, py);
      ctx.moveTo(px, py - spike);
      ctx.lineTo(px, py + spike);
      ctx.stroke();
    }
  }

  ctx.restore();
}
