/**
 * The whole scroll/interaction choreography:
 *  - Lenis smooth scroll wired into GSAP ScrollTrigger
 *  - hero exit parallax (looking away from the ceiling)
 *  - scrubbed camera pan onto the tabletop + section snapping
 *  - dot navigation
 *  - mouse look-around parallax + light pool on the desk
 *  - FLIP-style zoom into desk items and back
 *  - dictaphone playback with synced transcript
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Observer } from "gsap/Observer";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, Observer);

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasHover = window.matchMedia("(hover: hover)").matches;

/** scroll progress (0–1) of the desk section at which the camera has landed */
const LANDED = 0.45;

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);

const heroSec = $("#virsus");
const deskSec = $("#stalas");
const ctaSec = $("#pirkti");
const deskPin = $("[data-desk-pin]");
const camera = $("[data-desk-camera]");
const tabletop = $("[data-tabletop]");
const lightPool = $("[data-light-pool]");
const detail = $("[data-detail]");
const stage = $("[data-detail-stage]");

if (!heroSec || !deskSec || !ctaSec || !deskPin || !camera || !tabletop || !detail || !stage) {
  throw new Error("experience: missing required section markup");
}

/* ============================================================
   Smooth scroll
   ============================================================ */

let lenis: Lenis | null = null;
if (!reduced) {
  lenis = new Lenis();
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  // free scrolling stays locked: sections are navigated gesture-by-gesture
  // (Observer below) and Lenis only animates between snap points
  lenis.stop();
}

// the overlay scrolls its own content; keep Lenis out of it
stage.setAttribute("data-lenis-prevent", "");

const landedPx = () =>
  deskSec!.offsetTop + (deskSec!.offsetHeight - window.innerHeight) * LANDED;

/* ============================================================
   Hero exit: content drifts up, lamp halo blooms
   ============================================================ */

if (!reduced) {
  gsap
    .timeline({
      scrollTrigger: {
        trigger: heroSec,
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
      defaults: { ease: "none" },
    })
    .to(".hero-inner", { yPercent: -34, autoAlpha: 0 }, 0)
    .to(".lamp-halo", { scale: 1.5, autoAlpha: 0.4 }, 0)
    .to(".hero-ceiling", { yPercent: 12 }, 0);
}

/* ============================================================
   Desk camera: ceiling height -> landed on the table
   ============================================================ */

const props = gsap.utils.toArray<HTMLElement>(".prop");

if (reduced) {
  gsap.set(camera, { rotateX: 14, scale: 1 });
  gsap.set(".scene-shade", { autoAlpha: 0 });
  gsap.set(".desk-hint", { autoAlpha: 0.8 });
} else {
  gsap
    .timeline({
      scrollTrigger: {
        trigger: deskSec,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.7,
      },
      defaults: { ease: "none" },
    })
    .fromTo(
      camera,
      { rotateX: 52, scale: 1.55, yPercent: -9, autoAlpha: 0.4 },
      { rotateX: 14, scale: 1, yPercent: 0, autoAlpha: 1, duration: 0.45, ease: "power1.inOut" },
      0
    )
    .fromTo(".scene-shade", { autoAlpha: 0.95 }, { autoAlpha: 0, duration: 0.42 }, 0.02)
    .fromTo(
      props,
      { y: -42, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.26, stagger: 0.045, ease: "power2.out" },
      0.16
    )
    .fromTo(".desk-hint", { autoAlpha: 0 }, { autoAlpha: 0.8, duration: 0.08 }, 0.46)
    // hold the landed table, then ease it away toward the CTA
    .to({}, { duration: 0.3 }, 0.54)
    .to(".desk-hint", { autoAlpha: 0, duration: 0.06 }, 0.84)
    .to(camera, { scale: 0.96, autoAlpha: 0.55, duration: 0.16, ease: "power1.in" }, 0.84);
}

/* ============================================================
   Section navigation: one wheel notch / swipe = one section.
   Three stops: hero top, landed table, CTA.
   ============================================================ */

const SECTION_IDS = ["virsus", "stalas", "pirkti"] as const;
const sectionPx = [() => 0, landedPx, () => ctaSec!.offsetTop];
const dots = gsap.utils.toArray<HTMLButtonElement>("[data-dot]");

let currentSection = 0;
let navigating = false;
let detailOpen = false;

function setActiveDot(id: string) {
  dots.forEach((d) => d.setAttribute("aria-current", String(d.dataset.dot === id)));
}

function gotoSection(index: number) {
  const target = gsap.utils.clamp(0, SECTION_IDS.length - 1, index);
  if (navigating || detailOpen) return;
  currentSection = target;
  setActiveDot(SECTION_IDS[target]);
  const px = sectionPx[target]();
  if (!lenis) {
    window.scrollTo({ top: px });
    return;
  }
  navigating = true;
  lenis.scrollTo(px, {
    duration: 1.35,
    lock: true,
    force: true, // Lenis is stopped; animate anyway
    easing: (t: number) => 1 - Math.pow(1 - t, 3),
    onComplete: () => {
      navigating = false;
    },
  });
}

if (!reduced) {
  Observer.create({
    type: "wheel,touch",
    wheelSpeed: -1, // align wheel direction with touch semantics
    tolerance: 10,
    preventDefault: true,
    ignore: "[data-detail-stage], [data-detail-stage] *",
    onDown: () => gotoSection(currentSection - 1),
    onUp: () => gotoSection(currentSection + 1),
  });

  document.addEventListener("keydown", (e) => {
    if (detailOpen) return;
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (["ArrowDown", "PageDown", " "].includes(e.key)) {
      e.preventDefault();
      gotoSection(currentSection + 1);
    } else if (["ArrowUp", "PageUp"].includes(e.key)) {
      e.preventDefault();
      gotoSection(currentSection - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      gotoSection(0);
    } else if (e.key === "End") {
      e.preventDefault();
      gotoSection(SECTION_IDS.length - 1);
    }
  });
}

// keep index/dots honest if the position changes any other way
// (scrollbar drag, reduced-motion native scroll, browser restore)
for (const sec of [heroSec, deskSec, ctaSec]) {
  ScrollTrigger.create({
    trigger: sec,
    start: "top 45%",
    end: "bottom 45%",
    onToggle: (self) => {
      if (!self.isActive || navigating) return;
      currentSection = SECTION_IDS.indexOf(sec!.id as (typeof SECTION_IDS)[number]);
      setActiveDot(sec!.id);
    },
  });
}

dots.forEach((dot) =>
  dot.addEventListener("click", () => gotoSection(SECTION_IDS.indexOf(dot.dataset.dot as never)))
);

// hero CTA + scroll hint
document.querySelectorAll<HTMLElement>("[data-scroll-to]").forEach((el) =>
  el.addEventListener("click", (e) => {
    e.preventDefault();
    gotoSection(SECTION_IDS.indexOf(el.dataset.scrollTo as never));
  })
);

/* ============================================================
   Look-around parallax + light pool
   ============================================================ */

if (hasHover && !reduced) {
  const moveX = gsap.quickTo(tabletop, "xPercent", { duration: 1.0, ease: "power3.out" });
  const moveY = gsap.quickTo(tabletop, "yPercent", { duration: 1.0, ease: "power3.out" });
  const tiltX = gsap.quickTo(tabletop, "rotationY", { duration: 1.2, ease: "power3.out" });
  const tiltY = gsap.quickTo(tabletop, "rotationX", { duration: 1.2, ease: "power3.out" });

  const pool = { x: 58, y: 36 };
  const applyPool = () => {
    lightPool?.style.setProperty("--mx", pool.x + "%");
    lightPool?.style.setProperty("--my", pool.y + "%");
  };
  const poolX = gsap.quickTo(pool, "x", { duration: 0.7, ease: "power2.out", onUpdate: applyPool });
  const poolY = gsap.quickTo(pool, "y", { duration: 0.7, ease: "power2.out", onUpdate: applyPool });

  deskPin.addEventListener("pointermove", (e) => {
    if (detailOpen) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1; // -1 .. 1
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    moveX(-nx * 2.6);
    moveY(-ny * 2.0);
    tiltX(nx * 1.1);
    tiltY(-ny * 0.8);
    poolX(50 + nx * 38);
    poolY(42 + ny * 32);
  });
}

/* ============================================================
   Item zoom (FLIP-style: overlay grows out of the clicked prop)
   ============================================================ */

const panels = gsap.utils.toArray<HTMLElement>("[data-panel]");
const backdrop = $(".detail-backdrop");
const audio = $<HTMLAudioElement>("[data-audio]");

let activeProp: HTMLElement | null = null;
let lastFocus: HTMLElement | null = null;

gsap.set(deskPin, { filter: "brightness(1) blur(0px)" });

function stageDelta(prop: HTMLElement) {
  const r = prop.getBoundingClientRect();
  const s = stage!.getBoundingClientRect();
  return {
    x: r.left + r.width / 2 - (s.left + s.width / 2),
    y: r.top + r.height / 2 - (s.top + s.height / 2),
    scale: Math.max(0.12, r.width / s.width),
  };
}

function openDetail(prop: HTMLElement) {
  if (detailOpen) return;
  detailOpen = true;
  activeProp = prop;
  lastFocus = prop;

  detail!.hidden = false;
  panels.forEach((p) => (p.hidden = p.dataset.panel !== prop.dataset.item));
  stage!.scrollTop = 0;

  const d = stageDelta(prop);
  const dur = reduced ? 0 : 0.65;
  gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: dur * 0.8 });
  gsap.fromTo(
    stage,
    { x: d.x, y: d.y, scale: d.scale, autoAlpha: 0.25 },
    { x: 0, y: 0, scale: 1, autoAlpha: 1, duration: dur, ease: "power3.inOut" }
  );
  gsap.to(deskPin, {
    filter: "brightness(0.5) blur(6px)",
    duration: dur,
    ease: "power2.out",
  });

  $(".detail-back")?.focus();
}

function closeDetail() {
  if (!detailOpen || !activeProp) return;
  detailOpen = false;
  audio?.pause();

  const d = stageDelta(activeProp);
  const dur = reduced ? 0 : 0.55;
  gsap.to(backdrop, { autoAlpha: 0, duration: dur });
  gsap.to(deskPin, { filter: "brightness(1) blur(0px)", duration: dur, ease: "power2.out" });
  gsap.to(stage, {
    x: d.x,
    y: d.y,
    scale: d.scale,
    autoAlpha: 0,
    duration: dur,
    ease: "power3.inOut",
    onComplete: () => {
      detail!.hidden = true;
      lastFocus?.focus();
      activeProp = null;
    },
  });
}

props.forEach((prop) => prop.addEventListener("click", () => openDetail(prop)));
document
  .querySelectorAll<HTMLElement>("[data-detail-close]")
  .forEach((el) => el.addEventListener("click", closeDetail));

document.addEventListener("keydown", (e) => {
  if (!detailOpen) return;
  if (e.key === "Escape") closeDetail();
  if (e.key === "Tab") {
    // simple focus trap inside the dialog
    const focusables = detail!.querySelectorAll<HTMLElement>(
      "button:not([hidden]), [href], input, [tabindex]:not([tabindex='-1'])"
    );
    const list = Array.from(focusables).filter((el) => el.offsetParent !== null);
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});

/* ============================================================
   Dictaphone: playback, reels, progress, synced transcript
   ============================================================ */

if (audio) {
  const toggle = $("[data-audio-toggle]");
  const fill = $("[data-audio-fill]");
  const progress = $("[data-audio-progress]");
  const time = $("[data-audio-time]");
  const reels = gsap.utils.toArray<HTMLElement>("[data-reel]");
  const lines = gsap.utils.toArray<HTMLElement>("[data-cue]");

  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  toggle?.addEventListener("click", () => {
    if (audio.paused) void audio.play();
    else audio.pause();
  });

  audio.addEventListener("play", () => {
    toggle?.classList.add("is-playing");
    toggle?.setAttribute("aria-label", "Pristabdyti įrašą");
    reels.forEach((r) => r.classList.add("is-spinning"));
  });

  audio.addEventListener("pause", () => {
    toggle?.classList.remove("is-playing");
    toggle?.setAttribute("aria-label", "Groti įrašą");
    reels.forEach((r) => r.classList.remove("is-spinning"));
  });

  audio.addEventListener("timeupdate", () => {
    const t = audio.currentTime;
    if (fill && audio.duration) fill.style.width = `${(t / audio.duration) * 100}%`;
    if (time) time.textContent = fmt(t);
    let active: HTMLElement | null = null;
    for (const line of lines) {
      if (t >= Number(line.dataset.cue)) active = line;
    }
    lines.forEach((line) => line.classList.toggle("is-active", line === active));
  });

  progress?.addEventListener("click", (e) => {
    const r = progress.getBoundingClientRect();
    audio.currentTime = ((e.clientX - r.left) / r.width) * (audio.duration || 0);
  });

  lines.forEach((line) =>
    line.addEventListener("click", () => {
      audio.currentTime = Number(line.dataset.cue);
      void audio.play();
    })
  );
}
