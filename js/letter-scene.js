import { gsap } from "gsap";
import { SINGLE_LETTER } from "./content.js?v=26";
import { BLOOM_SPRITES, DUST_RGB } from "./sprites.js";
import { drawTaperedRibbon, emitArrivalBurst } from "./stars3d.js";
import { spawnCardFrameStars, collapseRectIntoStar } from "./starfall.js";

const CANVAS_PAD = 12;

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

function calligraphyEase(t) {
  const sine = 0.5 - 0.5 * Math.cos(Math.PI * t);
  return 0.42 * t + 0.58 * sine;
}

// Initialize wax-sealed envelope and calligraphy star letter scene
export function initLetterScene(onFinishLetter) {
  const envelopeStage = document.getElementById("envelope-stage");
  const envelopeBtn = document.getElementById("royal-envelope");
  const envelopeHint = document.getElementById("envelope-hint");

  const card = document.getElementById("letter-card");
  const cardInner = card ? card.querySelector(".letter-card-inner") : null;
  const starCanvas = document.getElementById("letter-star-canvas");
  const sctx = starCanvas ? starCanvas.getContext("2d", { alpha: true }) : null;
  const eyebrowEl = document.getElementById("letter-eyebrow");
  const titleEl = document.getElementById("letter-title");
  const scrollBox = document.getElementById("letter-scroll");
  const bodyEl = document.getElementById("letter-paragraphs");
  const signatureEl = document.getElementById("letter-signature");
  const skipHint = document.getElementById("letter-skip-hint");
  const finishBtn = document.getElementById("letter-finish-btn");

  let envelopeOpened = false;
  let typingDone = false;
  let active = false;
  let rafId = null;
  let lastNow = 0;

  let cWidth = 1;
  let cHeight = 1;
  let builtWidth = 0;
  const localDust = [];
  const star = { x: 80, y: 80, history: [], dustTimer: 0 };

  let lineQueue = [];
  let lineIdx = 0;
  let phase = "idle";
  let phaseElapsed = 0;
  let exitFrom = { x: 80, y: 80 };

  function resizeLocalCanvas() {
    if (!starCanvas || !sctx || !cardInner) return;
    const rect = cardInner.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    cWidth = rect.width + CANVAS_PAD * 2;
    cHeight = rect.height + CANVAS_PAD * 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    starCanvas.width = Math.max(1, Math.floor(cWidth * dpr));
    starCanvas.height = Math.max(1, Math.floor(cHeight * dpr));
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function stopStarLoop() {
    active = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (scrollBox) gsap.killTweensOf(scrollBox);
    localDust.length = 0;
    star.history.length = 0;
    if (sctx) sctx.clearRect(0, 0, cWidth, cHeight);
  }

  function emitLocalSpark(x, y, vx, vy) {
    if (localDust.length > 220) localDust.shift();
    const ang = Math.random() * Math.PI * 2;
    const spd = 6 + Math.random() * 18;
    const isCyan = Math.random() < 0.25;
    localDust.push({
      x: x + (Math.random() - 0.5) * 3,
      y: y + (Math.random() - 0.5) * 3,
      vx: -vx * 0.08 + Math.cos(ang) * spd,
      vy: -vy * 0.08 + Math.sin(ang) * spd,
      r: 0.65 + Math.random() * 1.1,
      rgb: isCyan ? DUST_RGB[0] : [255, 232, 162],
      life: 1,
      decay: 1.05 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2
    });
  }

  function drawStarHead(x, y, bloom, now, alpha = 1) {
    if (!sctx || alpha <= 0.01) return;
    const pulse = 0.93 + 0.07 * Math.sin(now * 8);
    const sz = bloom * pulse;

    sctx.globalAlpha = 0.96 * alpha;
    sctx.drawImage(BLOOM_SPRITES.coral, x - sz * 0.5, y - sz * 0.5, sz, sz);
    sctx.drawImage(BLOOM_SPRITES.whiteBlue, x - sz * 0.34, y - sz * 0.34, sz * 0.68, sz * 0.68);

    const arm = sz * 0.54;
    const hGrad = sctx.createLinearGradient(x - arm, y, x + arm, y);
    hGrad.addColorStop(0, "rgba(255, 236, 178, 0)");
    hGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(0.96 * alpha).toFixed(3)})`);
    hGrad.addColorStop(1, "rgba(255, 236, 178, 0)");
    sctx.fillStyle = hGrad;
    sctx.beginPath();
    sctx.ellipse(x, y, arm, 1.6, 0, 0, Math.PI * 2);
    sctx.fill();

    const vArm = arm * 0.74;
    const vGrad = sctx.createLinearGradient(x, y - vArm, x, y + vArm);
    vGrad.addColorStop(0, "rgba(255, 236, 178, 0)");
    vGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(0.9 * alpha).toFixed(3)})`);
    vGrad.addColorStop(1, "rgba(255, 236, 178, 0)");
    sctx.fillStyle = vGrad;
    sctx.beginPath();
    sctx.ellipse(x, y, 1.35, vArm, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.globalAlpha = 1;
  }

  // Split a text block into wrapped visual line elements
  function splitElementIntoVisualLines(containerEl, text, alignRight = false) {
    if (!containerEl) return [];
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];

    containerEl.innerHTML = "";
    const probes = [];
    words.forEach((word, idx) => {
      if (idx > 0) containerEl.appendChild(document.createTextNode(" "));
      const probe = document.createElement("span");
      probe.textContent = word;
      containerEl.appendChild(probe);
      probes.push({ word, probe });
    });

    const groups = [];
    let currentLine = [];
    let currentTop = null;

    probes.forEach(({ word, probe }) => {
      const top = probe.getBoundingClientRect().top;
      if (currentTop === null || Math.abs(top - currentTop) <= 4) {
        if (currentTop === null) currentTop = top;
        currentLine.push(word);
      } else {
        groups.push(currentLine.join(" "));
        currentLine = [word];
        currentTop = top;
      }
    });
    if (currentLine.length > 0) {
      groups.push(currentLine.join(" "));
    }

    containerEl.innerHTML = "";
    const lineEls = [];
    groups.forEach((lineText) => {
      const row = document.createElement("span");
      row.className = alignRight ? "letter-line-row letter-line-row--right" : "letter-line-row";

      const lineSpan = document.createElement("span");
      lineSpan.className = "letter-line";
      lineSpan.textContent = lineText;
      lineSpan.style.clipPath = "inset(-14px 100% -14px -14px)";

      row.appendChild(lineSpan);
      containerEl.appendChild(row);
      lineEls.push(lineSpan);
    });

    return lineEls;
  }

  function restoreNaturalText() {
    if (titleEl) titleEl.textContent = SINGLE_LETTER.title;
    if (bodyEl) {
      bodyEl.innerHTML = "";
      SINGLE_LETTER.paragraphs.forEach((para) => {
        const p = document.createElement("p");
        p.textContent = para;
        bodyEl.appendChild(p);
      });
    }
    if (signatureEl) {
      signatureEl.textContent = SINGLE_LETTER.signature;
      signatureEl.hidden = false;
    }
  }

  function buildVisualLines() {
    if (!eyebrowEl || !titleEl || !bodyEl || !signatureEl) return [];
    eyebrowEl.textContent = SINGLE_LETTER.eyebrow;
    if (scrollBox) scrollBox.scrollTop = 0;

    signatureEl.hidden = false;
    if (finishBtn) finishBtn.hidden = true;
    if (skipHint) skipHint.hidden = false;

    const queue = [];

    const titleLines = splitElementIntoVisualLines(titleEl, SINGLE_LETTER.title, false);
    titleLines.forEach((el, idx) => {
      queue.push({
        el,
        isTitle: true,
        isParaEnd: idx === titleLines.length - 1,
        isSignature: false
      });
    });

    bodyEl.innerHTML = "";
    SINGLE_LETTER.paragraphs.forEach((para) => {
      const p = document.createElement("p");
      bodyEl.appendChild(p);
      const pLines = splitElementIntoVisualLines(p, para, false);
      pLines.forEach((el, idx) => {
        queue.push({
          el,
          isTitle: false,
          isParaEnd: idx === pLines.length - 1,
          isSignature: false
        });
      });
    });

    const sigLines = splitElementIntoVisualLines(signatureEl, SINGLE_LETTER.signature, true);
    sigLines.forEach((el, idx) => {
      queue.push({
        el,
        isTitle: false,
        isParaEnd: idx === sigLines.length - 1,
        isSignature: true
      });
    });

    builtWidth = cardInner ? cardInner.clientWidth : 0;
    return queue;
  }

  function getLineGeom(el) {
    if (!cardInner || !el) return { left: 80, right: 240, y: 80, width: 160 };
    const innerRect = cardInner.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const left = Math.max(CANVAS_PAD - 8, r.left - innerRect.left + CANVAS_PAD - 4);
    const right = Math.min(cWidth - CANVAS_PAD + 12, r.right - innerRect.left + CANVAS_PAD + 8);
    const y = r.top - innerRect.top + r.height * 0.54 + CANVAS_PAD;
    return {
      left,
      right,
      y,
      width: Math.max(36, r.width)
    };
  }

  function ensureLineVisible(item) {
    if (!item || item.isTitle || !scrollBox || !item.el) return;
    const boxRect = scrollBox.getBoundingClientRect();
    const elRect = item.el.getBoundingClientRect();
    if (elRect.bottom > boxRect.bottom - 16) {
      const targetTop = scrollBox.scrollTop + (elRect.bottom - (boxRect.bottom - 22));
      gsap.to(scrollBox, {
        scrollTop: targetTop,
        duration: 0.58,
        ease: "sine.inOut",
        overwrite: "auto"
      });
    }
  }

  function finalizeWrittenLetter() {
    typingDone = true;
    stopStarLoop();
    restoreNaturalText();

    if (skipHint) skipHint.hidden = true;
    if (finishBtn) {
      finishBtn.hidden = false;
      gsap.fromTo(
        finishBtn,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.65, ease: "power2.out" }
      );
    }

    if (card) {
      const r = card.getBoundingClientRect();
      emitArrivalBurst(r.right - 36, r.bottom - 36, 5);
    }
  }

  function finishWritingInstantly() {
    if (typingDone) return;
    typingDone = true;
    stopStarLoop();
    restoreNaturalText();

    if (skipHint) skipHint.hidden = true;
    if (signatureEl) {
      gsap.fromTo(signatureEl, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" });
    }
    if (finishBtn) {
      finishBtn.hidden = false;
      gsap.fromTo(
        finishBtn,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.55, delay: 0.15, ease: "power2.out" }
      );
    }
    if (scrollBox) {
      scrollBox.scrollTo({ top: scrollBox.scrollHeight, behavior: "smooth" });
    }
    if (card) {
      const r = card.getBoundingClientRect();
      emitArrivalBurst(r.right - 36, r.bottom - 36, 5);
    }
  }

  function tickStarLoop(nowMs) {
    if (!active || typingDone) return;
    const now = nowMs * 0.001;
    const dt = lastNow ? Math.min(0.05, now - lastNow) : 0.016;
    lastNow = now;
    phaseElapsed += dt;

    let nextX = star.x;
    let nextY = star.y;
    let starAlpha = 1;

    if (phase === "enter") {
      const item = lineQueue[lineIdx];
      if (!item) {
        finalizeWrittenLetter();
        return;
      }
      const g = getLineGeom(item.el);
      const enterDur = 0.72;
      const rawU = Math.min(1, phaseElapsed / enterDur);
      const u = easeInOutQuad(rawU);
      const startPt = { x: Math.max(18, g.left - 36), y: Math.max(18, g.y - 26) };
      const endPt = { x: g.left, y: g.y };
      nextX = startPt.x + (endPt.x - startPt.x) * u;
      nextY = startPt.y + (endPt.y - startPt.y) * u;
      starAlpha = Math.min(1, rawU * 2.2);

      if (rawU >= 1) {
        phase = "write";
        phaseElapsed = 0;
        item.el.classList.add("is-writing");
      }
    } else if (phase === "write") {
      const item = lineQueue[lineIdx];
      if (!item) {
        finalizeWrittenLetter();
        return;
      }
      const g = getLineGeom(item.el);
      const writeDur = item.isTitle
        ? 1.75
        : item.isSignature
          ? 1.95
          : Math.max(1.5, Math.min(2.75, g.width / 195));
      const rawU = Math.min(1, phaseElapsed / writeDur);
      const u = calligraphyEase(rawU);

      nextX = g.left + (g.right - g.left) * u;
      nextY = g.y + Math.sin(u * Math.PI * 2) * 1.1;

      item.el.style.clipPath = `inset(-14px ${Math.max(0, (1 - u) * 100).toFixed(2)}% -14px -14px)`;

      if (rawU >= 1) {
        item.el.classList.remove("is-writing");
        item.el.classList.add("is-written");
        item.el.style.clipPath = "none";

        if (item.isParaEnd && card) {
          const r = card.getBoundingClientRect();
          emitArrivalBurst(
            lineIdx % 2 === 0 ? r.right - 14 : r.left + 14,
            Math.max(r.top + 40, Math.min(r.bottom - 30, r.top + (g.y - CANVAS_PAD))),
            5
          );
        }

        if (lineIdx + 1 < lineQueue.length) {
          lineIdx += 1;
          ensureLineVisible(lineQueue[lineIdx]);
          phase = "return";
          phaseElapsed = 0;
        } else {
          exitFrom = { x: g.right, y: g.y };
          phase = "exit";
          phaseElapsed = 0;
        }
      }
    } else if (phase === "return") {
      const prevItem = lineQueue[lineIdx - 1];
      const nextItem = lineQueue[lineIdx];
      if (!nextItem) {
        finalizeWrittenLetter();
        return;
      }
      const gPrev = prevItem ? getLineGeom(prevItem.el) : null;
      const gNext = getLineGeom(nextItem.el);
      const startPt = gPrev ? { x: gPrev.right, y: gPrev.y } : { x: star.x, y: star.y };
      const returnDur = prevItem?.isParaEnd ? 0.88 : 0.62;
      const rawU = Math.min(1, phaseElapsed / returnDur);
      const u = easeInOutQuad(rawU);

      const midY = (startPt.y + gNext.y) * 0.5 + 12;
      const p0 = startPt;
      const p1 = { x: Math.min(cWidth - 18, startPt.x + 16), y: midY };
      const p2 = { x: Math.max(18, gNext.left - 22), y: midY };
      const p3 = { x: gNext.left, y: gNext.y };

      const pt = cubicBezier(p0, p1, p2, p3, u);
      nextX = pt.x;
      nextY = pt.y;

      if (rawU >= 1) {
        phase = "write";
        phaseElapsed = 0;
        nextItem.el.classList.add("is-writing");
      }
    } else if (phase === "exit") {
      const exitDur = 0.85;
      const rawU = Math.min(1, phaseElapsed / exitDur);
      const u = easeInOutQuad(rawU);
      const p0 = exitFrom;
      const p1 = { x: exitFrom.x + 28, y: exitFrom.y - 10 };
      const p2 = { x: exitFrom.x + 56, y: exitFrom.y - 42 };
      const p3 = { x: Math.min(cWidth - 12, exitFrom.x + 76), y: Math.max(12, exitFrom.y - 68) };
      const pt = cubicBezier(p0, p1, p2, p3, u);
      nextX = pt.x;
      nextY = pt.y;
      starAlpha = Math.max(0, 1 - rawU);

      if (rawU >= 1) {
        finalizeWrittenLetter();
        return;
      }
    }

    const vx = (nextX - star.x) / Math.max(dt, 0.004);
    const vy = (nextY - star.y) / Math.max(dt, 0.004);
    star.x = nextX;
    star.y = nextY;

    star.history.push({ x: star.x, y: star.y, scale: 0.72 });
    if (star.history.length > 30) star.history.shift();

    star.dustTimer += dt;
    if (star.dustTimer >= 0.028 && starAlpha > 0.15) {
      star.dustTimer = 0;
      emitLocalSpark(star.x, star.y, vx, vy);
    }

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

      if (star.history.length >= 3) {
        drawTaperedRibbon(sctx, star.history, [255, 232, 158], [238, 174, 86], 2.8, 0.95 * starAlpha, now, 2.4);
      }
      const starBloom = window.innerWidth <= 680 ? 42 : 50;
      drawStarHead(star.x, star.y, starBloom, now, starAlpha);

      sctx.restore();
    }

    rafId = window.requestAnimationFrame(tickStarLoop);
  }

  function prepareLetterForWriting() {
    typingDone = false;
    stopStarLoop();
    lineQueue = buildVisualLines();
    resizeLocalCanvas();
  }

  function beginStarWritingLoop() {
    if (lineQueue.length === 0) {
      finalizeWrittenLetter();
      return;
    }

    lineIdx = 0;
    phase = "enter";
    phaseElapsed = 0;

    const g0 = getLineGeom(lineQueue[0].el);
    star.x = Math.max(18, g0.left - 36);
    star.y = Math.max(18, g0.y - 26);
    lastNow = 0;
    active = true;
    rafId = window.requestAnimationFrame(tickStarLoop);
  }

  function handleResize() {
    if (!active || typingDone || !cardInner) return;
    resizeLocalCanvas();
    if (Math.abs(cardInner.clientWidth - builtWidth) > 18) {
      finishWritingInstantly();
    }
  }

  window.addEventListener("resize", handleResize);
  window.visualViewport?.addEventListener("resize", handleResize);

  // Unfold letter card and begin starlight calligraphy reveal
  function unfoldLetterFromEnvelope() {
    if (!card) return;
    card.hidden = false;
    if (finishBtn) {
      finishBtn.hidden = true;
      finishBtn.disabled = false;
    }
    if (skipHint) skipHint.hidden = false;
    if (cardInner) gsap.set(cardInner, { opacity: 1, y: 0 });

    prepareLetterForWriting();

    gsap.killTweensOf(card);
    gsap.fromTo(
      card,
      { opacity: 0, y: 48, scale: 0.84 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.92,
        delay: 0.1,
        ease: "power3.out",
        clearProps: "transform",
        onComplete: () => {
          resizeLocalCanvas();
          beginStarWritingLoop();
        }
      }
    );
  }

  function show() {
    if (!envelopeStage || !envelopeBtn) {
      unfoldLetterFromEnvelope();
      return;
    }

    envelopeOpened = false;
    envelopeBtn.disabled = false;
    envelopeBtn.classList.remove("is-open", "is-floating");
    envelopeStage.hidden = false;
    gsap.set(envelopeStage, { opacity: 1, y: 0, scale: 1 });
    gsap.set(envelopeBtn, { opacity: 0, scale: 0.95 });
    if (envelopeHint) gsap.set(envelopeHint, { opacity: 0, y: 10 });

    spawnCardFrameStars(
      () => envelopeBtn.getBoundingClientRect(),
      (fillProgress) => {
        gsap.to(envelopeBtn, {
          opacity: fillProgress,
          scale: 0.95 + fillProgress * 0.05,
          duration: 0.34,
          ease: "power2.out",
          overwrite: "auto"
        });
      },
      () => {
        gsap.to(envelopeBtn, {
          opacity: 1,
          scale: 1,
          duration: 0.36,
          ease: "power2.out",
          overwrite: "auto",
          onComplete: () => {
            gsap.set(envelopeBtn, { clearProps: "transform" });
            if (!envelopeOpened) envelopeBtn.classList.add("is-floating");
          }
        });
        if (envelopeHint) {
          gsap.to(envelopeHint, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" });
        }
      },
      "gold"
    );
  }

  function handleEnvelopeOpen() {
    if (envelopeOpened || !envelopeBtn || !envelopeStage) return;
    envelopeOpened = true;
    envelopeBtn.disabled = true;
    envelopeBtn.classList.remove("is-floating");
    envelopeBtn.classList.add("is-open");

    const rect = envelopeBtn.getBoundingClientRect();
    emitArrivalBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.55, 5);

    if (envelopeHint) {
      gsap.to(envelopeHint, { opacity: 0, y: 6, duration: 0.32, ease: "power2.in" });
    }

    window.setTimeout(() => {
      unfoldLetterFromEnvelope();
      gsap.to(envelopeStage, {
        opacity: 0,
        y: 42,
        scale: 0.95,
        duration: 0.68,
        ease: "power2.inOut",
        onComplete: () => {
          envelopeStage.hidden = true;
          gsap.set(envelopeStage, { clearProps: "y,scale" });
        }
      });
    }, 1150);
  }

  function hide(onDone) {
    stopStarLoop();
    if (!card) {
      if (onDone) onDone();
      return;
    }

    const rect = card.getBoundingClientRect();
    collapseRectIntoStar(rect, "gold", () => {
      card.hidden = true;
      window.setTimeout(() => {
        if (onDone) onDone();
      }, 650);
    });

    gsap.to(card, {
      opacity: 0,
      scale: 0.92,
      duration: 0.88,
      ease: "power2.in"
    });
  }

  envelopeBtn?.addEventListener("click", handleEnvelopeOpen);
  scrollBox?.addEventListener("click", () => {
    if (!typingDone) finishWritingInstantly();
  });
  skipHint?.addEventListener("click", () => {
    if (!typingDone) finishWritingInstantly();
  });

  finishBtn?.addEventListener("click", () => {
    if (finishBtn) finishBtn.disabled = true;
    hide(() => {
      if (typeof onFinishLetter === "function") onFinishLetter();
    });
  });

  return { show, hide };
}
