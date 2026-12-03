import { gsap } from "gsap";
import { initAurora, resizeAurora, renderAurora } from "./aurora.js";
import { updateAndDrawStarFireflies } from "./fireflies.js";
import { BLOOM_SPRITES } from "./sprites.js";
import {
  buildTextMorphs,
  getLetterTarget,
  revealLetterFromStar,
  drawOpeningCollapseToFirstStar,
  drawSixMonthsAndAuroraMorph
} from "./text-morph.js";
import {
  launchFirstBornStar,
  spawnStarToLetter,
  updateAndDrawDust,
  updateAndDrawFlybyComets
} from "./stars3d.js";
import {
  updateAndDrawFallingStars,
  spawnStarlightWriter,
  updateAndDrawWriterStars,
  collapseRectIntoStar
} from "./starfall.js";
import { updateAndDrawChristmasAtmosphere } from "./christmas.js";
import { initRiddleScene } from "./riddle-scene.js?v=16";
import { initConstellationScene } from "./constellation-scene.js?v=20";
import { initLetterScene } from "./letter-scene.js?v=26";
import { initSongScene } from "./song-scene.js?v=23";
import { initFinaleScene } from "./finale-scene.js?v=24";
import { initBackgroundMusic } from "./audio.js";

const auroraCanvas = document.getElementById("aurora-canvas");
const canvas = document.getElementById("starfall-canvas");
const ctx = canvas ? canvas.getContext("2d", { alpha: true }) : null;
const openingCard = document.getElementById("opening-card");
const startBtn = document.getElementById("start-btn");
const experienceEl = document.getElementById("app");
const brandWatermark = document.querySelector(".brand-watermark");
const brandRow = document.getElementById("brand-row");
const brandDate = document.getElementById("brand-date");
const riddleCardEl = document.getElementById("riddle-card");
const songCardEl = document.getElementById("song-card");
const TRACKED_SCENE_IDS = [
  "riddle-card",
  "constellation-stage",
  "envelope-stage",
  "letter-card",
  "song-intro-card",
  "finale-card"
];

let width = 0;
let height = 0;
let dpr = Math.min(window.devicePixelRatio || 1, 2);
let lastTime = 0;
let started = false;
let riddleShownYet = false;
let riddleScene = null;
let constellationScene = null;
let letterScene = null;
let songScene = null;
let finaleScene = null;
let bgMusic = null;

// Position brand watermark above the active scene card
function syncBrandPosition({ animate = false, previewTarget = null } = {}) {
  if (!brandWatermark || !experienceEl) return;

  const expRect = experienceEl.getBoundingClientRect();
  const expStyle = window.getComputedStyle(experienceEl);
  const padTop = parseFloat(expStyle.paddingTop) || 0;
  const padBottom = parseFloat(expStyle.paddingBottom) || 0;
  const availH = Math.max(0, expRect.height - padTop - padBottom);
  const brandH = brandWatermark.offsetHeight || 88;

  const isShortLandscape = window.innerHeight <= 540 && window.innerWidth > window.innerHeight;
  const isCompactLaptop = window.innerHeight <= 750 && window.innerWidth > window.innerHeight;
  const isNarrowPortrait = window.innerWidth <= 599 && window.innerHeight >= window.innerWidth;

  let minTop = 20;
  if (isShortLandscape) minTop = 8;
  else if (isCompactLaptop) minTop = 16;
  else if (isNarrowPortrait) minTop = 52;

  if (!previewTarget && songCardEl && !songCardEl.hidden) {
    const virtualLyricsH = isShortLandscape ? 130 : 210;
    const lyricsTop = expRect.top + padTop + Math.max(0, (availH - virtualLyricsH) * 0.5);
    const lyricsGap = isShortLandscape ? 18 : 38;
    const songTop = Math.round(Math.max(minTop, lyricsTop - lyricsGap - brandH));
    brandWatermark.style.transition = animate
      ? "top 0.6s cubic-bezier(0.22, 1, 0.36, 1)"
      : "none";
    brandWatermark.style.top = `${songTop}px`;
    return;
  }

  let target = previewTarget;
  if (!target) {
    for (let i = 0; i < TRACKED_SCENE_IDS.length; i += 1) {
      const candidate = document.getElementById(TRACKED_SCENE_IDS[i]);
      if (candidate && !candidate.hidden) {
        target = candidate;
        break;
      }
    }
  }
  if (!target) return;

  let cardH = 0;
  let crestProtrusion = 0;
  const wasHidden = target.hidden;
  const prevVis = target.style.visibility;
  if (wasHidden) {
    target.style.visibility = "hidden";
    target.hidden = false;
  }
  cardH = target.offsetHeight;
  const crest = target.querySelector(".card-crest");
  if (crest) {
    const cTop = parseFloat(window.getComputedStyle(crest).top);
    if (Number.isFinite(cTop) && cTop < 0) {
      crestProtrusion = Math.abs(cTop);
    }
  }
  if (wasHidden) {
    target.hidden = true;
    target.style.visibility = prevVis;
  }
  if (cardH <= 0) return;

  const restingTop = expRect.top + padTop + Math.max(0, (availH - cardH) * 0.5);
  const visualTop = restingTop - crestProtrusion;

  let gap = crestProtrusion > 0 ? 14 : 20;
  if (isShortLandscape) {
    gap = crestProtrusion > 0 ? 8 : 12;
  } else if (isCompactLaptop) {
    gap = crestProtrusion > 0 ? 12 : 16;
  } else if (isNarrowPortrait) {
    gap = crestProtrusion > 0 ? 12 : 16;
  }

  const desiredTop = Math.round(Math.max(minTop, visualTop - gap - brandH));
  brandWatermark.style.transition = animate
    ? "top 0.6s cubic-bezier(0.22, 1, 0.36, 1)"
    : "none";
  brandWatermark.style.top = `${desiredTop}px`;
}

const state = {
  skyPulse: 0.14,
  firefliesAlpha: 0,
  collapseAlpha: 0,
  collapseProgress: 0,
  firstStarCore: 0,
  birthRipple: 0,
  morphProgress: 0,
  auroraAlpha: 0,
  auroraSpread: 0,
  starfallAlpha: 0,
  christmasAlpha: 0
};

function revealOpeningScene() {
  gsap.to(state, { firefliesAlpha: 0.88, christmasAlpha: 0.72, duration: 1.6, ease: "sine.out" });

  if (!openingCard) return;
  gsap.fromTo(
    openingCard,
    { opacity: 0, y: 22, scale: 0.96 },
    { opacity: 1, y: 0, scale: 1, duration: 1.4, delay: 0.3, ease: "power2.out" }
  );
}

function revealElementWithStarlight(el, options) {
  if (!el) return;
  el.style.opacity = "1";
  el.style.clipPath = "inset(-28px 100% -28px -28px)";

  spawnStarlightWriter(
    () => el.getBoundingClientRect(),
    options,
    (progress) => {
      const rightInset = Math.max(0, (1 - progress) * 100);
      el.style.clipPath = `inset(-28px ${rightInset.toFixed(2)}% -28px -28px)`;
    },
    () => {
      el.style.clipPath = "none";
      el.style.opacity = "1";
    }
  );
}

// Run opening animation timeline from start card to riddle scene
function runOpeningSequence() {
  if (started) return;
  started = true;
  if (startBtn) startBtn.disabled = true;

  bgMusic?.start();

  const tl = gsap.timeline();

  if (openingCard) {
    tl.to(
      openingCard,
      {
        opacity: 0,
        scale: 0.94,
        y: -8,
        duration: 0.85,
        ease: "power2.inOut",
        onComplete: () => {
          openingCard.hidden = true;
          document.body.classList.add("is-started");
          syncBrandPosition({ animate: false, previewTarget: riddleCardEl });
        }
      },
      0.0
    );
  }

  tl.to(state, { collapseAlpha: 1, duration: 0.45, ease: "sine.out" }, 0.15);
  tl.to(state, { collapseProgress: 1, duration: 2.05, ease: "power2.inOut" }, 0.25);
  tl.to(state, { firstStarCore: 1, skyPulse: 0.45, duration: 1.05, ease: "power2.inOut" }, 1.25);

  tl.call(() => {
    launchFirstBornStar(width, height);
    state.firstStarCore = 0;
    state.collapseAlpha = 0;
  }, [], 2.42);
  tl.to(state, { birthRipple: 1, duration: 1.15, ease: "power2.out" }, 2.42);

  tl.to(state, { firefliesAlpha: 1, duration: 1.8, ease: "sine.out" }, 3.5);
  tl.to(state, { skyPulse: 0.72, duration: 5.5, ease: "sine.inOut" }, 3.8);

  for (let m = 0; m < 6; m += 1) {
    const launchAt = 3.8 + m * 0.92;
    tl.call(() => {
      const target = getLetterTarget(m);
      spawnStarToLetter(m, target, width, height, () => {
        revealLetterFromStar(m);
      });
    }, [], launchAt);
  }

  tl.to(state, { morphProgress: 1, duration: 4.3, ease: "power2.inOut" }, 11.5);
  tl.to(state, { auroraAlpha: 1, skyPulse: 0.95, duration: 2.9, ease: "sine.inOut" }, 12.1);
  tl.to(state, { auroraSpread: 1, duration: 3.8, ease: "power2.inOut" }, 12.1);

  tl.to(state, { starfallAlpha: 1, christmasAlpha: 1, duration: 3.0, ease: "sine.out" }, 15.8);

  tl.call(
    () => {
      syncBrandPosition({ animate: false, previewTarget: riddleCardEl });
      revealElementWithStarlight(brandRow, {
        duration: 2.45,
        sprite: BLOOM_SPRITES.whiteBlue,
        tailRgb: [126, 240, 255],
        tailSecondaryRgb: [62, 152, 255],
        bloomSize: 52,
        dustBias: 0
      });
    },
    [],
    16.05
  );

  tl.call(
    () => {
      revealElementWithStarlight(brandDate, {
        duration: 2.25,
        sprite: BLOOM_SPRITES.mint,
        tailRgb: [132, 248, 224],
        tailSecondaryRgb: [48, 170, 255],
        bloomSize: 42,
        dustBias: 4
      });
    },
    [],
    18.15
  );

  tl.call(() => {
    riddleShownYet = true;
    riddleScene?.show();
  }, [], 20.85);
}

// Main animation frame loop
function render(nowMs) {
  if (!ctx) return;
  const now = nowMs * 0.001;
  const dt = lastTime ? Math.min(0.05, now - lastTime) : 0.016;
  lastTime = now;

  renderAurora(now, state.skyPulse, state.auroraAlpha, state.auroraSpread);

  ctx.clearRect(0, 0, width, height);
  updateAndDrawStarFireflies(ctx, width, height, state.firefliesAlpha, now, dt, state.auroraAlpha);
  updateAndDrawChristmasAtmosphere(ctx, width, height, state.christmasAlpha, now, dt, state.auroraAlpha);
  updateAndDrawFallingStars(ctx, width, height, state.starfallAlpha, now, dt);
  drawOpeningCollapseToFirstStar(ctx, width, height, state, now);
  drawSixMonthsAndAuroraMorph(ctx, width, height, state, now);
  updateAndDrawDust(ctx, now, dt);
  updateAndDrawFlybyComets(ctx, width, height, now, dt);
  updateAndDrawWriterStars(ctx, width, height, now, dt);

  requestAnimationFrame(render);
}

function resize() {
  if (!canvas || !ctx) return;
  width = window.innerWidth;
  height = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);

  resizeAurora(width, height);

  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  buildTextMorphs(width, height);
  if (started) {
    syncBrandPosition({
      animate: false,
      previewTarget: !riddleShownYet ? riddleCardEl : null
    });
  }
}

function attachBrandPositionObservers() {
  if (!experienceEl || !brandWatermark) return;

  if (typeof MutationObserver !== "undefined") {
    const mo = new MutationObserver(() => {
      if (!started) return;
      window.requestAnimationFrame(() => syncBrandPosition({ animate: true }));
    });
    const observed = [...TRACKED_SCENE_IDS, "song-card"];
    for (let i = 0; i < observed.length; i += 1) {
      const el = document.getElementById(observed[i]);
      if (el) {
        mo.observe(el, { attributes: true, attributeFilter: ["hidden"] });
      }
    }
  }

  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver((entries) => {
      if (!started) return;
      for (let i = 0; i < entries.length; i += 1) {
        const target = entries[i].target;
        if (target && !target.hidden) {
          syncBrandPosition({ animate: true });
          break;
        }
      }
    });
    for (let i = 0; i < TRACKED_SCENE_IDS.length; i += 1) {
      const el = document.getElementById(TRACKED_SCENE_IDS[i]);
      if (el) ro.observe(el);
    }
  }
}

// Initialize canvases, audio, and scenes
async function boot() {
  if (!canvas || !ctx) return;
  initAurora(auroraCanvas);

  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600))
      ]);
    } catch {
    }
  }
  resize();
  attachBrandPositionObservers();
  window.addEventListener("resize", resize);
  window.visualViewport?.addEventListener("resize", resize);
  bgMusic = initBackgroundMusic();

  finaleScene = initFinaleScene(bgMusic);
  songScene = initSongScene(bgMusic, () => {
    finaleScene?.show();
  });
  letterScene = initLetterScene(() => {
    songScene?.show();
  });
  constellationScene = initConstellationScene(() => {
    letterScene?.show();
  });
  riddleScene = initRiddleScene(({ card }) => {
    window.setTimeout(() => {
      const rect = card ? card.getBoundingClientRect() : null;
      collapseRectIntoStar(rect, "cyan", () => {
        if (card) card.hidden = true;
        window.setTimeout(() => {
          constellationScene?.show();
        }, 650);
      });
      if (card) {
        gsap.to(card, {
          opacity: 0,
          scale: 0.92,
          duration: 0.88,
          ease: "power2.in"
        });
      }
    }, 220);
  });

  startBtn?.addEventListener("click", runOpeningSequence);
  revealOpeningScene();
  requestAnimationFrame(render);
}

boot();
