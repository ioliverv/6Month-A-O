import { gsap } from "gsap";

const BG_VOLUME = 0.48;
const DEDICATED_VOLUME = 0.65;

// Initialize background and dedicated song audio controller
export function initBackgroundMusic() {
  const bgAudio = document.getElementById("bg-music");
  const dedicatedAudio = document.getElementById("dedicated-music");
  const toggleBtn = document.getElementById("music-toggle");

  let activeMode = "bg";
  let playing = false;
  let userPaused = false;
  const stateListeners = new Set();

  if (dedicatedAudio) {
    dedicatedAudio.loop = false;
  }

  function getActiveAudio() {
    return activeMode === "dedicated" ? dedicatedAudio : bgAudio;
  }

  function notifyListeners() {
    stateListeners.forEach((fn) => fn({ mode: activeMode, playing }));
  }

  function syncButton() {
    if (!toggleBtn) return;
    toggleBtn.classList.toggle("is-playing", playing);
    toggleBtn.setAttribute("aria-pressed", String(playing));
    toggleBtn.setAttribute("title", playing ? "Pausar música" : "Reproducir música");
  }

  function playTrack(audio, targetVolume, fadeDuration = 2.0) {
    if (!audio) return;
    if (toggleBtn) toggleBtn.hidden = false;
    gsap.killTweensOf(audio);
    audio.volume = 0;

    const promise = audio.play();
    const onStarted = () => {
      playing = true;
      syncButton();
      notifyListeners();
      gsap.to(audio, { volume: targetVolume, duration: fadeDuration, ease: "sine.inOut" });
    };

    if (promise && typeof promise.then === "function") {
      promise.then(onStarted).catch(() => {
        playing = false;
        syncButton();
        notifyListeners();
      });
    } else {
      onStarted();
    }
  }

  function fadeOutTrack(audio, duration = 0.8) {
    if (!audio) return;
    gsap.killTweensOf(audio);
    gsap.to(audio, {
      volume: 0,
      duration,
      ease: "sine.out",
      onComplete: () => audio.pause()
    });
  }

  function start() {
    const audio = getActiveAudio();
    if (!audio) return;
    if (playing && !audio.paused) return;
    const vol = activeMode === "dedicated" ? DEDICATED_VOLUME : BG_VOLUME;
    playTrack(audio, vol, 2.0);
  }

  function pause() {
    const audio = getActiveAudio();
    if (!audio || !playing) return;
    playing = false;
    syncButton();
    notifyListeners();
    fadeOutTrack(audio, 0.4);
  }

  function toggle() {
    if (playing) {
      userPaused = true;
      pause();
    } else {
      userPaused = false;
      start();
    }
  }

  // Crossfade from ambient track to dedicated song
  function switchToDedicatedSong() {
    if (activeMode === "dedicated" && playing) return;
    activeMode = "dedicated";

    if (bgAudio && !bgAudio.paused) {
      fadeOutTrack(bgAudio, 1.3);
    }

    if (dedicatedAudio) {
      dedicatedAudio.loop = false;
      dedicatedAudio.currentTime = 0;
      if (!userPaused) {
        playTrack(dedicatedAudio, DEDICATED_VOLUME, 1.6);
      }
    }
  }

  // Resume ambient track after dedicated song ends
  function resumeAmbientAfterSong() {
    activeMode = "bg";
    if (dedicatedAudio && !dedicatedAudio.paused) {
      fadeOutTrack(dedicatedAudio, 0.8);
    }
    if (!userPaused && bgAudio) {
      playTrack(bgAudio, BG_VOLUME, 2.2);
    } else {
      playing = false;
      syncButton();
      notifyListeners();
    }
  }

  function onStateChange(fn) {
    stateListeners.add(fn);
    return () => stateListeners.delete(fn);
  }

  toggleBtn?.addEventListener("click", toggle);
  syncButton();

  return {
    start,
    pause,
    toggle,
    switchToDedicatedSong,
    resumeAmbientAfterSong,
    onStateChange,
    getDedicatedAudio: () => dedicatedAudio
  };
}
