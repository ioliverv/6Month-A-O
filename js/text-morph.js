import { gsap } from "gsap";
import { BLOOM_SPRITES } from "./sprites.js";
import { evalAuroraLayerY } from "./aurora.js";

const LETTERS = ["6", "M", "e", "s", "e", "s"];

let openingParticles = [];
let letterSlots = [];
let auroraStreams = [];

// Rebuild opening particles and letter morph slots for current viewport
export function buildTextMorphs(width, height) {
  if (!width || !height) return;
  buildOpeningToStarParticles(width, height);
  buildSixMonthsLetters(width, height);
}

export function getLetterTarget(index) {
  const slot = letterSlots[index % Math.max(1, letterSlots.length)];
  if (!slot) return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.47 };
  return { x: slot.cx, y: slot.cy };
}

export function revealLetterFromStar(index) {
  const slot = letterSlots[index];
  if (!slot) return;
  gsap.killTweensOf(slot);
  slot.flash = 1;
  gsap.to(slot, { reveal: 1, duration: 0.85, ease: "power2.out" });
  gsap.to(slot, { flash: 0, duration: 0.9, ease: "power2.out" });
}

// Sample opening headline into converging star particles
function buildOpeningToStarParticles(width, height) {
  const text = "Hoy celebramos 6 meses juntos";
  let fontSize = Math.round(Math.max(18, Math.min(width * 0.044, height * 0.065, 42)));
  const off = document.createElement("canvas");
  const octx = off.getContext("2d");
  octx.font = `600 ${fontSize}px "Cinzel", Georgia, serif`;
  let measured = octx.measureText(text);
  if (measured.width > width * 0.86) {
    fontSize = Math.max(15, Math.floor((fontSize * (width * 0.86)) / Math.max(1, measured.width)));
    octx.font = `600 ${fontSize}px "Cinzel", Georgia, serif`;
    measured = octx.measureText(text);
  }
  const padX = Math.round(fontSize * 1.1);
  const padY = Math.round(fontSize * 1.1);

  off.width = Math.max(64, Math.ceil(measured.width + padX * 2));
  off.height = Math.max(64, Math.ceil(fontSize * 1.5 + padY * 2));

  octx.font = `600 ${fontSize}px "Cinzel", Georgia, serif`;
  octx.textAlign = "center";
  octx.textBaseline = "middle";
  octx.fillStyle = "#ffffff";
  octx.fillText(text, off.width / 2, off.height / 2);

  const img = octx.getImageData(0, 0, off.width, off.height).data;
  const step = Math.max(3, Math.round(fontSize / 12));
  const cx = width * 0.5;
  const cy = height * 0.47;
  const originX = cx - off.width / 2;
  const originY = cy - off.height / 2;

  const list = [];
  for (let py = 0; py < off.height; py += step) {
    for (let px = 0; px < off.width; px += step) {
      const a = img[(py * off.width + px) * 4 + 3];
      if (a > 100) {
        const sx = originX + px + (Math.random() - 0.5) * 1.5;
        const sy = originY + py + (Math.random() - 0.5) * 1.5;
        const dx = sx - cx;
        const dy = sy - cy;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        const normX = px / Math.max(1, off.width);
        const rgb =
          normX < 0.35
            ? [136, 252, 242]
            : normX < 0.7
              ? [118, 232, 255]
              : [158, 210, 255];

        list.push({
          angle,
          dist,
          swirlTurns: (Math.random() > 0.5 ? 1 : -1) * (1.1 + Math.random() * 1.2),
          r: 0.9 + Math.random() * 1.35,
          rgb,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
  }
  openingParticles = list;
}

// Pre-render the 6 title letters and their aurora light streams
function buildSixMonthsLetters(width, height) {
  const isPortrait = height > width;
  let fontSize = isPortrait
    ? Math.round(Math.max(66, Math.min(width * 0.175, height * 0.13, 132)))
    : Math.round(Math.max(52, Math.min(width * 0.115, height * 0.21, 126)));
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");
  let fontSpec = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  mctx.font = fontSpec;

  const prevReveals = letterSlots.map((s) => s.reveal);

  let charGap = fontSize * 0.04;
  let wordGap = fontSize * 0.28;
  let widths = LETTERS.map((ch) => mctx.measureText(ch).width);
  let totalW = 0;
  for (let i = 0; i < LETTERS.length; i += 1) {
    totalW += widths[i];
    if (i === 0) totalW += wordGap;
    else if (i < LETTERS.length - 1) totalW += charGap;
  }

  if (totalW > width * 0.86) {
    fontSize = Math.max(46, Math.floor((fontSize * (width * 0.86)) / Math.max(1, totalW)));
    fontSpec = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    mctx.font = fontSpec;
    charGap = fontSize * 0.04;
    wordGap = fontSize * 0.28;
    widths = LETTERS.map((ch) => mctx.measureText(ch).width);
    totalW = 0;
    for (let i = 0; i < LETTERS.length; i += 1) {
      totalW += widths[i];
      if (i === 0) totalW += wordGap;
      else if (i < LETTERS.length - 1) totalW += charGap;
    }
  }

  const startX = width * 0.5 - totalW * 0.5;
  const centerY = height * 0.47;
  let cursorX = startX;

  const newSlots = [];
  const streams = [];

  const streamPalettes = [
    { outer: [46, 224, 255], core: [198, 255, 255], sprite: BLOOM_SPRITES.cyan },
    { outer: [42, 238, 224], core: [212, 255, 248], sprite: BLOOM_SPRITES.mint },
    { outer: [56, 162, 255], core: [188, 242, 255], sprite: BLOOM_SPRITES.whiteBlue }
  ];

  for (let i = 0; i < LETTERS.length; i += 1) {
    const ch = LETTERS[i];
    const cw = widths[i];
    const cx = cursorX + cw * 0.5;
    const cy = centerY;

    cursorX += cw + (i === 0 ? wordGap : charGap);

    const pad = Math.round(fontSize * 0.52);
    const boxW = Math.ceil(cw + pad * 2);
    const boxH = Math.ceil(fontSize * 1.45 + pad * 2);

    const crispC = document.createElement("canvas");
    crispC.width = boxW;
    crispC.height = boxH;
    const cctx = crispC.getContext("2d");
    const lGrad = cctx.createLinearGradient(0, pad * 0.45, 0, boxH - pad * 0.45);
    lGrad.addColorStop(0.0, "#f2ffff");
    lGrad.addColorStop(0.46, "#88f6ff");
    lGrad.addColorStop(1.0, "#34c6ff");

    cctx.font = fontSpec;
    cctx.textAlign = "center";
    cctx.textBaseline = "middle";
    cctx.shadowColor = "rgba(72, 232, 255, 0.9)";
    cctx.shadowBlur = 22;
    cctx.fillStyle = lGrad;
    cctx.fillText(ch, boxW * 0.5, boxH * 0.5);

    const softC = document.createElement("canvas");
    softC.width = boxW;
    softC.height = boxH;
    const fctx = softC.getContext("2d");
    fctx.filter = "blur(14px)";
    fctx.drawImage(crispC, 0, 0);

    const stagger = Math.abs(i - 2.5) * 0.055;

    newSlots.push({
      char: ch,
      cx,
      cy,
      w: boxW,
      h: boxH,
      crispCanvas: crispC,
      softCanvas: softC,
      stagger,
      reveal: prevReveals[i] || 0,
      flash: 0
    });

    const startU = cx / Math.max(1, width);
    const primaryDir = i < 3 ? -1 : 1;
    const streamDefs = [
      { dir: primaryDir, layerIdx: 0, delay: stagger, widthMul: 1.15, offsetY: 0 },
      { dir: -primaryDir, layerIdx: 1, delay: stagger + 0.05, widthMul: 0.95, offsetY: -fontSize * 0.14 },
      { dir: primaryDir, layerIdx: 2, delay: stagger + 0.09, widthMul: 0.85, offsetY: fontSize * 0.16 }
    ];

    streamDefs.forEach((def, idx) => {
      const pal = streamPalettes[(i + idx) % streamPalettes.length];
      streams.push({
        letterIndex: i,
        startU,
        startY: cy + def.offsetY,
        targetU: def.dir < 0 ? -0.06 : 1.06,
        layerIdx: def.layerIdx,
        delay: def.delay,
        widthMul: def.widthMul,
        outerRgb: pal.outer,
        coreRgb: pal.core,
        sprite: pal.sprite,
        seed: i * 1.9 + idx * 3.1
      });
    });
  }

  letterSlots = newSlots;
  auroraStreams = streams;
}

// Render spiral collapse from opening text into the first star
export function drawOpeningCollapseToFirstStar(ctx, width, height, state, time) {
  if (state.collapseAlpha <= 0.005 && state.firstStarCore <= 0.005 && state.birthRipple <= 0.005) return;

  const cx = width * 0.5;
  const cy = height * 0.47;
  const pVal = state.collapseProgress;
  const eased = pVal * pVal * (3 - 2 * pVal);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  if (state.collapseAlpha > 0.005) {
    const absorbFade = Math.max(0, 1 - Math.pow(Math.max(0, (eased - 0.62) / 0.38), 1.8));
    if (absorbFade > 0.005) {
      for (let i = 0; i < openingParticles.length; i += 1) {
        const pt = openingParticles[i];
        const curDist = pt.dist * (1 - eased);
        const curAngle = pt.angle + pt.swirlTurns * Math.sin(eased * Math.PI * 0.8);
        const x = cx + Math.cos(curAngle) * curDist;
        const y = cy + Math.sin(curAngle) * curDist;

        const tw = 0.65 + 0.35 * Math.sin(time * 7 + pt.phase);
        const alpha = state.collapseAlpha * absorbFade * tw * 0.82;
        if (alpha <= 0.015) continue;

        ctx.fillStyle = `rgba(${pt.rgb[0]}, ${pt.rgb[1]}, ${pt.rgb[2]}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, pt.r * (1 + eased * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  if (state.firstStarCore > 0.005) {
    const core = state.firstStarCore;
    const pulse = 0.94 + 0.06 * Math.sin(time * 8);
    const bloom = (24 + core * 106) * pulse;
    ctx.globalAlpha = Math.min(1, core * 1.05);
    ctx.drawImage(BLOOM_SPRITES.whiteBlue, cx - bloom * 0.5, cy - bloom * 0.5, bloom, bloom);

    const flareW = Math.min(width * 0.22, bloom * 2.15) * core;
    if (flareW > 2) {
      const fGrad = ctx.createLinearGradient(cx - flareW, cy, cx + flareW, cy);
      fGrad.addColorStop(0, "rgba(40, 150, 255, 0)");
      fGrad.addColorStop(0.34, `rgba(96, 224, 255, ${(core * 0.36).toFixed(3)})`);
      fGrad.addColorStop(0.5, `rgba(242, 252, 255, ${(core * 0.88).toFixed(3)})`);
      fGrad.addColorStop(0.66, `rgba(96, 224, 255, ${(core * 0.36).toFixed(3)})`);
      fGrad.addColorStop(1, "rgba(40, 150, 255, 0)");
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, flareW, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (state.birthRipple > 0.005 && state.birthRipple < 0.995) {
    const rProg = state.birthRipple;
    const easedR = 1 - Math.pow(1 - rProg, 2.4);
    const ringAlpha = Math.pow(1 - rProg, 1.8) * 0.42;
    const radius = 14 + easedR * Math.min(width, height) * 0.16;

    ctx.strokeStyle = `rgba(156, 238, 255, ${ringAlpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(0.6, 2.6 * (1 - rProg));
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    const residualBloom = (110 + easedR * 85);
    ctx.globalAlpha = Math.pow(1 - rProg, 2.2) * 0.48;
    ctx.drawImage(
      BLOOM_SPRITES.cyan,
      cx - residualBloom * 0.5,
      cy - residualBloom * 0.5,
      residualBloom,
      residualBloom
    );
  }

  ctx.restore();
}

// Render title letters dissolving into aurora ribbons
export function drawSixMonthsAndAuroraMorph(ctx, width, height, state, time) {
  const m = state.morphProgress;
  if (m >= 0.995) return;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  if (m < 0.72) {
    for (let i = 0; i < letterSlots.length; i += 1) {
      const slot = letterSlots[i];
      if (slot.reveal <= 0.005 && slot.flash <= 0.005) continue;

      if (slot.flash > 0.01) {
        const fBloom = 56 + (1 - slot.flash) * 92;
        ctx.globalAlpha = slot.flash * 0.9;
        ctx.drawImage(
          BLOOM_SPRITES.cyan,
          slot.cx - fBloom * 0.5,
          slot.cy - fBloom * 0.5,
          fBloom,
          fBloom
        );
      }

      const localM = Math.max(0, Math.min(1, (m - slot.stagger) / Math.max(0.1, 0.58 - slot.stagger)));
      const eased = localM * localM * (3 - 2 * localM);

      const targetWaveY = evalAuroraLayerY(0, slot.cx / Math.max(1, width), height, time, width);
      const curY = slot.cy + (targetWaveY - slot.cy) * eased * 0.85;

      const scaleIn = 0.74 + 0.26 * slot.reveal;
      const drawW = slot.w * scaleIn;
      const drawH = slot.h * scaleIn;

      if (localM > 0.02 && localM < 0.78) {
        const pulseA = Math.sin((localM / 0.78) * Math.PI) * 0.55;
        const flareR = slot.h * (0.85 + eased * 0.55);
        ctx.globalAlpha = slot.reveal * pulseA;
        ctx.drawImage(
          BLOOM_SPRITES.cyan,
          slot.cx - flareR * 0.5,
          curY - flareR * 0.5,
          flareR,
          flareR
        );
      }

      const crispAlpha = slot.reveal * Math.max(0, 1 - localM / 0.55);
      if (crispAlpha > 0.005) {
        ctx.globalAlpha = crispAlpha;
        ctx.drawImage(slot.crispCanvas, slot.cx - drawW * 0.5, curY - drawH * 0.5, drawW, drawH);
      }

      const softIn = Math.min(1, localM / 0.25);
      const softOut = Math.max(0, 1 - Math.max(0, localM - 0.25) / 0.75);
      const softAlpha = slot.reveal * softIn * softOut * 0.88;
      if (softAlpha > 0.005) {
        const bloomScale = 1 + eased * 0.22;
        const sw = drawW * bloomScale;
        const sh = drawH * bloomScale;
        ctx.globalAlpha = softAlpha;
        ctx.drawImage(slot.softCanvas, slot.cx - sw * 0.5, curY - sh * 0.5, sw, sh);
      }
    }
  }

  if (m > 0.01) {
    const segs = 22;

    for (let i = 0; i < auroraStreams.length; i += 1) {
      const st = auroraStreams[i];
      const slot = letterSlots[st.letterIndex];
      if (!slot || slot.reveal <= 0.05) continue;

      const localM = Math.max(0, Math.min(1, (m - st.delay) / Math.max(0.2, 0.88 - st.delay)));
      if (localM <= 0.005) continue;

      const headT = 1 - Math.pow(1 - localM, 2.1);
      const tailT = Math.max(0, Math.pow(localM, 1.85) * 0.88);
      if (headT - tailT <= 0.01) continue;

      const envIn = Math.min(1, localM / 0.16);
      const envOut = Math.max(0, 1 - Math.max(0, localM - 0.48) / 0.52);
      const streamAlpha = envIn * envOut;
      if (streamAlpha <= 0.008) continue;

      const pts = [];
      for (let k = 0; k <= segs; k += 1) {
        const f = k / segs;
        const pathT = tailT + (headT - tailT) * f;
        const u = st.startU + (st.targetU - st.startU) * pathT;
        const x = u * width;

        const curveBlend = Math.min(1, pathT / 0.28);
        const curveEased = curveBlend * curveBlend * (3 - 2 * curveBlend);
        const auroraY = evalAuroraLayerY(st.layerIdx, u, height, time, width);
        const gentleRipple = Math.sin(pathT * 9.0 - time * 2.4 + st.seed) * 6 * (1 - curveEased * 0.6);
        const y = st.startY + (auroraY - st.startY) * curveEased + gentleRipple;
        pts.push({ x, y });
      }

      const [or, og, ob] = st.outerRgb;
      const [cr, cg, cb] = st.coreRgb;

      const passes = [
        { lw: 30 * st.widthMul, rgb: [or, og, ob], a: streamAlpha * 0.11 },
        { lw: 12 * st.widthMul, rgb: [or, og, ob], a: streamAlpha * 0.24 },
        { lw: 3.2 * st.widthMul, rgb: [cr, cg, cb], a: streamAlpha * 0.56 }
      ];

      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let p = 0; p < passes.length; p += 1) {
        const pass = passes[p];
        const first = pts[0];
        const last = pts[pts.length - 1];
        const grad = ctx.createLinearGradient(first.x, first.y, last.x, last.y);
        grad.addColorStop(0.0, `rgba(${pass.rgb[0]}, ${pass.rgb[1]}, ${pass.rgb[2]}, 0)`);
        grad.addColorStop(0.35, `rgba(${pass.rgb[0]}, ${pass.rgb[1]}, ${pass.rgb[2]}, ${pass.a.toFixed(3)})`);
        grad.addColorStop(0.82, `rgba(${pass.rgb[0]}, ${pass.rgb[1]}, ${pass.rgb[2]}, ${(pass.a * 1.15).toFixed(3)})`);
        grad.addColorStop(1.0, `rgba(${pass.rgb[0]}, ${pass.rgb[1]}, ${pass.rgb[2]}, 0)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = pass.lw;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k += 1) {
          ctx.lineTo(pts[k].x, pts[k].y);
        }
        ctx.stroke();
      }

      const tip = pts[pts.length - 1];
      const tipBloom = 36 * st.widthMul * (0.7 + 0.3 * Math.sin(time * 9 + st.seed));
      ctx.globalAlpha = streamAlpha * 0.65;
      ctx.drawImage(st.sprite, tip.x - tipBloom * 0.5, tip.y - tipBloom * 0.5, tipBloom, tipBloom);
      ctx.globalAlpha = 1;
    }
  }

  ctx.restore();
}
