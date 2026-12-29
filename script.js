const config = window.SCRAPBOOK_CONFIG;
if (!config) {
  throw new Error("SCRAPBOOK_CONFIG was not loaded before script.js.");
}

const $ = (selector) => document.querySelector(selector);
const openingScreen = $("#opening-screen");
const openingButton = $("#open-surprise-btn");
const surpriseEnvelope = $("#surprise-envelope");
const mainExperience = $("#main-experience");
const musicDock = $("#music-dock");
const music = $("#background-music");
const musicToggle = $("#music-toggle");
const musicToggleLabel = $("#music-toggle-label");
const musicStatus = $("#music-status");
const heroMusicShortcut = $("#hero-music-shortcut");
const heroMusicLabel = $("#hero-music-label");

const photoGallery = $("#gallery-grid");
const treasureGrid = $("#treasure-grid");
const lightbox = $("#lightbox");
const lightboxImage = $("#lightbox-img");
const lightboxCaption = $("#lightbox-caption");
const lightboxMeta = $("#lightbox-meta");
const lightboxClose = $("#lightbox-close");
const lightboxPrevious = $("#lightbox-prev");
const lightboxNext = $("#lightbox-next");
const lightboxBackdrop = $("#lightbox-backdrop");

const wrappedStage = $("#wrapped-stage");
const wrappedProgress = $("#wrapped-progress");
const wrappedSlide = $("#wrapped-slide");
const wrappedCounter = $("#wrapped-counter");
const wrappedPrevious = $("#wrapped-prev");
const wrappedNext = $("#wrapped-next");

const letterEnvelopeButton = $("#letter-envelope-btn");
const letterEnvelope = $("#letter-envelope");
const letterPaper = $("#letter-paper");
const giftButton = $("#gift-box-btn");
const giftBox = $("#gift-box");
const giftLabel = $(".gift-box__label");
const finalWishCard = $("#final-wish-card");
const celebrationCanvas = $("#celebration-canvas");
const replayButton = $("#replay-btn");

const playLabel = config.audio.playLabel;
const pauseLabel = config.audio.pauseLabel;
const photos = config.photos;
const wrappedSlides = config.wrappedSlides;
let currentPhotoIndex = 0;
let currentWrappedIndex = 0;
let previousGalleryFocus = null;
let experienceOpened = false;
let revealObserverStarted = false;
let wrappedPointerStart = null;
let confettiFrame = 0;
let openingTimer = 0;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function setMusicStatus(message) {
  musicStatus.textContent = message;
}

function setMusicPlaying(isPlaying) {
  const label = isPlaying ? pauseLabel : playLabel;
  musicToggle.setAttribute("aria-pressed", String(isPlaying));
  musicToggle.setAttribute("aria-label", label);
  musicToggleLabel.textContent = label;
  heroMusicShortcut.setAttribute("aria-pressed", String(isPlaying));
  heroMusicShortcut.setAttribute("aria-label", label);
  heroMusicLabel.textContent = label;
}

function getAudioErrorMessage() {
  if (!music.error) {
    return "Could not start Sakhiye. Check that the audio file is available.";
  }

  const messages = {
    1: "Playback was interrupted. Press play to try again.",
    2: "Sakhiye could not load. Check the audio file and try again.",
    3: "This audio file could not be decoded by the browser.",
    4: "This browser cannot play the audio file format.",
  };
  return messages[music.error.code] || "Sakhiye could not be played. Check the audio file and try again.";
}

async function toggleMusic() {
  if (!music.paused && !music.ended) {
    music.pause();
    return;
  }

  setMusicStatus("Loading Sakhiye…");
  try {
    await music.play();
  } catch (error) {
    setMusicPlaying(false);
    if (error.name === "AbortError" && music.paused) {
      setMusicStatus("Music is paused.");
    } else if (error.name === "NotAllowedError") {
      setMusicStatus("Your browser blocked playback. Press play to try again.");
    } else if (error.name === "NotSupportedError") {
      setMusicStatus("This browser cannot play the audio file format.");
    } else {
      setMusicStatus(getAudioErrorMessage());
    }
  }
}

function setupAmbientParticles() {
  const layer = $("#ambient-layer");
  if (prefersReducedMotion()) {
    return;
  }

  const symbols = ["♡", "✦", "✧", "✿"];
  for (let index = 0; index < 14; index += 1) {
    const particle = document.createElement("span");
    particle.className = "ambient-particle";
    particle.setAttribute("aria-hidden", "true");
    particle.textContent = symbols[index % symbols.length];
    particle.style.left = `${Math.random() * 100}%`;
    particle.style.fontSize = `${12 + Math.random() * 14}px`;
    particle.style.animationDuration = `${14 + Math.random() * 14}s`;
    particle.style.animationDelay = `${-Math.random() * 24}s`;
    layer.append(particle);
  }
}

function setupScrollReveals() {
  if (revealObserverStarted) {
    return;
  }
  revealObserverStarted = true;
  document.documentElement.classList.add("js-ready");

  const items = document.querySelectorAll(".reveal-item");
  if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries, activeObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        activeObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach((item) => observer.observe(item));
}

function openExperience() {
  if (experienceOpened) {
    return;
  }
  experienceOpened = true;
  surpriseEnvelope.classList.add("is-open");
  openingScreen.classList.add("is-leaving");
  mainExperience.hidden = false;
  musicDock.hidden = false;
  toggleMusic();
  mainExperience.tabIndex = -1;
  mainExperience.focus({ preventScroll: true });
  setupScrollReveals();

  openingTimer = window.setTimeout(() => {
    openingScreen.hidden = true;
    openingTimer = 0;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, prefersReducedMotion() ? 0 : 680);
}

function createPhotoCard(photo, index) {
  const card = document.createElement("article");
  card.className = `polaroid-card polaroid-card--${photo.size || "normal"}`;
  card.style.setProperty("--tilt", photo.tilt || "0deg");

  const trigger = document.createElement("button");
  trigger.className = "polaroid-trigger";
  trigger.type = "button";
  trigger.dataset.photoIndex = String(index);
  trigger.setAttribute("aria-label", `View photo ${index + 1}: ${photo.caption}`);

  const frame = document.createElement("div");
  frame.className = "polaroid-frame";

  const image = document.createElement("img");
  image.className = "polaroid-img";
  image.src = photo.src;
  image.alt = photo.alt;
  image.loading = "lazy";
  image.decoding = "async";
  image.style.objectPosition = photo.objectPosition || "50% 50%";
  image.addEventListener("error", () => {
    console.error(`Could not load scrapbook photo: ${photo.src}`);
  });

  const overlay = document.createElement("span");
  overlay.className = "polaroid-caption-overlay";
  overlay.textContent = photo.caption;
  frame.append(image, overlay);
  trigger.append(frame);

  const footer = document.createElement("div");
  footer.className = "polaroid-footer";
  const note = document.createElement("p");
  note.className = "polaroid-note";
  note.textContent = photo.note;
  const caption = document.createElement("p");
  caption.className = "polaroid-caption-mobile";
  caption.textContent = photo.caption;
  footer.append(note, caption);

  card.append(trigger, footer);
  return card;
}

function renderGallery() {
  photoGallery.replaceChildren(...photos.map(createPhotoCard));
}

function createTreasureCard(note, index) {
  const card = document.createElement("article");
  card.className = "treasure-card";

  const button = document.createElement("button");
  button.className = "treasure-card__btn";
  button.type = "button";
  button.setAttribute("aria-pressed", "false");
  button.setAttribute("aria-label", `Reveal note ${index + 1}: ${note.front}`);

  const front = document.createElement("span");
  front.className = "treasure-card__face treasure-card__face--front";
  front.dataset.paper = note.paper;
  const tag = document.createElement("span");
  tag.className = "treasure-card__tag";
  tag.textContent = note.tag;
  const title = document.createElement("span");
  title.className = "treasure-card__front-title";
  title.textContent = note.front;
  const hint = document.createElement("span");
  hint.className = "treasure-card__hint";
  hint.textContent = "Tap to read ♡";
  front.append(tag, title, hint);

  const back = document.createElement("span");
  back.className = "treasure-card__face treasure-card__face--back";
  const message = document.createElement("span");
  message.className = "treasure-card__back-text";
  message.textContent = note.back;
  back.append(message);
  button.append(front, back);

  button.addEventListener("click", () => {
    const isFlipped = button.classList.toggle("is-flipped");
    button.setAttribute("aria-pressed", String(isFlipped));
    button.setAttribute("aria-label", `${isFlipped ? "Hide" : "Reveal"} note ${index + 1}: ${note.front}`);
  });

  card.append(button);
  return card;
}

function renderTreasureNotes() {
  treasureGrid.replaceChildren(...config.treasureNotes.map(createTreasureCard));
}

function updateLightbox() {
  const photo = photos[currentPhotoIndex];
  lightboxImage.src = photo.src;
  lightboxImage.alt = photo.alt;
  lightboxCaption.textContent = photo.caption;
  lightboxMeta.textContent = `${photo.note} · ${currentPhotoIndex + 1} of ${photos.length}`;
}

function openLightbox(index, trigger) {
  currentPhotoIndex = index;
  previousGalleryFocus = trigger;
  updateLightbox();
  lightbox.hidden = false;
  document.body.classList.add("lightbox-open");
  lightboxClose.focus();
}

function closeLightbox() {
  lightbox.hidden = true;
  document.body.classList.remove("lightbox-open");
  if (previousGalleryFocus && previousGalleryFocus.isConnected) {
    previousGalleryFocus.focus();
  }
}

function moveLightbox(direction) {
  currentPhotoIndex = (currentPhotoIndex + direction + photos.length) % photos.length;
  updateLightbox();
}

function renderWrappedSlide() {
  const slide = wrappedSlides[currentWrappedIndex];
  wrappedSlide.replaceChildren();
  wrappedSlide.style.background = slide.bg;

  const tag = document.createElement("span");
  tag.className = "wrapped-slide__tag";
  tag.textContent = slide.tag;

  const photoWrap = document.createElement("div");
  photoWrap.className = "wrapped-slide__photo-wrap";
  const image = document.createElement("img");
  image.className = "wrapped-slide__photo";
  image.src = slide.photo;
  image.alt = slide.photoAlt;
  image.loading = "lazy";
  image.decoding = "async";
  image.addEventListener("error", () => {
    console.error(`Could not load Wrapped photo: ${slide.photo}`);
  });
  photoWrap.append(image);

  const text = document.createElement("p");
  text.className = "wrapped-slide__text";
  text.textContent = slide.text;
  const subtext = document.createElement("p");
  subtext.className = "wrapped-slide__subtext";
  subtext.textContent = slide.subtext;
  wrappedSlide.append(tag, photoWrap, text, subtext);

  wrappedCounter.textContent = `${currentWrappedIndex + 1} / ${wrappedSlides.length}`;
  wrappedProgress.replaceChildren();
  wrappedSlides.forEach((_, index) => {
    const bar = document.createElement("span");
    bar.className = "wrapped-progress__bar";
    if (index < currentWrappedIndex) {
      bar.classList.add("is-done");
    } else if (index === currentWrappedIndex) {
      bar.classList.add("is-active");
    }
    wrappedProgress.append(bar);
  });
}

function moveWrappedSlide(direction) {
  currentWrappedIndex = (currentWrappedIndex + direction + wrappedSlides.length) % wrappedSlides.length;
  renderWrappedSlide();
}

function openLetter() {
  const isOpening = letterPaper.hidden;
  letterPaper.hidden = !isOpening;
  letterEnvelope.classList.toggle("is-open", isOpening);
  letterEnvelopeButton.setAttribute("aria-expanded", String(isOpening));
  letterEnvelopeButton.setAttribute("aria-label", isOpening ? "Close letter for FATHIMA" : "Open letter for FATHIMA");
  if (isOpening) {
    letterPaper.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
  }
}

function resizeCelebrationCanvas() {
  const bounds = celebrationCanvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  celebrationCanvas.width = Math.max(1, Math.round(bounds.width * ratio));
  celebrationCanvas.height = Math.max(1, Math.round(bounds.height * ratio));
  const context = celebrationCanvas.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { context, width: bounds.width, height: bounds.height };
}

function launchConfetti() {
  if (prefersReducedMotion()) {
    return;
  }
  if (confettiFrame) {
    window.cancelAnimationFrame(confettiFrame);
  }

  const { context, width, height } = resizeCelebrationCanvas();
  const colors = ["#c6839e", "#d8b97a", "#b8c9ae", "#d8c8ed", "#f0bca8"];
  const particles = Array.from({ length: 64 }, () => ({
    x: width / 2 + (Math.random() - 0.5) * Math.min(width * 0.75, 360),
    y: 30 + Math.random() * 70,
    vx: (Math.random() - 0.5) * 5,
    vy: -2 - Math.random() * 4,
    size: 3 + Math.random() * 5,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.18,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
  const startTime = performance.now();

  function drawConfetti(now) {
    const elapsed = now - startTime;
    context.clearRect(0, 0, width, height);
    particles.forEach((particle) => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += 0.1;
      particle.rotation += particle.spin;
      context.save();
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      context.fillStyle = particle.color;
      context.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 1.8);
      context.restore();
    });

    if (elapsed < 2200 && particles.some((particle) => particle.y < height + 12)) {
      confettiFrame = window.requestAnimationFrame(drawConfetti);
    } else {
      context.clearRect(0, 0, width, height);
      confettiFrame = 0;
    }
  }

  confettiFrame = window.requestAnimationFrame(drawConfetti);
}

function toggleGift() {
  const isOpening = finalWishCard.hidden;
  finalWishCard.hidden = !isOpening;
  giftBox.classList.toggle("is-open", isOpening);
  giftButton.setAttribute("aria-expanded", String(isOpening));
  giftButton.setAttribute("aria-label", isOpening ? "Close your 2027 wish" : "Open your 2027 wish");
  giftLabel.textContent = isOpening ? "Your wish is open ♡" : "Tap to open your 2027 wish ♡";
  if (isOpening) {
    launchConfetti();
    finalWishCard.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
  }
}

function replayExperience() {
  if (openingTimer) {
    window.clearTimeout(openingTimer);
    openingTimer = 0;
  }
  music.pause();
  config.treasureNotes.forEach((note, index) => {
    const button = treasureGrid.querySelectorAll(".treasure-card__btn")[index];
    button.classList.remove("is-flipped");
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", `Reveal note ${index + 1}: ${note.front}`);
  });
  letterPaper.hidden = true;
  letterEnvelope.classList.remove("is-open");
  letterEnvelopeButton.setAttribute("aria-expanded", "false");
  letterEnvelopeButton.setAttribute("aria-label", "Open letter for FATHIMA");
  finalWishCard.hidden = true;
  giftBox.classList.remove("is-open");
  giftButton.setAttribute("aria-expanded", "false");
  giftButton.setAttribute("aria-label", "Open your 2027 wish");
  giftLabel.textContent = "Tap to open your 2027 wish ♡";
  currentWrappedIndex = 0;
  renderWrappedSlide();
  if (confettiFrame) {
    window.cancelAnimationFrame(confettiFrame);
    confettiFrame = 0;
  }
  const context = celebrationCanvas.getContext("2d");
  context.clearRect(0, 0, celebrationCanvas.width, celebrationCanvas.height);
  mainExperience.hidden = true;
  musicDock.hidden = true;
  openingScreen.hidden = false;
  openingScreen.classList.remove("is-leaving");
  surpriseEnvelope.classList.remove("is-open");
  experienceOpened = false;
  window.scrollTo({ top: 0, behavior: "auto" });
  openingButton.focus();
}

function setupLightboxKeyboard() {
  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) {
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeLightbox();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveLightbox(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveLightbox(1);
    } else if (event.key === "Tab") {
      const controls = [lightboxClose, lightboxPrevious, lightboxNext];
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
}

function setupWrappedSwipe() {
  wrappedStage.addEventListener("pointerdown", (event) => {
    if (event.isPrimary && !event.target.closest("button")) {
      wrappedPointerStart = event.clientX;
    }
  });
  wrappedStage.addEventListener("pointerup", (event) => {
    if (wrappedPointerStart === null) {
      return;
    }
    const delta = event.clientX - wrappedPointerStart;
    wrappedPointerStart = null;
    if (Math.abs(delta) > 48) {
      moveWrappedSlide(delta < 0 ? 1 : -1);
    }
  });
  wrappedStage.addEventListener("pointercancel", () => {
    wrappedPointerStart = null;
  });
  wrappedStage.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      moveWrappedSlide(-1);
    } else if (event.key === "ArrowRight") {
      moveWrappedSlide(1);
    }
  });
}

function setupAudio() {
  const source = music.querySelector("source");
  if (source && config.audio.src && source.getAttribute("src") !== config.audio.src) {
    source.src = config.audio.src;
    source.type = config.audio.type;
  }
  music.loop = true;
  musicToggleLabel.textContent = playLabel;
  heroMusicLabel.textContent = playLabel;
  musicToggle.setAttribute("aria-label", playLabel);
  heroMusicShortcut.setAttribute("aria-label", playLabel);

  music.addEventListener("playing", () => {
    setMusicPlaying(true);
    setMusicStatus("Now playing Sakhiye.");
  });
  music.addEventListener("waiting", () => {
    setMusicStatus("Buffering Sakhiye…");
  });
  music.addEventListener("pause", () => {
    if (!music.ended) {
      setMusicPlaying(false);
      setMusicStatus("Music is paused.");
    }
  });
  music.addEventListener("ended", () => {
    setMusicPlaying(false);
    setMusicStatus("Sakhiye has ended.");
  });
  music.addEventListener("error", () => {
    setMusicPlaying(false);
    setMusicStatus(getAudioErrorMessage());
  });
  musicToggle.addEventListener("click", toggleMusic);
  heroMusicShortcut.addEventListener("click", toggleMusic);
}

function initialize() {
  music.preload = "none";
  setupAudio();
  setupAmbientParticles();
  renderGallery();
  renderTreasureNotes();
  renderWrappedSlide();
  setupLightboxKeyboard();
  setupWrappedSwipe();

  openingButton.addEventListener("click", openExperience);
  photoGallery.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-photo-index]");
    if (trigger) {
      openLightbox(Number(trigger.dataset.photoIndex), trigger);
    }
  });
  lightboxClose.addEventListener("click", closeLightbox);
  lightboxPrevious.addEventListener("click", () => moveLightbox(-1));
  lightboxNext.addEventListener("click", () => moveLightbox(1));
  lightboxBackdrop.addEventListener("click", closeLightbox);
  wrappedPrevious.addEventListener("click", () => moveWrappedSlide(-1));
  wrappedNext.addEventListener("click", () => moveWrappedSlide(1));
  letterEnvelopeButton.addEventListener("click", openLetter);
  giftButton.addEventListener("click", toggleGift);
  replayButton.addEventListener("click", replayExperience);
}

initialize();