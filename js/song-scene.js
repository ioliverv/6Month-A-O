import { gsap } from "gsap";
import { DEDICATED_SONG_LYRICS } from "./content.js?v=23";
import { BLOOM_SPRITES, DUST_RGB } from "./sprites.js";
import { drawTaperedRibbon } from "./stars3d.js";
import { spawnCardFrameStars, collapseRectIntoStar } from "./starfall.js";

const CANVAS_PAD = 74;

const SONG_MOTIFS = {
  heart: `<svg viewBox="0 0 32 32" fill="none">
    <path d="M16 25.5C16 25.5 6.5 19.6 6.5 12.6C6.5 9.4 8.95 7 12.05 7C13.95 7 15.3 8 16 9.35C16.7 8 18.05 7 19.95 7C23.05 7 25.5 9.4 25.5 12.6C25.5 19.6 16 25.5 16 25.5Z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="16" cy="14.5" r="1.15" fill="currentColor" opacity="0.85"/>
  </svg>`,
  hearts: `<svg viewBox="0 0 36 32" fill="none">
    <path d="M14.2 24.4C14.2 24.4 6.2 19.4 6.2 13.5C6.2 10.9 8.2 8.9 10.75 8.9C12.3 8.9 13.55 9.75 14.2 10.95C14.85 9.75 16.1 8.9 17.65 8.9C20.2 8.9 22.2 10.9 22.2 13.5C22.2 19.4 14.2 24.4 14.2 24.4Z" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M23.4 21.8C23.4 21.8 18.4 18.5 18.4 14.7C18.4 13.05 19.65 11.8 21.25 11.8C22.25 11.8 23.02 12.32 23.4 13.08C23.78 12.32 24.55 11.8 25.55 11.8C27.15 11.8 28.4 13.05 28.4 14.7C28.4 18.5 23.4 21.8 23.4 21.8Z" stroke="#ffe4f6" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>
  </svg>`,
  hug: `<svg viewBox="0 0 36 32" fill="none">
    <path d="M10.5 24C6.8 21.2 5.4 16.4 7.4 12.2C8.9 9.1 12.4 7.6 15.6 8.8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M25.5 24C29.2 21.2 30.6 16.4 28.6 12.2C27.1 9.1 23.6 7.6 20.4 8.8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M11.5 18.4C13.8 19.8 15.8 20.6 18 20.6C20.2 20.6 22.2 19.8 24.5 18.4" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" opacity="0.88"/>
    <path d="M18 16.8C18 16.8 13.4 13.9 13.4 10.7C13.4 9.2 14.55 8.1 16 8.1C16.88 8.1 17.6 8.58 18 9.26C18.4 8.58 19.12 8.1 20 8.1C21.45 8.1 22.6 9.2 22.6 10.7C22.6 13.9 18 16.8 18 16.8Z" stroke="#ffe4f6" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  infinity: `<svg viewBox="0 0 36 32" fill="none">
    <path d="M13.2 20.6C10.2 20.6 7.8 18.55 7.8 16C7.8 13.45 10.2 11.4 13.2 11.4C16.8 11.4 19.2 20.6 22.8 20.6C25.8 20.6 28.2 18.55 28.2 16C28.2 13.45 25.8 11.4 22.8 11.4C19.2 11.4 16.8 20.6 13.2 20.6Z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="18" cy="8.2" r="1.1" fill="#ffe4f6" opacity="0.9"/>
  </svg>`,
  starHeart: `<svg viewBox="0 0 36 32" fill="none">
    <path d="M15 24.5C15 24.5 7 19.4 7 13.3C7 10.6 9.05 8.5 11.65 8.5C13.25 8.5 14.42 9.35 15 10.5C15.58 9.35 16.75 8.5 18.35 8.5C20.95 8.5 23 10.6 23 13.3C23 19.4 15 24.5 15 24.5Z" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M26.5 5.5L27.45 9.05L31 10L27.45 10.95L26.5 14.5L25.55 10.95L22 10L25.55 9.05L26.5 5.5Z" fill="#ffe8a8" opacity="0.95"/>
  </svg>`,
  moon: `<svg viewBox="0 0 32 32" fill="none">
    <path d="M22.2 19.8A8.6 8.6 0 0 1 12.2 9.8A8.8 8.8 0 1 0 22.2 19.8Z" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M22.5 7.5L23.2 10.1L25.8 10.8L23.2 11.5L22.5 14.1L21.8 11.5L19.2 10.8L21.8 10.1L22.5 7.5Z" fill="#ffe4f6" opacity="0.9"/>
  </svg>`,
  sparkle: `<svg viewBox="0 0 32 32" fill="none">
    <path d="M16 5.5L17.8 13.2L25.5 15L17.8 16.8L16 24.5L14.2 16.8L6.5 15L14.2 13.2L16 5.5Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
    <circle cx="24.5" cy="8.5" r="1.2" fill="#ffe4f6" opacity="0.88"/>
    <circle cx="8" cy="22.5" r="1" fill="currentColor" opacity="0.72"/>
  </svg>`,
  coffee: `<svg viewBox="0 0 32 32" fill="none">
    <path d="M8.5 14.5H20.5V20C20.5 22.75 18.25 25 15.5 25H13.5C10.75 25 8.5 22.75 8.5 20V14.5Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M20.5 16H22.2C23.75 16 25 17.25 25 18.8C25 20.35 23.75 21.6 22.2 21.6H20.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M12.2 11.5C12.2 10 13.4 9.5 13.4 8" stroke="#ffe4f6" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>
    <path d="M16.5 11.5C16.5 10 17.7 9.5 17.7 8" stroke="#ffe4f6" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>
  </svg>`,
  warmth: `<svg viewBox="0 0 32 32" fill="none">
    <path d="M16 6.5C18.8 10.6 21.8 13.4 21.8 17.4C21.8 20.7 19.2 23.4 16 23.4C12.8 23.4 10.2 20.7 10.2 17.4C10.2 13.4 13.2 10.6 16 6.5Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M16 14.6C17.2 16.4 18.2 17.6 18.2 19.1C18.2 20.35 17.22 21.4 16 21.4C14.78 21.4 13.8 20.35 13.8 19.1C13.8 17.6 14.8 16.4 16 14.6Z" stroke="#ffe4f6" stroke-width="1.15" stroke-linejoin="round" opacity="0.9"/>
  </svg>`,
  ocean: `<svg viewBox="0 0 36 32" fill="none">
    <path d="M5 14.5C7.6 12.2 10.4 12.2 13 14.5C15.6 16.8 18.4 16.8 21 14.5C23.6 12.2 26.4 12.2 29 14.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
    <path d="M7 20C9.6 17.9 12.4 17.9 15 20C17.6 22.1 20.4 22.1 23 20C25.6 17.9 28.4 17.9 31 20" stroke="#ffe4f6" stroke-width="1.25" stroke-linecap="round" opacity="0.88"/>
  </svg>`
};

function cubicBezier(p0, p1, p2, p3, t) {
  const inv = 1 - t;
  return {
    x: inv * inv * inv * p0.x + 3 * inv * inv * t * p1.x + 3 * inv * t * t * p2.x + t * t * t * p3.x,
    y: inv * inv * inv * p0.y + 3 * inv * inv * t * p1.y + 3 * inv * t * t * p2.y + t * t * t * p3.y
  };
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

// Initialize dedicated song intro and synced lyrics scene
export function initSongScene(bgMusic, onContinue) {
  const introCard = document.getElementById("song-intro-card");
  const introInner = introCard ? introCard.querySelector(".song-intro-inner") : null;
  const introBtn = document.getElementById("song-intro-btn");

  const stage = document.getElementById("song-card");
  const lyricsStage = document.getElementById("song-lyrics-stage");
  const starCanvas = document.getElementById("song-star-canvas");
  const sctx = starCanvas ? starCanvas.getContext("2d", { alpha: true }) : null;
  const lyricMotifEl = document.getElementById("song-lyric-motif");
  const lyricEsEl = document.getElementById("song-lyric-es");
  const lyricEnEl = document.getElementById("song-lyric-en");

  const audio = bgMusic?.getDedicatedAudio ? bgMusic.getDedicatedAudio() : document.getElementById("dedicated-music");
  if (audio) {
    audio.loop = false;
  }

  const FALLBACK_SONG_DURATION = 178;

  let rafId = null;
  let active = false;
  let finished = false;
  let fallbackElapsed = 0;
  let lastNow = 0;
  let currentCueIdx = -1;
  let cueElapsed = 0;
  let cueDuration = 7.0;

  let cWidth = 1;
  let cHeight = 1;
  const localDust = [];
  const floatingHearts = [];
  let heartSpawnTimer = 0;
  let currentCueHasHearts = false;

  const esStar = { x: 100, y: 90, fromX: 100, fromY: 90, history: [], dustTimer: 0 };
  const enStar = { x: 100, y: 150, fromX: 100, fromY: 150, history: [], dustTimer: 0 };

  let geom = {
    esLeft: 120,
    esRight: 520,
    esY: 96,
    enLeft: 140,
    enRight: 500,
    enY: 156
  };

  function resizeLocalCanvas() {
    if (!starCanvas || !sctx || !lyricsStage) return;
    const rect = lyricsStage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    cWidth = rect.width + CANVAS_PAD * 2;
    cHeight = rect.height + CANVAS_PAD * 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    starCanvas.width = Math.max(1, Math.floor(cWidth * dpr));
    starCanvas.height = Math.max(1, Math.floor(cHeight * dpr));
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    measureLyricGeometry();
  }

  function measureLyricGeometry() {
    if (!lyricsStage || !lyricEsEl || !lyricEnEl) return;
    const stageRect = lyricsStage.getBoundingClientRect();
    if (stageRect.width <= 0) return;

    const esRect = lyricEsEl.getBoundingClientRect();
    const enRect = lyricEnEl.getBoundingClientRect();

    geom = {
      esLeft: Math.max(CANVAS_PAD + 8, esRect.left - stageRect.left + CANVAS_PAD - 10),
      esRight: Math.min(cWidth - CANVAS_PAD - 8, esRect.right - stageRect.left + CANVAS_PAD + 12),
      esY: esRect.top - stageRect.top + esRect.height * 0.5 + CANVAS_PAD,
      enLeft: Math.max(CANVAS_PAD + 8, enRect.left - stageRect.left + CANVAS_PAD - 10),
      enRight: Math.min(cWidth - CANVAS_PAD - 8, enRect.right - stageRect.left + CANVAS_PAD + 12),
      enY: enRect.top - stageRect.top + enRect.height * 0.5 + CANVAS_PAD
    };
  }

  function emitLocalSpark(x, y, vx, vy, theme) {
    if (localDust.length > 260) localDust.shift();
    const ang = Math.random() * Math.PI * 2;
    const spd = 8 + Math.random() * 26;
    const rgb = theme === "gold" ? [255, 232, 162] : theme === "rose" ? [255, 208, 244] : DUST_RGB[0];
    localDust.push({
      x: x + (Math.random() - 0.5) * 3,
      y: y + (Math.random() - 0.5) * 3,
      vx: -vx * 0.08 + Math.cos(ang) * spd,
      vy: -vy * 0.08 + Math.sin(ang) * spd,
      r: 0.75 + Math.random() * 1.25,
      rgb,
      life: 1,
      decay: 1.1 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2
    });
  }

  function setActiveCue(idx) {
    if (idx < 0 || idx >= DEDICATED_SONG_LYRICS.length) return;
    currentCueIdx = idx;
    cueElapsed = 0;

    esStar.fromX = esStar.x;
    esStar.fromY = esStar.y;
    enStar.fromX = enStar.x;
    enStar.fromY = enStar.y;

    const entry = DEDICATED_SONG_LYRICS[idx];
    const nextEntry = DEDICATED_SONG_LYRICS[idx + 1];
    cueDuration = nextEntry ? Math.max(2.1, nextEntry.t - entry.t) : 16.0;
    currentCueHasHearts = Boolean(entry.hearts);

    if (lyricMotifEl) {
      gsap.killTweensOf(lyricMotifEl);
      const motifSvg = entry.motif ? SONG_MOTIFS[entry.motif] : "";
      if (motifSvg) {
        lyricMotifEl.innerHTML = motifSvg;
        gsap.fromTo(
          lyricMotifEl,
          { opacity: 0, scale: 0.78, y: 6 },
          { opacity: 1, scale: 1, y: 0, duration: 0.55, ease: "power2.out" }
        );
      } else {
        lyricMotifEl.innerHTML = "";
        gsap.set(lyricMotifEl, { opacity: 0 });
      }
    }

    if (lyricEsEl) {
      lyricEsEl.textContent = entry.es;
      lyricEsEl.style.opacity = "1";
      lyricEsEl.style.clipPath = "inset(-28px 100% -28px -28px)";
    }
    if (lyricEnEl) {
      lyricEnEl.textContent = entry.en;
      lyricEnEl.style.opacity = "1";
      lyricEnEl.style.clipPath = "inset(-26px 100% -26px -26px)";
    }

    resizeLocalCanvas();

    if (currentCueHasHearts) {
      spawnFloatingHeart();
      spawnFloatingHeart();
    }
  }

  function spawnFloatingHeart() {
    if (floatingHearts.length > 14) floatingHearts.shift();
    const span = Math.max(180, geom.esRight - geom.esLeft);
    const x = geom.esLeft + Math.random() * span;
    const y = geom.enY + 8 + Math.random() * 24;
    const isRose = Math.random() < 0.45;
    floatingHearts.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: -(18 + Math.random() * 18),
      size: 5.5 + Math.random() * 4.5,
      rgb: isRose ? [255, 214, 244] : [255, 236, 178],
      life: 1,
      decay: 0.34 + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2
    });
  }

  function drawMinimalHeart(ctx, x, y, size, rgb, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 10, size / 10);
    ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(0, 6.2);
    ctx.bezierCurveTo(-7.2, 1.4, -7.8, -4.4, -3.4, -5.6);
    ctx.bezierCurveTo(-1.1, -6.2, 0, -4.2, 0, -3.1);
    ctx.bezierCurveTo(0, -4.2, 1.1, -6.2, 3.4, -5.6);
    ctx.bezierCurveTo(7.8, -4.4, 7.2, 1.4, 0, 6.2);
    ctx.stroke();
    ctx.restore();
  }

  function findCueForTime(sec) {
    let idx = 0;
    for (let i = 0; i < DEDICATED_SONG_LYRICS.length; i += 1) {
      if (sec >= DEDICATED_SONG_LYRICS[i].t) idx = i;
      else break;
    }
    return idx;
  }

  function drawStarHead(x, y, bloom, theme, now, phaseOffset = 0) {
    if (!sctx) return;
    const pulse = 0.93 + 0.07 * Math.sin(now * 10 + phaseOffset);
    const sz = bloom * pulse;
    const isGold = theme === "gold";
    const sprite = isGold ? BLOOM_SPRITES.coral : BLOOM_SPRITES.magenta;

    sctx.globalAlpha = 0.98;
    sctx.drawImage(sprite, x - sz * 0.5, y - sz * 0.5, sz, sz);
    sctx.drawImage(BLOOM_SPRITES.whiteBlue, x - sz * 0.34, y - sz * 0.34, sz * 0.68, sz * 0.68);

    const arm = sz * 0.54;
    const rayRgb = isGold ? [255, 238, 178] : [255, 212, 244];
    const hGrad = sctx.createLinearGradient(x - arm, y, x + arm, y);
    hGrad.addColorStop(0, `rgba(${rayRgb[0]}, ${rayRgb[1]}, ${rayRgb[2]}, 0)`);
    hGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.98)");
    hGrad.addColorStop(1, `rgba(${rayRgb[0]}, ${rayRgb[1]}, ${rayRgb[2]}, 0)`);
    sctx.fillStyle = hGrad;
    sctx.beginPath();
    sctx.ellipse(x, y, arm, 1.85, 0, 0, Math.PI * 2);
    sctx.fill();

    const vArm = arm * 0.74;
    const vGrad = sctx.createLinearGradient(x, y - vArm, x, y + vArm);
    vGrad.addColorStop(0, `rgba(${rayRgb[0]}, ${rayRgb[1]}, ${rayRgb[2]}, 0)`);
    vGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.92)");
    vGrad.addColorStop(1, `rgba(${rayRgb[0]}, ${rayRgb[1]}, ${rayRgb[2]}, 0)`);
    sctx.fillStyle = vGrad;
    sctx.beginPath();
    sctx.ellipse(x, y, 1.55, vArm, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.globalAlpha = 1;
  }

  function updateLineStar(star, leftX, rightX, lineY, arcOffsetY, localElapsed, staggerDur, writeDur, totalDur, textEl, theme, dt) {
    let nextX = star.x;
    let nextY = star.y;

    if (localElapsed < 0) {
      const glideU = easeInOutQuad(Math.max(0, Math.min(1, 1 + localElapsed / Math.max(0.05, staggerDur))));
      nextX = star.fromX + (leftX - star.fromX) * glideU;
      nextY = star.fromY + (lineY - star.fromY) * glideU;
    } else if (localElapsed < writeDur) {
      const u = easeInOutQuad(Math.min(1, localElapsed / Math.max(0.01, writeDur)));
      const startX = localElapsed < 0.14 ? star.fromX + (leftX - star.fromX) * (localElapsed / 0.14) : leftX;
      nextX = startX + (rightX - startX) * u;
      nextY = lineY + Math.sin(u * Math.PI * 2) * 2.2;
      if (textEl) {
        const rightInset = Math.max(0, (1 - u) * 100);
        textEl.style.clipPath = `inset(-28px ${rightInset.toFixed(2)}% -28px -28px)`;
      }
    } else {
      if (textEl) textEl.style.clipPath = "inset(-28px 0% -28px -28px)";
      const retDur = Math.max(0.75, totalDur - writeDur);
      const rawU = Math.min(1, (localElapsed - writeDur) / retDur);
      const u = easeInOutQuad(rawU);

      if (rawU > 0.84 && textEl) {
        const fade = Math.max(0, 1 - (rawU - 0.84) / 0.16);
        textEl.style.opacity = fade.toFixed(3);
        if (textEl === lyricEsEl && lyricMotifEl && lyricMotifEl.innerHTML) {
          lyricMotifEl.style.opacity = fade.toFixed(3);
        }
      }

      const p0 = { x: rightX, y: lineY };
      const p1 = { x: cWidth - 26, y: lineY + arcOffsetY };
      const p2 = { x: 26, y: lineY + arcOffsetY };
      const p3 = { x: leftX, y: lineY };
      const pt = cubicBezier(p0, p1, p2, p3, u);
      nextX = pt.x;
      nextY = pt.y;
    }

    const vx = (nextX - star.x) / Math.max(dt, 0.004);
    const vy = (nextY - star.y) / Math.max(dt, 0.004);
    star.x = nextX;
    star.y = nextY;

    star.history.push({ x: star.x, y: star.y, scale: 0.78 });
    if (star.history.length > 32) star.history.shift();

    star.dustTimer += dt;
    if (star.dustTimer >= 0.022) {
      star.dustTimer = 0;
      emitLocalSpark(star.x, star.y, vx, vy, theme);
    }
  }

  function finishSongAndContinue() {
    if (!active || finished) return;
    finished = true;
    hide(() => {
      bgMusic?.resumeAmbientAfterSong?.();
      if (typeof onContinue === "function") onContinue();
    });
  }

  function tickStarLoop(nowMs) {
    if (!active) return;
    const now = nowMs * 0.001;
    const dt = lastNow ? Math.min(0.05, now - lastNow) : 0.016;
    lastNow = now;

    if (audio && !audio.paused) {
      const curTime = audio.currentTime || 0;
      fallbackElapsed = curTime;
      if (Number.isFinite(audio.duration) && audio.duration > 0 && curTime >= audio.duration - 0.12) {
        finishSongAndContinue();
        return;
      }
      const targetCue = findCueForTime(curTime);
      if (targetCue !== currentCueIdx) {
        setActiveCue(targetCue);
      }
      cueElapsed += dt;
    } else {
      fallbackElapsed += dt;
      const endAt =
        audio && Number.isFinite(audio.duration) && audio.duration > 10
          ? audio.duration
          : FALLBACK_SONG_DURATION;
      if (fallbackElapsed >= endAt) {
        finishSongAndContinue();
        return;
      }
      const targetCue = findCueForTime(fallbackElapsed);
      if (targetCue !== currentCueIdx) {
        setActiveCue(targetCue);
      }
      cueElapsed += dt;
    }

    const enStagger = Math.min(0.32, cueDuration * 0.09);
    const writeDurEs = Math.min(2.15, cueDuration * 0.44);
    const enTotalDur = Math.max(1.6, cueDuration - enStagger);
    const writeDurEn = Math.min(2.05, enTotalDur * 0.45);

    const isShortLandscape = window.innerHeight <= 540;
    const isNarrowPortrait = window.innerWidth <= 600;
    const arcOffset = isShortLandscape ? 36 : isNarrowPortrait ? 48 : 58;
    const starBloom = isShortLandscape ? 44 : isNarrowPortrait ? 48 : 60;

    updateLineStar(
      esStar,
      geom.esLeft,
      geom.esRight,
      geom.esY,
      -arcOffset,
      cueElapsed,
      0.14,
      writeDurEs,
      cueDuration,
      lyricEsEl,
      "gold",
      dt
    );

    updateLineStar(
      enStar,
      geom.enLeft,
      geom.enRight,
      geom.enY,
      arcOffset,
      cueElapsed - enStagger,
      enStagger,
      writeDurEn,
      enTotalDur,
      lyricEnEl,
      "rose",
      dt
    );

    if (sctx) {
      sctx.clearRect(0, 0, cWidth, cHeight);
      sctx.save();
      sctx.globalCompositeOperation = "lighter";

      for (let i = localDust.length - 1; i >= 0; i -= 1) {
        const p = localDust[i];
        p.life -= p.decay * dt;
        if (p.life <= 0) {
          localDust.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        const a = Math.pow(p.life, 1.4) * (0.6 + 0.4 * Math.sin(now * 9 + p.phase)) * 0.92;
        sctx.fillStyle = `rgba(${p.rgb[0]}, ${p.rgb[1]}, ${p.rgb[2]}, ${a.toFixed(3)})`;
        sctx.beginPath();
        sctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        sctx.fill();
      }

      if (currentCueHasHearts) {
        heartSpawnTimer += dt;
        if (heartSpawnTimer >= 0.78) {
          heartSpawnTimer = 0;
          spawnFloatingHeart();
        }
      }

      for (let i = floatingHearts.length - 1; i >= 0; i -= 1) {
        const h = floatingHearts[i];
        h.life -= h.decay * dt;
        if (h.life <= 0) {
          floatingHearts.splice(i, 1);
          continue;
        }
        h.x += (h.vx + Math.sin(now * 2.4 + h.phase) * 8) * dt;
        h.y += h.vy * dt;
        const fadeIn = Math.min(1, (1 - h.life) * 5);
        const alpha = Math.pow(h.life, 1.35) * fadeIn * 0.72;
        drawMinimalHeart(sctx, h.x, h.y, h.size, h.rgb, alpha);
      }

      if (esStar.history.length >= 3) {
        drawTaperedRibbon(sctx, esStar.history, [255, 232, 156], [242, 172, 78], 3.1, 0.95, now, 1.1);
      }
      drawStarHead(esStar.x, esStar.y, starBloom, "gold", now, 0);

      if (enStar.history.length >= 3) {
        drawTaperedRibbon(sctx, enStar.history, [255, 204, 242], [188, 126, 255], 2.9, 0.95, now, 3.7);
      }
      drawStarHead(enStar.x, enStar.y, starBloom * 0.92, "rose", now, 2.2);

      sctx.restore();
    }

    rafId = window.requestAnimationFrame(tickStarLoop);
  }

  function startStarLoop() {
    if (active) return;
    active = true;
    lastNow = 0;
    currentCueIdx = -1;
    esStar.history.length = 0;
    enStar.history.length = 0;
    localDust.length = 0;
    floatingHearts.length = 0;
    heartSpawnTimer = 0;
    resizeLocalCanvas();
    setActiveCue(findCueForTime(audio ? audio.currentTime : 0));
    esStar.x = geom.esLeft;
    esStar.y = geom.esY;
    esStar.fromX = geom.esLeft;
    esStar.fromY = geom.esY;
    enStar.x = geom.enLeft;
    enStar.y = geom.enY;
    enStar.fromX = geom.enLeft;
    enStar.fromY = geom.enY;
    rafId = window.requestAnimationFrame(tickStarLoop);
  }

  function stopStarLoop() {
    active = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (sctx) sctx.clearRect(0, 0, cWidth, cHeight);
  }

  window.addEventListener("resize", () => {
    if (active) resizeLocalCanvas();
  });
  window.visualViewport?.addEventListener("resize", () => {
    if (active) resizeLocalCanvas();
  });

  function showOpenSkyLyrics() {
    if (!stage) return;
    finished = false;
    fallbackElapsed = 0;
    stage.hidden = false;
    gsap.set(stage, { opacity: 1 });

    bgMusic?.switchToDedicatedSong();
    startStarLoop();
  }

  // Show song intro card before transitioning to lyrics
  function show() {
    if (!introCard) {
      showOpenSkyLyrics();
      return;
    }

    if (introBtn) introBtn.disabled = false;
    introCard.hidden = false;
    gsap.set(introCard, { opacity: 0, scale: 0.96 });
    if (introInner) gsap.set(introInner, { opacity: 0, y: 10 });

    spawnCardFrameStars(
      () => introCard.getBoundingClientRect(),
      (fillProgress) => {
        gsap.to(introCard, {
          opacity: fillProgress,
          scale: 0.96 + fillProgress * 0.04,
          duration: 0.34,
          ease: "power2.out",
          overwrite: "auto"
        });
      },
      () => {
        gsap.to(introCard, { opacity: 1, scale: 1, duration: 0.36, ease: "power2.out", overwrite: "auto" });
        if (introInner) {
          gsap.to(introInner, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" });
        }
      },
      "gold"
    );
  }

  introBtn?.addEventListener("click", () => {
    if (introBtn) introBtn.disabled = true;
    const rect = introCard ? introCard.getBoundingClientRect() : null;
    collapseRectIntoStar(rect, "gold", () => {
      if (introCard) introCard.hidden = true;
      window.setTimeout(() => {
        showOpenSkyLyrics();
      }, 550);
    });
    if (introCard) {
      gsap.to(introCard, {
        opacity: 0,
        scale: 0.92,
        duration: 0.85,
        ease: "power2.in"
      });
    }
  });

  function hide(onDone) {
    stopStarLoop();
    if (!stage) {
      if (onDone) onDone();
      return;
    }

    const rect = lyricsStage ? lyricsStage.getBoundingClientRect() : stage.getBoundingClientRect();
    collapseRectIntoStar(rect, "gold", () => {
      stage.hidden = true;
      window.setTimeout(() => {
        if (onDone) onDone();
      }, 650);
    });

    gsap.to(stage, {
      opacity: 0,
      duration: 0.65,
      ease: "power2.in"
    });
  }

  audio?.addEventListener("ended", finishSongAndContinue);

  return { show, hide };
}
