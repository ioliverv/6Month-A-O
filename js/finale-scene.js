import { gsap } from "gsap";
import { RELATIONSHIP_START, WISH_PROMISE } from "./content.js?v=24";
import {
  launchWishShootingStar,
  spawnCardFrameStars,
  collapseRectIntoStar
} from "./starfall.js";
import { emitArrivalBurst } from "./stars3d.js";

// Pad single-digit counter values
function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

export function initFinaleScene(bgMusic = null) {
  const card = document.getElementById("finale-card");
  const cardInner = card ? card.querySelector(".finale-card-inner") : null;
  const wishBtn = document.getElementById("wish-btn");
  const wishOrb = wishBtn ? wishBtn.querySelector(".wish-star-orb") : null;
  const wishReveal = document.getElementById("wish-reveal");
  const wishBadge = document.getElementById("wish-badge");
  const wishText = document.getElementById("wish-text");
  const daysEl = document.getElementById("counter-days");
  const hoursEl = document.getElementById("counter-hours");
  const minsEl = document.getElementById("counter-mins");
  const secsEl = document.getElementById("counter-secs");
  const replayBtn = document.getElementById("replay-btn");
  const vaultLink = document.getElementById("finale-vault-link");
  const exitCurtain = document.getElementById("exit-curtain");
  const brandWatermark = document.querySelector(".brand-watermark");

  let timerId = null;
  let wishMade = false;
  let exiting = false;

  function updateCounter() {
    const diffMs = Math.max(0, Date.now() - RELATIONSHIP_START.getTime());
    const totalSecs = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSecs / 86400);
    const hours = Math.floor((totalSecs % 86400) / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;

    if (daysEl) daysEl.textContent = String(days);
    if (hoursEl) hoursEl.textContent = pad2(hours);
    if (minsEl) minsEl.textContent = pad2(mins);
    if (secsEl) secsEl.textContent = pad2(secs);
  }

  function show() {
    if (!card) return;
    exiting = false;
    updateCounter();
    if (!timerId) {
      timerId = window.setInterval(updateCounter, 1000);
    }

    card.hidden = false;
    gsap.set(card, { opacity: 0, scale: 0.96 });
    if (cardInner) gsap.set(cardInner, { opacity: 0, y: 10 });

    spawnCardFrameStars(
      () => card.getBoundingClientRect(),
      (fillProgress) => {
        gsap.to(card, {
          opacity: fillProgress,
          scale: 0.96 + fillProgress * 0.04,
          duration: 0.3,
          ease: "power2.out",
          overwrite: "auto"
        });
      },
      () => {
        gsap.to(card, { opacity: 1, scale: 1, duration: 0.35, ease: "power2.out", overwrite: "auto" });
        if (cardInner) {
          gsap.to(cardInner, { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" });
        }
      },
      "gold"
    );
  }

  // Collapse finale card before reloading or navigating away
  function playCelestialExit(onDone) {
    if (exiting) return;
    exiting = true;
    if (replayBtn) replayBtn.disabled = true;
    if (wishBtn) wishBtn.disabled = true;
    bgMusic?.pause();

    const rect = card ? card.getBoundingClientRect() : null;
    if (rect && rect.width > 0) {
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      emitArrivalBurst(cx, cy, 5);
      launchWishShootingStar(window.innerWidth, window.innerHeight, cx, cy);
      collapseRectIntoStar(rect, "gold", () => {
        if (card) card.hidden = true;
      });
      gsap.to(card, {
        opacity: 0,
        scale: 0.9,
        y: -10,
        duration: 0.86,
        ease: "power2.inOut"
      });
    }

    if (brandWatermark) {
      const bRect = brandWatermark.getBoundingClientRect();
      if (bRect.width > 0) {
        emitArrivalBurst(bRect.left + bRect.width * 0.5, bRect.top + bRect.height * 0.5, 0);
      }
      gsap.to(brandWatermark, {
        opacity: 0,
        y: -14,
        duration: 0.95,
        delay: 0.18,
        ease: "power2.inOut"
      });
    }

    if (exitCurtain) {
      exitCurtain.hidden = false;
      gsap.fromTo(
        exitCurtain,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.78,
          delay: 1.08,
          ease: "sine.inOut",
          onComplete: () => {
            if (onDone) onDone();
          }
        }
      );
    } else {
      window.setTimeout(() => {
        if (onDone) onDone();
      }, 1650);
    }
  }

  wishBtn?.addEventListener("click", () => {
    if (exiting || wishMade) return;
    wishMade = true;
    wishBtn.disabled = true;

    const targetEl = wishOrb || wishBtn;
    const rect = targetEl.getBoundingClientRect();
    const ox = rect.left + rect.width * 0.5;
    const oy = rect.top + rect.height * 0.5;

    launchWishShootingStar(window.innerWidth, window.innerHeight, ox, oy);
    emitArrivalBurst(ox, oy, 5);
    emitArrivalBurst(ox - 24, oy - 6, 0);
    emitArrivalBurst(ox + 24, oy - 6, 5);

    if (wishBadge) wishBadge.textContent = WISH_PROMISE.badge;
    if (wishText) wishText.textContent = WISH_PROMISE.text;

    gsap.to(wishBtn, {
      opacity: 0,
      y: -34,
      scale: 0.36,
      duration: 0.52,
      ease: "power2.in",
      onComplete: () => {
        wishBtn.hidden = true;
        if (wishReveal) {
          wishReveal.hidden = false;
          gsap.fromTo(
            wishReveal,
            { opacity: 0, y: 12, scale: 0.96 },
            { opacity: 1, y: 0, scale: 1, duration: 0.72, ease: "power3.out" }
          );
        }
      }
    });
  });

  replayBtn?.addEventListener("click", () => {
    playCelestialExit(() => {
      window.location.reload();
    });
  });

  vaultLink?.addEventListener("click", (event) => {
    const href = vaultLink.getAttribute("href");
    if (!href || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    playCelestialExit(() => {
      window.location.href = href;
    });
  });

  return { show, playCelestialExit };
}
