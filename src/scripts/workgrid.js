/* Work-grid cells: procedural thumbnail art + halftone-dither circular
   hover reveal (the expanding dotted-circle transition). Each cell has two
   painted states (idle / hover) and a dot-mask that grows from the pointer. */

const PALETTES = {
  aster:  { bg: "#efece2", fg: "#161613", alt: "#b4f229" },
  pill:   { bg: "#e14e1d", fg: "#f4f1e8", alt: "#111" },
  icons:  { bg: "#141414", fg: "#eceae4", alt: "#b4f229" },
  dark:   { bg: "#0d0d0d", fg: "#b4f229", alt: "#333" },
  grid:   { bg: "#e6e2d6", fg: "#c2410c", alt: "#1e40af" },
  logo:   { bg: "#2f7df6", fg: "#ffffff", alt: "#0b3f9e" },
  poster: { bg: "#d96a6a", fg: "#1a1a1a", alt: "#f2ead8" },
  glyph:  { bg: "#c8c4e0", fg: "#2a2440", alt: "#7a6ff0" },
  phone:  { bg: "#f0ede4", fg: "#111", alt: "#2f7df6" },
};

/* ---- procedural artwork (swap for drawImage(yourAsset) when ready) ---- */
function paint(c, W, H, style, hover) {
  const { bg, fg, alt } = PALETTES[style];
  c.fillStyle = hover ? fg : bg;
  c.fillRect(0, 0, W, H);
  c.fillStyle = hover ? bg : fg;
  c.strokeStyle = c.fillStyle;
  const cx = W / 2, cy = H / 2, m = Math.min(W, H);

  if (style === "aster") {
    c.save(); c.translate(cx, cy);
    if (hover) c.rotate(Math.PI / 5);
    c.lineWidth = m * .085; c.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      c.rotate((Math.PI * 2) / 5);
      c.beginPath(); c.moveTo(0, -m * .07); c.lineTo(0, -m * .26); c.stroke();
    }
    c.restore();
  } else if (style === "pill") {
    c.beginPath(); c.roundRect(W * .1, H * .3, W * .8, H * .4, H * .2); c.fill();
    c.fillStyle = hover ? fg : bg;
    c.beginPath(); c.arc(W * .68, cy, H * .17, 0, 7); c.fill();
    c.fillStyle = hover ? bg : fg;
    c.font = `600 ${m * .1}px "IBM Plex Mono", monospace`;
    c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText(hover ? "hover" : "Inspire", W * .16, cy + 1);
  } else if (style === "icons") {
    c.lineWidth = 1.6;
    const cell = W / 6;
    for (let r = 1; r < 4; r++) for (let q = 1; q < 5; q++) {
      const x = q * cell + cell / 2, y = r * cell + cell / 2 + H * .08, s = cell * .26;
      c.beginPath();
      const k = (r * 5 + q + (hover ? 1 : 0)) % 3;
      if (k === 0) c.arc(x, y, s, 0, 7);
      else if (k === 1) c.rect(x - s, y - s, s * 2, s * 2);
      else { c.moveTo(x, y - s); c.lineTo(x + s, y + s); c.lineTo(x - s, y + s); c.closePath(); }
      c.stroke();
    }
  } else if (style === "dark") {
    for (let y = H * .18; y < H * .82; y += 10) {
      const w = W * (hover ? .3 + .5 * Math.abs(Math.sin(y)) : .76 * ((y * 7919) % 100) / 100);
      c.fillRect(W * .12, y, Math.max(8, w), 3);
    }
  } else if (style === "grid") {
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 2 ? (hover ? alt : fg) : (hover ? fg : alt);
      const gx = (i % 4) * W / 4, gy = Math.floor(i / 4) * H / 3;
      c.fillRect(gx + 8, gy + 8, W / 4 - 16, H / 3 - 16);
    }
  } else if (style === "logo") {
    c.save(); c.translate(cx, cy); if (hover) c.rotate(-.35);
    c.beginPath();
    c.moveTo(-m * .22, m * .2); c.lineTo(0, -m * .24); c.lineTo(m * .22, m * .2);
    c.lineTo(m * .09, m * .2); c.lineTo(0, .0); c.lineTo(-m * .09, m * .2);
    c.closePath(); c.fill();
    c.beginPath(); c.arc(m * .2, -m * .16, m * .06, 0, 7); c.fill();
    c.restore();
  } else if (style === "poster") {
    ["SEE", "HEAR", "TOUCH"].forEach((w, i) => {
      const y = H * .22 + i * H * .24;
      c.fillStyle = hover ? bg : alt;
      c.fillRect(W * .14, y, W * .72, H * .17);
      c.fillStyle = hover ? fg : "#1a1a1a";
      c.font = `700 ${m * .09}px "Space Grotesk", sans-serif`;
      c.textAlign = "right"; c.textBaseline = "middle";
      c.fillText(w, W * .82, y + H * .085);
    });
  } else if (style === "glyph") {
    c.font = `700 ${m * .34}px "IBM Plex Mono", monospace`;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(hover ? "◨◧" : "◧◨", cx, cy);
    c.font = `400 ${m * .07}px "IBM Plex Mono", monospace`;
    c.fillText("SYSTEM/01", cx, H * .84);
  } else if (style === "phone") {
    const pw = W * .34, ph = H * .78;
    c.fillStyle = hover ? bg : "#fff";
    c.strokeStyle = hover ? bg : fg;
    c.lineWidth = 2.5;
    c.beginPath(); c.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 18); c.stroke();
    c.fillStyle = hover ? bg : alt;
    for (let i = 0; i < 4; i++)
      c.beginPath(), c.roundRect(cx - pw / 2 + 10, cy - ph / 2 + 14 + i * (ph / 5), pw - 20, ph / 6, 6), c.fill();
  }
}

/* ---- halftone circular reveal ----
   dots on a grid: each dot's radius keys off distance to an expanding front,
   giving the dithered-edge circle from the reference. */
function makeCell(p, idx) {
  const cell = document.createElement("a");
  cell.className = "cell";
  cell.href = p.url || "#";
  if (/^https?:/.test(p.url || "")) {
    cell.target = "_blank";
    cell.rel = "noopener";
  }
  cell.setAttribute("data-reveal", String((idx % 3) * 90));
  cell.innerHTML = `
    <span class="flag">OPEN PROJECT</span>
    <div class="frame"><canvas></canvas></div>
    <div class="cap"><span>${p.name}</span><span>${p.years}&nbsp;&nbsp;<span class="arrow">${p.tag}</span></span></div>`;

  const cv = cell.querySelector("canvas");
  const c = cv.getContext("2d");
  let W = 0, H = 0, idle, hov;

  // optional image card (e.g. SVG from the highlight-cards skill):
  // idle = the image, hover = inverted duotone of it
  let img = null;
  if (p.image) {
    img = new Image();
    img.src = p.image;
    img.onload = size;
  }

  const size = () => {
    const r = cv.parentElement.getBoundingClientRect();
    W = cv.width = Math.max(2, r.width * devicePixelRatio);
    H = cv.height = Math.max(2, r.height * devicePixelRatio);
    idle = new OffscreenCanvas(W, H);
    hov = new OffscreenCanvas(W, H);
    if (img && img.complete && img.naturalWidth) {
      const ic = idle.getContext("2d");
      const hc = hov.getContext("2d");
      // cover-fit
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      const dx = (W - dw) / 2, dy = (H - dh) / 2;
      ic.drawImage(img, dx, dy, dw, dh);
      hc.filter = "invert(1)";
      hc.drawImage(img, dx, dy, dw, dh);
    } else {
      paint(idle.getContext("2d"), W, H, p.style, false);
      paint(hov.getContext("2d"), W, H, p.style, true);
    }
    c.drawImage(idle, 0, 0);
  };
  requestAnimationFrame(size);
  addEventListener("resize", size);

  let t = 0, target = 0, px = 0.5, py = 0.5, rafId = null;
  const DOT = 14 * devicePixelRatio;

  function frame() {
    t += (target - t) * 0.11;
    if (Math.abs(target - t) < 0.004) t = target;
    c.drawImage(idle, 0, 0);
    if (t > 0.003) {
      const maxR = Math.hypot(W, H);
      const front = t * maxR;
      // build dot mask
      c.save();
      c.beginPath();
      const ox = px * W, oy = py * H;
      for (let gy = DOT / 2; gy < H + DOT; gy += DOT) {
        for (let gx = DOT / 2; gx < W + DOT; gx += DOT) {
          const d = Math.hypot(gx - ox, gy - oy);
          // dot radius: full inside the front, dithered falloff at the edge
          const rr = Math.max(0, Math.min(1, (front - d) / (maxR * 0.18))) * DOT * 0.72;
          if (rr > 0.4) { c.moveTo(gx + rr, gy); c.arc(gx, gy, rr, 0, 7); }
        }
      }
      c.clip();
      c.drawImage(hov, 0, 0);
      c.restore();
    }
    if (t !== target) rafId = requestAnimationFrame(frame);
    else rafId = null;
  }
  const kick = () => { rafId ??= requestAnimationFrame(frame); };

  cell.addEventListener("pointerenter", (e) => {
    const r = cv.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width;
    py = (e.clientY - r.top) / r.height;
    target = 1; kick();
  });
  cell.addEventListener("pointerleave", () => { target = 0; kick(); });
  return cell;
}

export { makeCell };
