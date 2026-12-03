import { gsap } from "gsap";
import { emitArrivalBurst } from "./stars3d.js";
import { spawnCardFrameStars } from "./starfall.js";

const WRONG_POPUP_MESSAGES = [
  {
    photo: "./assets/dogs/dog-6.jpg",
    title: "¿Ya no te acuerdas de ese momento? :(",
    text: "A ver, haz memoria fue una de las primeras películas que vimos juntos, no me digas que ya la olvidaste. :("
  },
  {
    photo: "./assets/dogs/dog-5.jpg",
    title: "Tienes una tarjeta de eso, solo digo",
    text: "Esa misma tarjeta que casi siempre se nos olvida llevar justo el día que sí la vamos a ocupar."
  },
  {
    photo: "./assets/dogs/dog-3.jpg",
    title: "¿Realmente no lo recuerdas?",
    text: "Piensa en un señor de bigote muy famoso que se la pasa saltando por toda la galaxia y metiéndose en tuberías."
  },
  {
    photo: "./assets/dogs/dog-4.jpg",
    title: "¿Sí será que lo puse tan difícil?",
    text: "Usa gorra roja, tiene un hermano vestido de verde, come honguitos y casi siempre anda rescatando a una princesa pero no tan hermosa como tu."
  },
  {
    photo: "./assets/dogs/dog-2.jpg",
    title: "Ya casi te digo el nombre completo...",
    text: "Empieza con M, termina con ario, y la vimos juntos ya solo falta que yo te la escriba."
  },
  {
    photo: "./assets/dogs/dog-1.jpg",
    title: "Bueno ya, porque te quiero mucho te digo pero la siguiente vez no lo hare o no se",
    text: "Escribe Mario Bros o Mario Galaxy para ver tu sorpresa hagamos como que lo lograste a la primera"
  }
];

const SUCCESS_POPUP_MESSAGE = {
  photo: "./assets/dogs/dog-happy.jpg",
  title: "¡Sí! Super Mario Bros. ⭐✨",
  text: "Si lo adivinaste a la primera verdad? ahora si vamos a ver tu sorpresa.",
  buttonText: "Continuar ✦"
};

const DIRECT_KEYWORDS = [
  "mario",
  "marios",
  "supermario",
  "mariobros",
  "mariobross",
  "mariogalaxy",
  "galaxy",
  "galaxia",
  "galaxi",
  "luigi",
  "peach",
  "bowser",
  "rosalina",
  "estela",
  "lumalee",
  "luma",
  "estrellita",
  "champinon",
  "reino champinon",
  "mario bros",
  "mario bross",
  "mario bro",
  "super mario"
];

const FUZZY_TOKENS = [
  { word: "mario", maxDist: 2 },
  { word: "galaxy", maxDist: 2 },
  { word: "galaxia", maxDist: 2 },
  { word: "bross", maxDist: 1 },
  { word: "luigi", maxDist: 1 },
  { word: "peach", maxDist: 1 },
  { word: "bowser", maxDist: 1 },
  { word: "rosalina", maxDist: 2 }
];

// Normalize answer text for keyword matching
function normalizeAnswer(raw) {
  return String(raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

// Check whether the submitted answer matches the movie riddle
function isMarioMovieAnswer(raw) {
  const clean = normalizeAnswer(raw);
  if (!clean) return false;

  const compact = clean.replace(/\s+/g, "");
  for (let i = 0; i < DIRECT_KEYWORDS.length; i += 1) {
    const kw = DIRECT_KEYWORDS[i];
    if (clean.includes(kw) || compact.includes(kw.replace(/\s+/g, ""))) {
      return true;
    }
  }

  const tokens = clean.split(" ");
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok === "bros" || tok === "bro" || tok === "smb") return true;
    if (tok.length < 4) continue;

    for (let k = 0; k < FUZZY_TOKENS.length; k += 1) {
      const { word, maxDist } = FUZZY_TOKENS[k];
      const allowed = tok.length === 4 ? Math.min(1, maxDist) : maxDist;
      if (levenshtein(tok, word) <= allowed) {
        return true;
      }
    }
  }

  return false;
}

// Initialize movie riddle card and feedback popup
export function initRiddleScene(onSolved) {
  const card = document.getElementById("riddle-card");
  const body = card ? card.querySelector(".riddle-card-body") : null;
  const form = document.getElementById("riddle-form");
  const input = document.getElementById("movie-input");
  const submitBtn = document.getElementById("movie-submit-btn");
  const feedback = document.getElementById("riddle-feedback");

  const popup = document.getElementById("riddle-popup");
  const popupCard = popup ? popup.querySelector(".mini-popup-card") : null;
  const popupPhoto = document.getElementById("riddle-popup-photo");
  const popupTitle = document.getElementById("riddle-popup-title");
  const popupText = document.getElementById("riddle-popup-text");
  const popupClose = document.getElementById("riddle-popup-close");

  [...WRONG_POPUP_MESSAGES, SUCCESS_POPUP_MESSAGE].forEach((entry) => {
    const img = new Image();
    img.src = entry.photo;
  });

  let attempts = 0;
  let solved = false;
  let popupOpen = false;
  let popupIsSuccess = false;

  function openRiddlePopup(entry, { isSuccess = false } = {}) {
    if (!popup || !popupCard) return;
    popupOpen = true;
    popupIsSuccess = isSuccess;
    popupCard.classList.toggle("mini-popup-card--success", isSuccess);

    if (popupPhoto) {
      popupPhoto.src = entry.photo;
      popupPhoto.alt = "Perrito tierno";
    }
    if (popupTitle) popupTitle.textContent = entry.title;
    if (popupText) popupText.textContent = entry.text;
    if (popupClose) {
      popupClose.textContent = entry.buttonText || (isSuccess ? "Continuar ✦" : "Intentar de nuevo");
    }

    popup.hidden = false;
    gsap.killTweensOf([popup, popupCard]);
    gsap.fromTo(popup, { opacity: 0 }, { opacity: 1, duration: 0.24, ease: "sine.out" });
    gsap.fromTo(
      popupCard,
      { opacity: 0, scale: 0.9, y: 12 },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        duration: 0.34,
        ease: "back.out(1.45)",
        onComplete: () => {
          popupClose?.focus({ preventScroll: true });
        }
      }
    );
  }

  function closeRiddlePopup() {
    if (!popup || !popupCard || !popupOpen) return;
    const wasSuccess = popupIsSuccess;
    popupOpen = false;
    popupIsSuccess = false;
    gsap.killTweensOf([popup, popupCard]);
    gsap.to(popupCard, { opacity: 0, scale: 0.94, y: 8, duration: 0.2, ease: "power2.in" });
    gsap.to(popup, {
      opacity: 0,
      duration: 0.22,
      ease: "sine.in",
      onComplete: () => {
        popup.hidden = true;
        popupCard.classList.remove("mini-popup-card--success");
        if (wasSuccess) {
          if (typeof onSolved === "function") {
            onSolved({ card });
          }
        } else {
          input?.focus({ preventScroll: true });
          input?.select();
        }
      }
    });
  }

  popupClose?.addEventListener("click", closeRiddlePopup);
  popup?.addEventListener("click", (event) => {
    if (event.target === popup) closeRiddlePopup();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && popupOpen) closeRiddlePopup();
  });

  function show() {
    if (!card) return;
    card.hidden = false;
    card.style.clipPath = "none";
    gsap.set(card, { opacity: 0, scale: 0.96 });
    if (body) gsap.set(body, { opacity: 0, y: 10 });

    spawnCardFrameStars(
      () => card.getBoundingClientRect(),
      (fillProgress) => {
        gsap.to(card, {
          opacity: fillProgress,
          scale: 0.96 + fillProgress * 0.04,
          duration: 0.32,
          ease: "power2.out",
          overwrite: "auto"
        });
      },
      () => {
        gsap.to(card, { opacity: 1, scale: 1, duration: 0.35, ease: "power2.out", overwrite: "auto" });
        if (body) {
          gsap.to(body, {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: "power2.out",
            onComplete: () => {
              input?.focus({ preventScroll: true });
            }
          });
        } else {
          input?.focus({ preventScroll: true });
        }
      }
    );
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (solved || popupOpen || !input || !feedback) return;

    const value = input.value.trim();
    if (!value) {
      feedback.textContent = "Escribe el nombre de la película para continuar ✨";
      feedback.className = "riddle-feedback riddle-feedback--hint";
      gsap.fromTo(input, { x: -6 }, { x: 0, duration: 0.35, ease: "elastic.out(1, 0.35)" });
      input.focus();
      return;
    }

    if (isMarioMovieAnswer(value)) {
      solved = true;
      input.disabled = true;
      if (submitBtn) submitBtn.disabled = true;

      feedback.textContent = "";
      feedback.className = "riddle-feedback";

      const rect = card.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      emitArrivalBurst(cx, cy, 0);
      emitArrivalBurst(cx - rect.width * 0.25, cy - 16, 4);
      emitArrivalBurst(cx + rect.width * 0.25, cy - 16, 5);

      openRiddlePopup(SUCCESS_POPUP_MESSAGE, { isSuccess: true });
      return;
    }

    const entry = WRONG_POPUP_MESSAGES[Math.min(attempts, WRONG_POPUP_MESSAGES.length - 1)];
    attempts += 1;
    feedback.textContent = "";
    openRiddlePopup(entry, { isSuccess: false });
  }

  form?.addEventListener("submit", handleSubmit);

  return { show };
}
