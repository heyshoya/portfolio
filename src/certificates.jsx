// Certificates, "The Desk" (chapter 06).
// All six certificates are small pinned cards on a board. Visitors can drag
// them with mouse or touch, tap one to read a bit more, and tidy or shuffle the lot.
import "./certificates-desk.css";

const CARDS = [
  {
    short: "Pursuit '25 Winner",
    title: "Pursuit '25 // Winner",
    description: "Takeshi Castle — ISTE National Level Symposium (SSGMCE)",
    date: "March 2025",
    tag: "WINNER",
    image: "./certificates/cert-pursuit-winner.jpg",
  },
  {
    short: "Project Xpo 2K25",
    title: "Project Xpo 2K25",
    description: "National Level Project Competition — Padm. Dr. V.B. Kolte COE",
    date: "April 2025",
    tag: "PROJECT COMP",
    image: "./certificates/cert-project-xpo.jpg",
  },
  {
    short: "Digital FabLab",
    title: "Digital FABLAB",
    description: "Web Development Module — Digital FABLAB at SSGMCE Shegaon",
    date: "2024–25",
    tag: "FABLAB",
    image: "./certificates/cert-web-development.jpg",
  },
  {
    short: "Jagdamba Electricals",
    title: "Jagdamba Electricals",
    description: "7-Day Industrial Training & Transformer Repair — Jagdamba Electricals & Engg.",
    date: "July 2026",
    tag: "INTERNSHIP",
    image: "./certificates/cert-jagdamba-training.jpg",
  },
  {
    short: "NxtWave Gen AI",
    title: "NxtWave // Gen AI Model",
    description: "AI for Students: Build Your Own Generative AI Model Workshop",
    date: "Feb 2025",
    tag: "GEN AI MODEL",
    image: "./certificates/cert-nxtwave-genai.jpg",
  },
  {
    short: "MS-CIT 93%",
    title: "MS-CIT // 93% Distinction",
    description: "Maharashtra State Certificate in Information Technology (Score: 93/100)",
    date: "June 2022",
    tag: "MS-CIT 93%",
    image: "./certificates/cert-mscit-93.jpg",
  },
];

const N = CARDS.length;
const PAD = 14;

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const pad2 = (n) => String(n).padStart(2, "0");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---- red dither ------------------------------------------------------------
// Each certificate is turned once into a coarse, red-on-black ordered dither
// (4x4 Bayer). The result is cached per image, so the six cards cost one
// small pass each and the photo itself is only shown on hover or tap.
const DITHER_W = 120; // dither cells across; the card frame is 4:3
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const ditherCache = new Map();

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image failed"));
    img.src = src;
  });
}

function renderDither(img) {
  const W = DITHER_W;
  const H = Math.round(W * 0.75);
  const sw = img.naturalWidth || 800;
  const sh = img.naturalHeight || 600;
  const s = Math.max(W / sw, H / sh); // cover-crop, same as the card frame
  const dw = sw * s;
  const dh = sh * s;

  const scan = document.createElement("canvas");
  scan.width = W;
  scan.height = H;
  const sctx = scan.getContext("2d", { willReadFrequently: true });
  sctx.fillStyle = "#000";
  sctx.fillRect(0, 0, W, H);
  sctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  const px = sctx.getImageData(0, 0, W, H).data;

  // Luminance, lifted a little so dark photos still read
  const L = new Float32Array(W * H);
  for (let k = 0; k < W * H; k++) {
    const p = k * 4;
    const lum = (0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2]) / 255;
    L[k] = Math.pow(lum, 0.8);
  }

  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const octx = out.getContext("2d");
  const id = octx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      const xl = x > 0 ? k - 1 : k;
      const xr = x < W - 1 ? k + 1 : k;
      const yu = y > 0 ? k - W : k;
      const yd = y < H - 1 ? k + W : k;
      // Edges of the photo get pushed up so they read as red noise
      const edge = Math.abs(L[xr] - L[xl]) + Math.abs(L[yd] - L[yu]);
      const v = clamp((L[k] + edge * 0.9 - 0.5) * 1.3 + 0.5, 0, 1);
      const t = (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      const q = k * 4;
      id.data[q] = v > t ? 255 : 0; // #ff0000 on black
      id.data[q + 1] = 0;
      id.data[q + 2] = 0;
      id.data[q + 3] = 255;
    }
  }
  octx.putImageData(id, 0, 0);
  return out.toDataURL("image/png");
}

function ditherImage(src) {
  if (!ditherCache.has(src)) {
    ditherCache.set(src, loadImage(src).then(renderDither));
  }
  return ditherCache.get(src);
}

// Small seeded PRNG so the first scatter is the same on every visit.
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function initDesk(root) {
  root.classList.add("cdesk");

  // Toolbar above the board
  const toolbar = el("div", "cdesk-toolbar");
  const hint = el("span", "cdesk-hint", "DRAG TO EXPLORE");
  const tools = el("div", "cdesk-tools");
  const shuffleBtn = el("button", "cdesk-btn", "SHUFFLE");
  shuffleBtn.type = "button";
  const tidyBtn = el("button", "cdesk-btn", "TIDY");
  tidyBtn.type = "button";
  tools.append(shuffleBtn, tidyBtn);
  toolbar.append(hint, tools);

  // Board
  const board = el("div", "cdesk-board");
  board.setAttribute("role", "region");
  board.setAttribute("aria-label", "Certificates board. Drag the cards to move them, press a card to read more.");

  const pieces = [];
  const cards = CARDS.map((c, i) => {
    const card = el("div", "cdesk-card");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `${pad2(i + 1)} ${c.title}. Press Enter to open.`);

    const tilt = el("div", "cdesk-tilt");
    tilt.style.setProperty("--d", `${i * 90}ms`);

    const pin = el("span", "cdesk-pin");
    const shot = el("div", "cdesk-shot");
    // Red dither sits on top of the real photo until the card is hovered or locked
    const dith = el("img", "cdesk-dither");
    dith.alt = "";
    dith.draggable = false;
    dith.setAttribute("aria-hidden", "true");
    const img = el("img", "cdesk-real");
    img.src = c.image;
    img.alt = "";
    img.draggable = false;
    img.loading = "lazy";
    img.decoding = "async";
    shot.append(dith, img);

    const cap = el("div", "cdesk-cap");
    cap.append(el("span", "cdesk-num", pad2(i + 1)), el("span", "cdesk-name", c.short));

    tilt.append(pin, shot, cap);
    card.append(tilt);
    board.append(card);
    pieces.push({ card, dith, src: c.image });
    return card;
  });

  // Expanded view, kept inside the board
  const sheet = el("div", "cdesk-sheet");
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-label", "Certificate details");
  const panel = el("div", "cdesk-panel");
  const sImg = el("img", "cdesk-sheet-img");
  sImg.draggable = false;
  sImg.alt = "";
  const sNum = el("div", "cdesk-sheet-num");
  const sTitle = el("h3", "cdesk-sheet-title");
  const sDesc = el("p", "cdesk-sheet-desc");
  const sMeta = el("div", "cdesk-sheet-meta");
  const closeBtn = el("button", "cdesk-btn cdesk-close", "CLOSE");
  closeBtn.type = "button";
  panel.append(sImg, sNum, sTitle, sDesc, sMeta, closeBtn);
  sheet.append(panel);
  board.append(sheet);

  // Scanlines sit over everything but do not catch pointers
  board.append(el("div", "cdesk-scan"));

  root.append(toolbar, board);

  // ---- state and layout -------------------------------------------------
  const state = CARDS.map(() => ({ x: 0, y: 0, r: 0, tilt: 0 }));
  let M = null;
  let zTop = 10;
  let drag = null;
  let openIdx = -1;
  let openedAt = 0;
  let booted = false;

  // Which cards show the real photo: hovered with a mouse, or locked by a click or tap.
  // Only one card can be locked at a time; clicking elsewhere on the board unlocks it.
  const hoverOn = CARDS.map(() => false);
  let lockedIdx = -1;
  function paint(i) {
    cards[i].classList.toggle("is-real", hoverOn[i] || lockedIdx === i);
    cards[i].classList.toggle("is-locked", lockedIdx === i);
  }
  function lockOn(i) {
    const prev = lockedIdx;
    lockedIdx = i;
    if (prev >= 0) paint(prev);
    if (i >= 0) paint(i);
  }

  function metrics() {
    const W = board.clientWidth;
    const cols = W >= 960 ? 4 : W >= 520 ? 3 : 2;
    const cellW = Math.floor((W - PAD * 2) / cols);
    const target = W >= 960 ? 230 : W >= 520 ? 190 : 150;
    const cardW = Math.min(target, cellW - 12);
    const cardH = Math.round((cardW - 16) * 0.75 + 70);
    const cellH = cardH + (W >= 520 ? 48 : 30);
    const rows = Math.ceil(N / cols);
    const H = rows * cellH + PAD * 2;
    return { W, cols, cellW, cellH, cardW, cardH, H };
  }

  function apply(i) {
    const s = state[i];
    const c = cards[i];
    c.style.setProperty("--x", `${s.x.toFixed(1)}px`);
    c.style.setProperty("--y", `${s.y.toFixed(1)}px`);
    c.style.setProperty("--r", `${s.r.toFixed(2)}deg`);
    c.style.setProperty("--tilt", `${s.tilt.toFixed(2)}deg`);
  }

  function clampState(i) {
    const s = state[i];
    s.x = clamp(s.x, 0, M.W - M.cardW);
    s.y = clamp(s.y, 0, M.H - M.cardH);
  }

  // mode: "scatter" (loose, seeded), "shuffle" (random slots, looser), "tidy" (neat grid)
  function place(mode, rnd) {
    board.style.setProperty("--w", `${M.cardW}px`);
    board.style.height = `${M.H}px`;

    const slots = CARDS.map((_, k) => k);
    if (mode === "shuffle") {
      for (let k = slots.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [slots[k], slots[j]] = [slots[j], slots[k]];
      }
    }
    const loose = mode !== "tidy";
    const freeX = M.cellW - M.cardW;
    const freeY = M.cellH - M.cardH;
    const spreadX = Math.max(freeX, 16) * 0.9;
    const spreadY = freeY * 0.7;

    slots.forEach((slot, i) => {
      const col = slot % M.cols;
      const row = Math.floor(slot / M.cols);
      // A short last row (e.g. 2 cards under 4 columns) is centred, not left hanging
      const rowCount = Math.min(M.cols, N - row * M.cols);
      const shift = (M.cols - rowCount) / 2;
      const s = state[i];
      const jx = loose ? (rnd() - 0.5) * spreadX : 0;
      const jy = loose ? (rnd() - 0.5) * spreadY : 0;
      s.x = PAD + (col + shift) * M.cellW + freeX / 2 + jx;
      s.y = PAD + row * M.cellH + freeY / 2 + jy;
      s.r = loose ? (rnd() - 0.5) * (mode === "shuffle" ? 12 : 10) : (rnd() - 0.5) * 1.2;
      s.tilt = 0;
      clampState(i);
      apply(i);
    });
  }

  // ---- drop in on scroll -------------------------------------------------
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          board.classList.add("is-in");
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(board);
  } else {
    board.classList.add("is-in");
  }

  // ---- dither each certificate once, when the board nears the screen -----
  const startDither = () =>
    pieces.forEach(({ card, dith, src }) => {
      ditherImage(src)
        .then((url) => {
          dith.src = url;
          card.classList.add("has-dither");
        })
        .catch(() => card.classList.add("no-dither"));
    });
  if ("IntersectionObserver" in window) {
    const ioDither = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        ioDither.disconnect();
        startDither();
      },
      { rootMargin: "400px 0px" }
    );
    ioDither.observe(board);
  } else {
    startDither();
  }

  // ---- layout on first size and on resize -------------------------------
  let lastW = 0;
  const ro = new ResizeObserver(() => {
    const W = board.clientWidth;
    if (!W) return;

    if (!booted) {
      booted = true;
      M = metrics();
      place("scatter", mulberry32(7));
      lastW = W;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => board.classList.add("is-ready"))
      );
      return;
    }

    if (W === lastW) return;
    lastW = W;
    const prev = M;
    const next = metrics();
    if (next.cols !== prev.cols) {
      M = next;
      place("tidy", Math.random);
      return;
    }
    const sx = next.W / prev.W;
    const sy = next.H / prev.H;
    M = next;
    board.style.setProperty("--w", `${M.cardW}px`);
    board.style.height = `${M.H}px`;
    state.forEach((s, i) => {
      s.x *= sx;
      s.y *= sy;
      clampState(i);
      apply(i);
    });
  });
  ro.observe(board);

  // ---- expanded view -----------------------------------------------------
  function openSheet(i) {
    if (openIdx >= 0) return;
    const c = CARDS[i];
    sImg.src = c.image;
    sImg.alt = c.title;
    sNum.textContent = `NO. ${pad2(i + 1)} / ${pad2(N)}`;
    sTitle.textContent = c.title;
    sDesc.textContent = c.description;
    sMeta.textContent = `${c.date}  //  ${c.tag}`;
    sheet.classList.add("is-open");
    openIdx = i;
    openedAt = performance.now();
    closeBtn.focus({ preventScroll: true });
    const r = board.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      board.scrollIntoView({ block: "nearest" });
    }
  }

  function closeSheet() {
    if (openIdx < 0) return;
    const i = openIdx;
    openIdx = -1;
    sheet.classList.remove("is-open");
    cards[i].focus({ preventScroll: true });
  }

  closeBtn.addEventListener("click", closeSheet);
  sheet.addEventListener("click", (e) => {
    // Ignore the second tap of a double-click that opened the sheet
    if (e.target === sheet && performance.now() - openedAt > 450) closeSheet();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (openIdx >= 0) closeSheet();
    else lockOn(-1);
  });

  // A press on empty board space returns the locked card to the dither
  board.addEventListener("pointerdown", (e) => {
    if (openIdx >= 0 || lockedIdx < 0) return;
    if (e.target.closest && e.target.closest(".cdesk-card")) return;
    lockOn(-1);
  });

  // ---- drag, tap and keyboard per card -----------------------------------
  cards.forEach((card, i) => {
    card.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (openIdx >= 0) return;
      e.preventDefault();
      card.focus({ preventScroll: true });
      drag = {
        i,
        id: e.pointerId,
        sx: e.clientX,
        sy: e.clientY,
        ox: state[i].x,
        oy: state[i].y,
        lx: e.clientX,
        lt: e.timeStamp,
        t0: e.timeStamp,
        moved: false,
      };
      try {
        card.setPointerCapture(e.pointerId);
      } catch (_) {
        /* capture is a nicety; the drag still works without it */
      }
      card.classList.add("is-drag");
      card.style.zIndex = String(++zTop);
    });

    card.addEventListener("pointermove", (e) => {
      if (!drag || drag.id !== e.pointerId || drag.i !== i) return;
      const dx = e.clientX - drag.sx;
      const dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) > 6) drag.moved = true;
      const s = state[i];
      s.x = clamp(drag.ox + dx, 0, M.W - M.cardW);
      s.y = clamp(drag.oy + dy, 0, M.H - M.cardH);
      const dt = Math.max(1, e.timeStamp - drag.lt);
      const v = (e.clientX - drag.lx) / dt;
      s.tilt = s.tilt * 0.6 + clamp(v * 90, -9, 9) * 0.4;
      drag.lx = e.clientX;
      drag.lt = e.timeStamp;
      apply(i);
    });

    const finish = (e, cancelled) => {
      if (!drag || drag.id !== e.pointerId || drag.i !== i) return;
      const d = drag;
      drag = null;
      card.classList.remove("is-drag");
      state[i].tilt = 0;
      apply(i);
      try {
        card.releasePointerCapture(e.pointerId);
      } catch (_) {
        /* already released */
      }
      // Re-read hover once the drag is over, so the card settles where the pointer is
      if (e.pointerType === "mouse") hoverOn[i] = card.matches(":hover");
      paint(i);
      // A tap or click reveals the real photo; a second one opens the full view
      if (!cancelled && !d.moved && e.timeStamp - d.t0 < 400) {
        if (lockedIdx === i) openSheet(i);
        else lockOn(i);
      }
    };
    card.addEventListener("pointerup", (e) => finish(e, false));
    card.addEventListener("pointercancel", (e) => finish(e, true));

    // Hover reveals the real photo for mouse only; touch has no hover
    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || (drag && drag.i === i)) return;
      hoverOn[i] = true;
      paint(i);
    });
    card.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse" || (drag && drag.i === i)) return;
      hoverOn[i] = false;
      paint(i);
    });

    card.addEventListener("dblclick", () => openSheet(i));

    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openSheet(i);
        return;
      }
      const step = 18;
      const moves = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const m = moves[e.key];
      if (!m) return;
      e.preventDefault();
      card.style.zIndex = String(++zTop);
      state[i].x += m[0];
      state[i].y += m[1];
      clampState(i);
      apply(i);
    });
  });

  board.addEventListener("dragstart", (e) => e.preventDefault());

  // ---- toolbar -----------------------------------------------------------
  shuffleBtn.addEventListener("click", () => {
    if (!M || openIdx >= 0) return;
    place("shuffle", Math.random);
  });
  tidyBtn.addEventListener("click", () => {
    if (!M || openIdx >= 0) return;
    place("tidy", Math.random);
  });
}

const mountContainer = document.getElementById("certificatesCarouselRoot");
if (mountContainer) initDesk(mountContainer);
