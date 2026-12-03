import { gsap } from "gsap";
import { CONSTELLATION_MONTHS } from "./content.js?v=19";
import { emitArrivalBurst, emitMicroDust } from "./stars3d.js";
import {
  spawnCardFrameStars,
  spawnDroppingStarsToTargets,
  collapseRectIntoStar
} from "./starfall.js";

const HEART_ARCS_LANDSCAPE = [
  { a: 0, b: 1, d: "M 82 22 Q 69 24 68 47" },
  { a: 1, b: 2, d: "M 68 47 Q 69 69 100 86" },
  { a: 2, b: 3, d: "M 100 86 Q 131 69 132 47" },
  { a: 3, b: 4, d: "M 132 47 Q 131 24 118 22" },
  { a: 4, b: 5, d: "M 118 22 Q 107 20 100 34" },
  { a: 5, b: 0, d: "M 100 34 Q 93 20 82 22" }
];

const PORTRAIT_LAYOUT = [
  { targetX: 33, targetY: 14, startX: 22, startY: 77 },
  { targetX: 19, targetY: 34, startX: 50, startY: 79 },
  { targetX: 50, targetY: 63, startX: 78, startY: 77 },
  { targetX: 81, targetY: 34, startX: 22, startY: 92 },
  { targetX: 67, targetY: 14, startX: 50, startY: 94 },
  { targetX: 50, targetY: 25, startX: 78, startY: 92 }
];

const HEART_ARCS_PORTRAIT = [
  { a: 0, b: 1, d: "M 66 14 Q 38 15 38 34" },
  { a: 1, b: 2, d: "M 38 34 Q 40 52 100 63" },
  { a: 2, b: 3, d: "M 100 63 Q 160 52 162 34" },
  { a: 3, b: 4, d: "M 162 34 Q 162 15 134 14" },
  { a: 4, b: 5, d: "M 134 14 Q 112 12 100 25" },
  { a: 5, b: 0, d: "M 100 25 Q 88 12 66 14" }
];

function isPortraitArena() {
  return window.matchMedia?.("(orientation: portrait)").matches ?? window.innerHeight >= window.innerWidth;
}

// Initialize interactive heart constellation scene
export function initConstellationScene(onOpenLetter) {
  const stage = document.getElementById("constellation-stage");
  const headerCard = document.getElementById("constellation-header");
  const headerBody = headerCard ? headerCard.querySelector(".constellation-header-body") : null;
  const counterEl = document.getElementById("constellation-counter");
  const subtitleEl = document.getElementById("constellation-subtitle");
  const arena = document.getElementById("constellation-arena");
  const svgLines = document.getElementById("constellation-lines");
  const socketsWrap = document.getElementById("constellation-sockets");
  const nodesWrap = document.getElementById("constellation-nodes");
  const openLetterBtn = document.getElementById("open-letter-btn");

  const popup = document.getElementById("constellation-popup");
  const popupCard = popup ? popup.querySelector(".memory-popup-card") : null;
  const popupIcon = document.getElementById("constellation-popup-icon");
  const popupRoman = document.getElementById("constellation-popup-roman");
  const popupMonth = document.getElementById("constellation-popup-month");
  const popupRecuerdo = document.getElementById("constellation-popup-recuerdo");
  const popupTitle = document.getElementById("constellation-popup-title");
  const popupText = document.getElementById("constellation-popup-text");
  const popupDots = document.getElementById("constellation-popup-dots");
  const popupMeta = document.getElementById("constellation-popup-meta");
  const popupClose = document.getElementById("constellation-popup-close");

  const placed = new Set();
  const socketEls = [];
  const starEls = [];
  const guideEls = [];
  const edgeEls = [];

  let completed = false;
  let popupOpen = false;
  let pendingCompletionCelebrate = false;
  let lastLayoutPortrait = null;

  function getCoords(idx) {
    const item = CONSTELLATION_MONTHS[idx];
    if (isPortraitArena()) {
      const p = PORTRAIT_LAYOUT[idx] || item;
      return {
        targetX: p.targetX,
        targetY: p.targetY,
        startX: p.startX,
        startY: p.startY
      };
    }
    return {
      targetX: item.targetX,
      targetY: item.targetY,
      startX: item.startX,
      startY: item.startY
    };
  }

  function getActiveArcs() {
    return isPortraitArena() ? HEART_ARCS_PORTRAIT : HEART_ARCS_LANDSCAPE;
  }

  function openMemoryPopup(item, isFinalSnap = false) {
    if (!popup || !popupCard) return;
    popupOpen = true;
    const itemIdx = CONSTELLATION_MONTHS.indexOf(item);
    if (popupIcon) popupIcon.textContent = item.icon || "✨";
    if (popupRoman) popupRoman.textContent = item.roman || "";
    if (popupMonth) popupMonth.textContent = item.monthLabel;
    if (popupRecuerdo) {
      popupRecuerdo.textContent = `Recuerdo ${item.number} de ${CONSTELLATION_MONTHS.length}`;
    }
    if (popupTitle) popupTitle.textContent = item.title;
    if (popupText) popupText.textContent = item.memory;
    if (popupMeta) {
      popupMeta.textContent = "Anahí & Oliver";
    }
    if (popupDots) {
      popupDots.innerHTML = CONSTELLATION_MONTHS.map((_, i) => {
        const cls = [
          "memory-popup-dot",
          placed.has(i) ? "is-lit" : "",
          i === itemIdx ? "is-current" : ""
        ]
          .filter(Boolean)
          .join(" ");
        return `<span class="${cls}">✦</span>`;
      }).join("");
    }
    if (popupClose) {
      popupClose.textContent = "Cerrar";
    }

    popup.hidden = false;
    gsap.killTweensOf([popup, popupCard]);
    gsap.fromTo(popup, { opacity: 0 }, { opacity: 1, duration: 0.26, ease: "sine.out" });
    gsap.fromTo(
      popupCard,
      { opacity: 0, scale: 0.92, y: 14 },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        duration: 0.38,
        ease: "back.out(1.4)",
        onComplete: () => popupClose?.focus({ preventScroll: true })
      }
    );
  }

  function closeMemoryPopup() {
    if (!popup || !popupCard || !popupOpen) return;
    popupOpen = false;
    gsap.killTweensOf([popup, popupCard]);
    gsap.to(popupCard, { opacity: 0, scale: 0.95, y: 8, duration: 0.2, ease: "power2.in" });
    gsap.to(popup, {
      opacity: 0,
      duration: 0.22,
      ease: "sine.in",
      onComplete: () => {
        popup.hidden = true;
        if (pendingCompletionCelebrate) {
          pendingCompletionCelebrate = false;
          celebrateCompletion();
        }
      }
    });
  }

  popupClose?.addEventListener("click", closeMemoryPopup);
  popup?.addEventListener("click", (event) => {
    if (event.target === popup) closeMemoryPopup();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && popupOpen) closeMemoryPopup();
  });

  function celebrateCompletion() {
    stage?.classList.add("is-complete");
    if (subtitleEl) {
      subtitleEl.textContent = "Seis meses unidos en nuestro cielo. Nuestra carta ya está lista para abrirse.";
    }

    starEls.forEach((b, k) => {
      const r = b.getBoundingClientRect();
      setTimeout(() => {
        emitArrivalBurst(r.left + r.width * 0.5, r.top + r.height * 0.5, k % 2 === 0 ? 5 : 0);
      }, k * 90);
    });

    if (openLetterBtn) {
      openLetterBtn.hidden = false;
      gsap.fromTo(
        openLetterBtn,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.65, delay: 0.3, ease: "power2.out" }
      );
    }
  }

  function updateEdges() {
    edgeEls.forEach((edge) => {
      if (!edge.active && placed.has(edge.a) && placed.has(edge.b)) {
        edge.active = true;
        edge.glowPath.classList.add("is-lit");
        edge.corePath.classList.add("is-lit");
        gsap.to([edge.glowPath, edge.corePath], {
          strokeDashoffset: 0,
          duration: 0.72,
          ease: "power2.out"
        });
      }
    });
  }

  function snapStarIntoPlace(idx, starBtn) {
    if (placed.has(idx)) return;
    const item = CONSTELLATION_MONTHS[idx];
    const coords = getCoords(idx);
    placed.add(idx);

    starBtn.classList.remove("is-dragging");
    starBtn.classList.add("is-lit", "is-placed");
    socketEls[idx]?.classList.remove("is-target-hint");
    socketEls[idx]?.classList.add("is-filled");
    if (socketEls[idx]) {
      gsap.to(socketEls[idx], { opacity: 0, duration: 0.3, ease: "power2.out" });
    }

    gsap.to(starBtn, {
      left: `${coords.targetX}%`,
      top: `${coords.targetY}%`,
      duration: 0.32,
      ease: "back.out(1.6)",
      onComplete: () => {
        gsap.set(starBtn, { clearProps: "transform" });
        const rect = starBtn.getBoundingClientRect();
        emitArrivalBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, 5);
      }
    });

    updateEdges();

    if (counterEl) {
      counterEl.innerHTML = `<span class="icon-white">✨</span> Nuestros seis meses juntos · ${placed.size} / 6 <span class="icon-white">✨</span>`;
    }

    const isFinalSnap = placed.size === CONSTELLATION_MONTHS.length && !completed;
    if (isFinalSnap) {
      completed = true;
      pendingCompletionCelebrate = true;
    }

    window.setTimeout(() => {
      openMemoryPopup(item, isFinalSnap);
    }, 380);
  }

  // Attach pointer drag and magnetic snap handlers to a star
  function attachDragHandlers(idx, starBtn) {
    const item = CONSTELLATION_MONTHS[idx];
    let dragging = false;
    let pointerId = null;
    let lastClientX = 0;
    let lastClientY = 0;
    let lastDustTime = 0;

    starBtn.addEventListener("pointerdown", (event) => {
      if (popupOpen) return;

      if (placed.has(idx)) {
        const r = starBtn.getBoundingClientRect();
        emitArrivalBurst(r.left + r.width * 0.5, r.top + r.height * 0.5, 0);
        openMemoryPopup(item, false);
        return;
      }

      event.preventDefault();
      dragging = true;
      pointerId = event.pointerId;
      lastClientX = event.clientX;
      lastClientY = event.clientY;

      try {
        starBtn.setPointerCapture?.(pointerId);
      } catch {
      }
      starBtn.classList.add("is-dragging");
      socketEls[idx]?.classList.add("is-target-hint");
      gsap.killTweensOf(starBtn);
    });

    starBtn.addEventListener("pointermove", (event) => {
      if (!dragging || event.pointerId !== pointerId || !arena) return;

      const coords = getCoords(idx);
      const arenaRect = arena.getBoundingClientRect();
      const relX = Math.max(2, Math.min(98, ((event.clientX - arenaRect.left) / arenaRect.width) * 100));
      const relY = Math.max(4, Math.min(96, ((event.clientY - arenaRect.top) / arenaRect.height) * 100));

      starBtn.style.left = `${relX}%`;
      starBtn.style.top = `${relY}%`;

      const now = performance.now();
      if (now - lastDustTime > 26) {
        lastDustTime = now;
        const vx = (event.clientX - lastClientX) * 28;
        const vy = (event.clientY - lastClientY) * 28;
        emitMicroDust(event.clientX, event.clientY, vx, vy, 2.4, 2, 5);
      }
      lastClientX = event.clientX;
      lastClientY = event.clientY;

      const targetPxX = arenaRect.left + (coords.targetX / 100) * arenaRect.width;
      const targetPxY = arenaRect.top + (coords.targetY / 100) * arenaRect.height;
      const liveSnap = Math.max(36, Math.min(52, arenaRect.width * 0.085));
      const dist = Math.hypot(event.clientX - targetPxX, event.clientY - targetPxY);

      if (dist <= liveSnap) {
        dragging = false;
        if (starBtn.hasPointerCapture?.(pointerId)) {
          starBtn.releasePointerCapture?.(pointerId);
        }
        snapStarIntoPlace(idx, starBtn);
      }
    });

    const endDrag = (event) => {
      if (!dragging || event.pointerId !== pointerId || !arena) return;
      dragging = false;
      if (starBtn.hasPointerCapture?.(pointerId)) {
        starBtn.releasePointerCapture?.(pointerId);
      }
      starBtn.classList.remove("is-dragging");
      socketEls[idx]?.classList.remove("is-target-hint");

      const coords = getCoords(idx);
      const arenaRect = arena.getBoundingClientRect();
      const targetPxX = arenaRect.left + (coords.targetX / 100) * arenaRect.width;
      const targetPxY = arenaRect.top + (coords.targetY / 100) * arenaRect.height;
      const dropSnap = Math.max(52, Math.min(76, arenaRect.width * 0.12));
      const dist = Math.hypot(event.clientX - targetPxX, event.clientY - targetPxY);

      if (dist <= dropSnap) {
        snapStarIntoPlace(idx, starBtn);
      } else {
        gsap.to(starBtn, {
          left: `${coords.startX}%`,
          top: `${coords.startY}%`,
          duration: 0.45,
          ease: "power2.out",
          onComplete: () => gsap.set(starBtn, { clearProps: "transform" })
        });
      }
    };

    starBtn.addEventListener("pointerup", endDrag);
    starBtn.addEventListener("pointercancel", endDrag);
  }

  // Build heart arcs, sockets, and draggable stars
  function buildConstellation() {
    if (!svgLines || !socketsWrap || !nodesWrap) return;
    svgLines.innerHTML = "";
    socketsWrap.innerHTML = "";
    nodesWrap.innerHTML = "";
    socketEls.length = 0;
    starEls.length = 0;
    guideEls.length = 0;
    edgeEls.length = 0;
    lastLayoutPortrait = isPortraitArena();

    getActiveArcs().forEach(({ a, b, d }) => {
      const guide = document.createElementNS("http://www.w3.org/2000/svg", "path");
      guide.setAttribute("d", d);
      guide.setAttribute("class", "constellation-guide-line");
      svgLines.appendChild(guide);
      guideEls.push(guide);

      const glowPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
      glowPath.setAttribute("d", d);
      glowPath.setAttribute("class", "constellation-glow-line");
      svgLines.appendChild(glowPath);

      const corePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
      corePath.setAttribute("d", d);
      corePath.setAttribute("class", "constellation-active-line");
      svgLines.appendChild(corePath);

      const len = typeof corePath.getTotalLength === "function" ? corePath.getTotalLength() : 50;
      glowPath.style.strokeDasharray = `${len}`;
      glowPath.style.strokeDashoffset = `${len}`;
      corePath.style.strokeDasharray = `${len}`;
      corePath.style.strokeDashoffset = `${len}`;

      edgeEls.push({ a, b, glowPath, corePath, active: false });
    });

    CONSTELLATION_MONTHS.forEach((item, idx) => {
      const coords = getCoords(idx);
      const socket = document.createElement("div");
      socket.className = "constellation-socket";
      socket.style.left = `${coords.targetX}%`;
      socket.style.top = `${coords.targetY}%`;
      socket.innerHTML = `<span class="constellation-socket-num">${item.roman}</span>`;
      socketsWrap.appendChild(socket);
      socketEls.push(socket);

      const starBtn = document.createElement("button");
      starBtn.type = "button";
      starBtn.className = "constellation-star";
      starBtn.style.left = `${coords.startX}%`;
      starBtn.style.top = `${coords.startY}%`;
      starBtn.style.setProperty("--float-delay", `${(idx * 0.45).toFixed(2)}s`);
      starBtn.setAttribute("aria-label", `Arrastra la estrella ${item.roman} (${item.monthLabel}) a su lugar`);
      starBtn.innerHTML = `
        <span class="constellation-star-halo" aria-hidden="true"></span>
        <svg class="constellation-star-svg" viewBox="0 0 36 36" aria-hidden="true">
          <path d="M18 2 L20.6 15.4 L34 18 L20.6 20.6 L18 34 L15.4 20.6 L2 18 L15.4 15.4 Z" />
          <circle cx="18" cy="18" r="3.4" />
        </svg>
        <span class="constellation-star-num">${item.roman}</span>
      `;

      attachDragHandlers(idx, starBtn);
      nodesWrap.appendChild(starBtn);
      starEls.push(starBtn);
    });
  }

  // Sync sockets, arcs, and stars on orientation change
  function syncConstellationLayout() {
    if (!stage || stage.hidden || starEls.length === 0) return;
    const nowPortrait = isPortraitArena();
    if (nowPortrait === lastLayoutPortrait) return;
    lastLayoutPortrait = nowPortrait;

    const arcs = getActiveArcs();
    arcs.forEach(({ d }, idx) => {
      guideEls[idx]?.setAttribute("d", d);
      const edge = edgeEls[idx];
      if (!edge) return;
      edge.glowPath.setAttribute("d", d);
      edge.corePath.setAttribute("d", d);
      const len = typeof edge.corePath.getTotalLength === "function" ? edge.corePath.getTotalLength() : 50;
      edge.glowPath.style.strokeDasharray = `${len}`;
      edge.corePath.style.strokeDasharray = `${len}`;
      const offset = edge.active ? "0" : `${len}`;
      edge.glowPath.style.strokeDashoffset = offset;
      edge.corePath.style.strokeDashoffset = offset;
    });

    CONSTELLATION_MONTHS.forEach((_, idx) => {
      const coords = getCoords(idx);
      const socket = socketEls[idx];
      if (socket) {
        gsap.killTweensOf(socket);
        socket.style.left = `${coords.targetX}%`;
        socket.style.top = `${coords.targetY}%`;
        gsap.set(socket, { clearProps: "transform" });
      }
      const star = starEls[idx];
      if (star) {
        gsap.killTweensOf(star);
        const isPlaced = placed.has(idx);
        star.style.left = `${isPlaced ? coords.targetX : coords.startX}%`;
        star.style.top = `${isPlaced ? coords.targetY : coords.startY}%`;
        gsap.set(star, { clearProps: "transform" });
      }
    });
  }

  window.addEventListener("resize", syncConstellationLayout);
  window.visualViewport?.addEventListener("resize", syncConstellationLayout);

  // Reveal constellation stage sequentially
  function show() {
    if (!stage) return;
    stage.style.visibility = "hidden";
    stage.hidden = false;
    buildConstellation();
    gsap.set(stage, { opacity: 1, y: 0, scale: 1 });

    if (headerCard) gsap.set(headerCard, { opacity: 0, scale: 0.96 });
    if (headerBody) gsap.set(headerBody, { opacity: 0, y: 8 });
    if (svgLines) gsap.set(svgLines, { opacity: 1 });
    if (socketsWrap) gsap.set(socketsWrap, { opacity: 1 });
    guideEls.forEach((g) => gsap.set(g, { opacity: 0 }));
    socketEls.forEach((sk) => gsap.set(sk, { opacity: 0, scale: 0.38, xPercent: -50, yPercent: -50 }));
    starEls.forEach((s) => {
      s.style.pointerEvents = "none";
      gsap.set(s, { opacity: 0, scale: 0.35, xPercent: -50, yPercent: -50 });
    });

    void stage.offsetHeight;
    stage.style.visibility = "";

    const launchSideStars = () => {
      spawnDroppingStarsToTargets(
        () => {
          if (!arena) return [];
          const r = arena.getBoundingClientRect();
          return CONSTELLATION_MONTHS.map((_, idx) => {
            const c = getCoords(idx);
            return {
              x: r.left + (c.startX / 100) * r.width,
              y: r.top + (c.startY / 100) * r.height
            };
          });
        },
        (idx) => {
          const star = starEls[idx];
          if (!star) return;
          gsap.to(star, {
            opacity: 1,
            scale: 1,
            xPercent: -50,
            yPercent: -50,
            duration: 0.48,
            ease: "back.out(1.6)",
            onComplete: () => {
              gsap.set(star, { clearProps: "transform" });
              star.style.pointerEvents = "auto";
            }
          });
        },
        { baseDelay: 0.48, stagger: 0.42, dur: 0.92, theme: "cyan" }
      );
    };

    const launchHeartOutline = () => {
      spawnDroppingStarsToTargets(
        () => {
          if (!arena) return [];
          const r = arena.getBoundingClientRect();
          return CONSTELLATION_MONTHS.map((_, idx) => {
            const c = getCoords(idx);
            return {
              x: r.left + (c.targetX / 100) * r.width,
              y: r.top + (c.targetY / 100) * r.height
            };
          });
        },
        (idx) => {
          const socket = socketEls[idx];
          const guide = guideEls[idx];
          if (socket) {
            gsap.to(socket, {
              opacity: 1,
              scale: 1,
              xPercent: -50,
              yPercent: -50,
              duration: 0.56,
              ease: "back.out(1.5)",
              onComplete: () => {
                gsap.set(socket, { clearProps: "transform" });
                socket.classList.add("is-revealed");
              }
            });
          }
          if (guide) {
            gsap.to(guide, { opacity: 1, duration: 0.68, delay: 0.1, ease: "sine.out" });
          }
        },
        {
          baseDelay: 0.45,
          stagger: 0.46,
          dur: 0.95,
          theme: "gold",
          onAllLanded: launchSideStars
        }
      );
    };

    if (headerCard) {
      spawnCardFrameStars(
        () => headerCard.getBoundingClientRect(),
        (fillProgress) => {
          gsap.to(headerCard, {
            opacity: fillProgress,
            scale: 0.96 + fillProgress * 0.04,
            duration: 0.3,
            ease: "power2.out",
            overwrite: "auto"
          });
        },
        () => {
          gsap.to(headerCard, { opacity: 1, scale: 1, duration: 0.32, ease: "power2.out", overwrite: "auto" });
          if (headerBody) {
            gsap.to(headerBody, {
              opacity: 1,
              y: 0,
              duration: 0.52,
              ease: "power2.out",
              onComplete: launchHeartOutline
            });
          } else {
            launchHeartOutline();
          }
        },
        "cyan"
      );
    } else {
      launchHeartOutline();
    }
  }

  function hide(onDone) {
    if (!stage) {
      if (onDone) onDone();
      return;
    }

    const rect = arena ? arena.getBoundingClientRect() : stage.getBoundingClientRect();
    collapseRectIntoStar(rect, "gold", () => {
      stage.hidden = true;
      window.setTimeout(() => {
        if (onDone) onDone();
      }, 650);
    });

    gsap.to(stage, {
      opacity: 0,
      scale: 0.92,
      duration: 0.88,
      ease: "power2.in"
    });
  }

  openLetterBtn?.addEventListener("click", () => {
    if (openLetterBtn) openLetterBtn.disabled = true;
    hide(() => {
      if (typeof onOpenLetter === "function") onOpenLetter();
    });
  });

  return { show, hide };
}
