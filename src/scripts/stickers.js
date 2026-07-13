/* Falling stickers: matter.js world. Procedurally-drawn sticker sprites
   (badge, pill, asterisk, smiley, barcode, star) drop in when the section
   scrolls into view, stack on the floor, and can be grabbed and tossed. */
import Matter from "matter-js";

const { Engine, Bodies, Composite, Mouse, MouseConstraint, Runner, Body } = Matter;

/* ---------- sprite factory: draw a sticker onto an offscreen canvas ---------- */
function makeSprite(kind, size) {
  const px = size * devicePixelRatio;
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const c = cv.getContext("2d");
  const m = px, cx = m / 2, cy = m / 2;
  c.lineWidth = m * 0.02;

  const stickerBase = (fill) => {
    c.fillStyle = fill;
    c.strokeStyle = "rgba(255,255,255,.9)";
    c.lineWidth = m * 0.045; // white die-cut border
  };

  if (kind === "badge") {
    // serrated circular badge
    stickerBase("#e14e1d");
    c.beginPath();
    const R = m * 0.46, r = m * 0.4, teeth = 24;
    for (let i = 0; i <= teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const rad = i % 2 ? R : r;
      c.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#f4f1e8";
    c.font = `700 ${m * 0.13}px "IBM Plex Mono", monospace`;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("100%", cx, cy - m * 0.06);
    c.fillText("FRESH", cx, cy + m * 0.09);
  } else if (kind === "pill") {
    stickerBase("#b4f229");
    c.beginPath(); c.roundRect(m * 0.06, m * 0.3, m * 0.88, m * 0.4, m * 0.2);
    c.fill(); c.stroke();
    c.fillStyle = "#111";
    c.font = `700 ${m * 0.14}px "Space Grotesk", sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("HELLO™", cx, cy + 1);
  } else if (kind === "aster") {
    stickerBase("#efece2");
    c.beginPath(); c.arc(cx, cy, m * 0.45, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = "#161613"; c.lineWidth = m * 0.07; c.lineCap = "round";
    c.save(); c.translate(cx, cy);
    for (let i = 0; i < 5; i++) {
      c.rotate((Math.PI * 2) / 5);
      c.beginPath(); c.moveTo(0, -m * 0.08); c.lineTo(0, -m * 0.3); c.stroke();
    }
    c.restore();
  } else if (kind === "smiley") {
    stickerBase("#ffd23e");
    c.beginPath(); c.arc(cx, cy, m * 0.45, 0, 7); c.fill(); c.stroke();
    c.fillStyle = "#111";
    c.beginPath(); c.arc(cx - m * 0.15, cy - m * 0.1, m * 0.055, 0, 7); c.fill();
    c.beginPath(); c.arc(cx + m * 0.15, cy - m * 0.1, m * 0.055, 0, 7); c.fill();
    c.strokeStyle = "#111"; c.lineWidth = m * 0.045; c.lineCap = "round";
    c.beginPath(); c.arc(cx, cy + m * 0.05, m * 0.2, 0.2, Math.PI - 0.2); c.stroke();
  } else if (kind === "barcode") {
    stickerBase("#f4f1e8");
    c.beginPath(); c.roundRect(m * 0.08, m * 0.26, m * 0.84, m * 0.48, m * 0.04);
    c.fill(); c.stroke();
    c.fillStyle = "#111";
    let x = m * 0.14;
    while (x < m * 0.86) {
      const w = m * (0.012 + ((x * 7919) % 10) / 10 * 0.03);
      c.fillRect(x, m * 0.32, w, m * 0.28);
      x += w + m * 0.02;
    }
    c.font = `400 ${m * 0.07}px "IBM Plex Mono", monospace`;
    c.textAlign = "center";
    c.fillText("0 2026 00", cx, m * 0.68);
  } else {
    // star
    stickerBase("#7a6ff0");
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 ? m * 0.2 : m * 0.46;
      c.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#fff";
    c.font = `700 ${m * 0.11}px "Space Grotesk", sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("WOW", cx, cy);
  }
  return cv;
}

export function mountStickers(host, canvas) {
  const ctx = canvas.getContext("2d");
  const engine = Engine.create({ gravity: { x: 0, y: 1.1 } });
  const runner = Runner.create();

  let W = 0, H = 0;
  const size = () => {
    W = host.clientWidth; H = host.clientHeight;
    canvas.width = W * devicePixelRatio;
    canvas.height = H * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  };
  size();
  addEventListener("resize", size);

  // static bounds: floor + walls
  const bounds = [
    Bodies.rectangle(W / 2, H + 40, W * 2, 80, { isStatic: true }),
    Bodies.rectangle(-40, H / 2, 80, H * 4, { isStatic: true }),
    Bodies.rectangle(W + 40, H / 2, 80, H * 4, { isStatic: true }),
  ];
  Composite.add(engine.world, bounds);

  // stickers
  const KINDS = ["badge", "pill", "aster", "smiley", "barcode", "star"];
  const stickers = [];
  const spawn = () => {
    const count = Math.min(26, Math.max(14, Math.floor(W / 70)));
    for (let i = 0; i < count; i++) {
      const kind = KINDS[i % KINDS.length];
      const size_ = 70 + Math.random() * 80;
      const sprite = makeSprite(kind, size_);
      const isPill = kind === "pill" || kind === "barcode";
      const body = isPill
        ? Bodies.rectangle(0, 0, size_ * 0.9, size_ * 0.45, {})
        : Bodies.circle(0, 0, size_ * 0.46, {});
      Body.setPosition(body, {
        x: W * 0.12 + Math.random() * W * 0.76,
        y: -150 - Math.random() * H * 1.6, // staggered drop heights
      });
      Body.setAngle(body, Math.random() * Math.PI * 2);
      Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.12);
      body.restitution = 0.35;
      body.friction = 0.4;
      stickers.push({ body, sprite, size: size_ });
      Composite.add(engine.world, body);
    }
  };

  // grab & toss
  const mouse = Mouse.create(canvas);
  mouse.pixelRatio = devicePixelRatio;
  const mc = MouseConstraint.create(engine, {
    mouse,
    constraint: { stiffness: 0.15, render: { visible: false } },
  });
  Composite.add(engine.world, mc);
  // let page scroll still work over the canvas
  mouse.element.removeEventListener("wheel", mouse.mousewheel);
  mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);

  // draw loop
  let started = false;
  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const s of stickers) {
      const { x, y } = s.body.position;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.body.angle);
      // soft drop shadow for the die-cut look
      ctx.shadowColor = "rgba(0,0,0,.35)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      ctx.drawImage(s.sprite, -s.size / 2, -s.size / 2, s.size, s.size);
      ctx.restore();
    }
    requestAnimationFrame(draw);
  }

  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !started) {
      started = true;
      spawn();
      Runner.run(runner, engine);
      draw();
    }
  }, { threshold: 0.3 }).observe(host);
}
