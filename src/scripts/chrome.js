import anime from "animejs";
import Lenis from "lenis";

/* ---------- smooth scroll ---------- */
const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
const raf = (t) => {
  lenis.raf(t);
  requestAnimationFrame(raf);
};
requestAnimationFrame(raf);

/* anchor links ride the smooth scroll instead of jumping */
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const target = document.querySelector(a.getAttribute("href"));
  if (!target) return;
  e.preventDefault();
  lenis.scrollTo(target, { duration: 1.4 });
});

/* ---------- sound ---------- */
let audioCtx = null;
let soundOn = false;
export const blip = (freq = 880, dur = 0.05, gain = 0.035) => {
  if (!soundOn) return;
  audioCtx ??= new AudioContext();
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = "square";
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
  o.connect(g).connect(audioCtx.destination);
  o.start();
  o.stop(audioCtx.currentTime + dur);
};

/* ---------- theme ---------- */
document.getElementById("theme-btn").addEventListener("click", (e) => {
  document.documentElement.classList.toggle("light");
  e.target.textContent = document.documentElement.classList.contains("light")
    ? "THEME[B]"
    : "THEME[A]";
  blip(600);
});

/* ---------- preloader: reticle + wordmark lighting up ---------- */
const loader = document.getElementById("loader");
document.documentElement.style.overflow = "hidden";

// split the wordmark so letters can light with progress
const wm = document.getElementById("loader-wm");
const letters = [...wm.textContent].map((ch) => {
  const s = document.createElement("span");
  s.textContent = ch;
  return s;
});
wm.textContent = "";
wm.append(...letters);

// corners snap in from outside, like the cursor locking on
anime({
  targets: "#loader .c",
  opacity: [0, 1],
  translateX: (el) => [el.classList.contains("tl") || el.classList.contains("bl") ? -14 : 14, 0],
  translateY: (el) => [el.classList.contains("tl") || el.classList.contains("tr") ? -14 : 14, 0],
  duration: 500,
  easing: "easeOutQuart",
});

anime({
  targets: { n: 0 },
  n: 100,
  duration: 1200,
  easing: "easeInOutQuart",
  update: (a) => {
    const n = Math.round(a.animations[0].currentValue);
    loader.querySelector(".pct").textContent = String(n).padStart(3, "0");
    const lit = Math.floor((n / 100) * letters.length);
    letters.forEach((s, i) => s.classList.toggle("lit", i < lit || n === 100));
  },
  complete: () => {
    // exit: reticle releases, everything fades in place, no slide
    anime.timeline({ easing: "easeInQuart" })
      .add({ targets: "#loader .c", opacity: 0, duration: 220 })
      .add({ targets: "#loader .core", opacity: 0, scale: 0.96, duration: 320 }, "-=120")
      .add({
        targets: loader,
        opacity: 0,
        duration: 380,
        easing: "linear",
        complete: () => {
          loader.remove();
          document.documentElement.style.overflow = "";
          dispatchEvent(new Event("site:ready"));
        },
      }, "-=150");
  },
});

/* ---------- cursor: dot + coords + pixel trail ---------- */
const cursor = document.getElementById("cursor");
let cx = innerWidth / 2,
  cy = innerHeight / 2,
  tx = cx,
  ty = cy;

addEventListener("pointermove", (e) => {
  tx = e.clientX;
  ty = e.clientY;
});

/* spring-physics hitbox cursor: reticle follows the pointer; on hover it
   springs open to wrap the element. Target rect is re-read EVERY frame so
   scrolling never leaves the box offset from the element. */
let vx = 0,
  vy = 0,
  cw = 26,
  chh = 26,
  lockEl = null;
(function cursorLoop() {
  let gx = tx,
    gy = ty,
    gw = 26,
    gh = 26;
  if (lockEl) {
    const r = lockEl.getBoundingClientRect();
    gx = r.left + r.width / 2;
    gy = r.top + r.height / 2;
    gw = r.width + 22;
    gh = r.height + 22;
  }
  // damp is the bounce dial: higher = calmer (0.9 is a pure glide)
  const k = lockEl ? 0.1 : 0.14;
  const damp = 0.8;
  vx = (vx + (gx - cx) * k) * damp;
  vy = (vy + (gy - cy) * k) * damp;
  cx += vx;
  cy += vy;
  cw += (gw - cw) * 0.24;
  chh += (gh - chh) * 0.24;
  cursor.style.left = cx + "px";
  cursor.style.top = cy + "px";
  cursor.style.width = cw + "px";
  cursor.style.height = chh + "px";
  requestAnimationFrame(cursorLoop);
})();

/* ---------- reticle lock-on for interactives ---------- */
export const attachBrackets = (el) => {
  el.addEventListener("pointerenter", () => {
    lockEl = el; // reticle springs open around the element
    cursor.classList.add("locked");
    blip(880, 0.04);
  });
  el.addEventListener("pointerleave", () => {
    lockEl = null;
    cursor.classList.remove("locked");
  });
};
document
  .querySelectorAll("header.site a, header.site button")
  .forEach(attachBrackets);

/* ---------- scroll progress ---------- */
const thumb = document.querySelector("#progress i");
addEventListener(
  "scroll",
  () => {
    const p = scrollY / (document.body.scrollHeight - innerHeight || 1);
    thumb.style.transform = `translateY(${p * 55}px)`; // rail 77px − thumb 22px
  },
  { passive: true },
);

/* ---------- seamless marquee ----------
   clones the first span until the track more than fills the viewport,
   then scrolls by exact pixel offset modulo one span's width, so the
   ribbon loops forever with no gap at any screen size */
export function marquee(track, speed = 55) {
  const unit = track.firstElementChild;
  let unitW = 0;
  const fill = () => {
    [...track.children].slice(1).forEach((n) => n.remove());
    unitW = unit.getBoundingClientRect().width;
    if (!unitW) return;
    const copies = Math.ceil((innerWidth + unitW) / unitW);
    for (let i = 0; i < copies; i++) track.append(unit.cloneNode(true));
  };
  fill();
  addEventListener("resize", fill);
  document.fonts?.ready.then(fill); // re-measure once webfonts land
  let off = 0;
  let last = performance.now();
  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (unitW) {
      off = (off + speed * dt) % unitW;
      track.style.transform = `translateX(${-off}px)`;
    }
  })(last);
}

/* ---------- generic reveal-on-scroll ---------- */
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      anime({
        targets: en.target,
        opacity: [0, 1],
        translateY: [36, 0],
        duration: 900,
        delay: +(en.target.dataset.reveal || 0),
        easing: "easeOutQuint",
      });
    });
  },
  { threshold: 0.15 },
);
addEventListener(
  "site:ready",
  () => {
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
  },
  { once: true },
);
