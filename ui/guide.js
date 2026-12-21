// Runs Lexi: draws the globe, moves her eyes and types out what she says.
// Streamlit calls this function again whenever Python sends a new mood or line.

const FRAME = 30; // milliseconds between drawings, so about 30 a second. A fast screen would ask for up to 240
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

// Every symbol has a place on the globe and one of five shapes.
const SYMBOLS = [];
for (let row = -5; row <= 5; row++) {
  const lat = (row * 15 * Math.PI) / 180;
  const count = Math.max(6, Math.round(26 * Math.cos(lat)));
  for (let i = 0; i < count; i++) {
    SYMBOLS.push({ lat, lon: (i / count) * Math.PI * 2, shape: (i * 7 + row * 3 + 50) % 5 });
  }
}

// What Lexi does while she waits, in order: the pose and how many seconds it lasts.
// Add, remove or reorder lines to change her routine.
const ROUTINE = [
  ["sit", 14],
  ["chin", 7],
  ["nap", 8],
  ["stretch", 3.5],
  ["sit", 12],
  ["side", 10],
  ["rest", 2],
  ["away", 2],
];
const SLIDES = ["rest", "away"]; // she slides between these, and flickers between the rest

function drawSymbol(ctx, shape, x, y, w, h) {
  ctx.beginPath();
  if (shape === 0) ctx.rect(x - w * 0.7, y - h, w * 1.4, h * 2);
  else if (shape === 1) { // hourglass
    ctx.moveTo(x - w, y - h); ctx.lineTo(x + w, y - h); ctx.lineTo(x - w, y + h); ctx.lineTo(x + w, y + h);
  } else if (shape === 2) { // arrow
    ctx.moveTo(x - w * 0.8, y - h); ctx.lineTo(x + w, y); ctx.lineTo(x - w * 0.8, y + h);
  } else if (shape === 3) { // lines of text
    for (const dy of [-0.8, 0, 0.8]) ctx.rect(x - w, y + dy * h - h * 0.18, w * (dy > 0 ? 1.2 : 2), h * 0.36);
  } else { // diamond
    ctx.moveTo(x, y - h); ctx.lineTo(x + w, y); ctx.lineTo(x, y + h); ctx.lineTo(x - w, y);
  }
  ctx.closePath();
  ctx.fill();
}

function start(root) {
  const canvas = root.querySelector(".globe");
  const ctx = canvas.getContext("2d");
  const line = root.querySelector(".line");
  const spoken = root.querySelector(".sr");
  const looks = root.querySelectorAll(".look");
  const figures = root.querySelectorAll(".lexi");
  let timer = 0, stopped = false;
  let turn = 0, sweep = 0, energy = 0, push = 0, last = 0, frame = 0, typing = 0, text = null, dragX = null;
  let routine = 0, swap = 0, glance = 0, playing = false;

  let onScreen = true;

  // A timer instead of running on every screen refresh
  function tick() {
    timer = setTimeout(() => {
      if (!onScreen) return tick(); // rest while she's scrolled out of view
      frame = requestAnimationFrame((now) => { draw(now); move(now / 1000); if (!stopped) tick(); });
    }, FRAME);
  }

  // Lexi's small movements. wave(4.5) goes smoothly from 0 to 1 and back every 4.5 seconds.
  function move(time) {
    const wave = (seconds) => 0.5 - 0.5 * Math.cos((time / seconds) * Math.PI * 2);
    const blink = (time % 5) / 0.3; // the first 0.3 seconds of every 5
    const set = (name, value) => root.style.setProperty(name, value);
    set("--breathe", `${(wave(4.5) * 5).toFixed(2)}px`);
    set("--tail", `${(wave(5.5) * 3.2 - 1.2).toFixed(2)}deg`);
    set("--ahoge", `${(wave(3.2) * 3.2 - 1.2).toFixed(2)}deg`);
    set("--blink", blink < 1 ? Math.max(0.06, Math.abs(1 - blink * 2)).toFixed(2) : 1);
    set("--leg-a", `${(3.5 - wave(2.6) * 7).toFixed(2)}deg`);
    set("--leg-b", `${(wave(2.6) * 7 - 3.5).toFixed(2)}deg`);
  }

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const busy = root.dataset.mood === "thinking";
    energy += ((busy ? 1 : 0) - energy) * Math.min(1, dt * 3);
    turn += dt * (0.18 + energy * 0.9) + push;
    push *= 0.94;
    sweep += dt * (0.7 + energy * 2.2);

    const size = canvas.clientWidth;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(size * dpr)) canvas.width = canvas.height = Math.round(size * dpr);
    const s = (size * dpr) / 800;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, 800, 800);

    const cx = 400, cy = 372, r = 288, tilt = 0.28;
    ctx.fillStyle = "#ece3cb";
    for (const p of SYMBOLS) {
      const lon = p.lon + turn;
      const x = Math.cos(p.lat) * Math.sin(lon);
      const z0 = Math.cos(p.lat) * Math.cos(lon);
      const y = Math.sin(p.lat) * Math.cos(tilt) - z0 * Math.sin(tilt);
      const z = Math.sin(p.lat) * Math.sin(tilt) + z0 * Math.cos(tilt);
      const lit = Math.max(0, Math.cos(lon - sweep)) ** 6;
      ctx.globalAlpha = z > 0 ? 0.28 + 0.3 * z + lit * 0.45 : 0.1;
      const h = 4 + 6 * Math.max(0, z) + lit * 2;
      drawSymbol(ctx, p.shape, cx + x * r, cy + y * r, h * (0.35 + 0.65 * Math.abs(z)), h);
    }
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = "#ece3cb";
    ctx.lineWidth = 5;
    ctx.setLineDash([34, 21.3]);
    ctx.lineDashOffset = -turn * 60;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function say(next) {
    if (next === text) return;
    text = next;
    clearInterval(typing);
    spoken.textContent = next;
    root.classList.remove("mouth-open");
    if (calm.matches) { line.textContent = next; return; }
    // The rest of the line is already there but invisible, so the panel doesn't grow as she talks.
    const said = document.createElement("span"), unsaid = document.createElement("span");
    unsaid.style.visibility = "hidden";
    unsaid.textContent = next;
    line.replaceChildren(said, unsaid);
    let i = 0;
    typing = setInterval(() => {
      i += 1;
      said.textContent = next.slice(0, i);
      unsaid.textContent = next.slice(i);
      root.classList.toggle("mouth-open", i < next.length && i % 6 < 3);
      if (i >= next.length) clearInterval(typing);
    }, 24);
  }

  function lookAt(x, y) {
    looks.forEach((eye) => { eye.style.transform = `translate(${x}px, ${y}px)`; });
  }

  function pose(next) {
    if (!root.dataset.act) { root.dataset.act = next; return; } // first pose when the page opens: no flicker
    const now = root.dataset.act;
    clearTimeout(swap); // cancel a change that hasn't happened yet
    if (next === now) return;
    if (calm.matches || (SLIDES.includes(now) && SLIDES.includes(next))) { root.dataset.act = next; return; }
    figures.forEach((figure) => {
      figure.classList.remove("flicker");
      figure.getBoundingClientRect(); // lets the flicker play again
      figure.classList.add("flicker");
    });
    swap = setTimeout(() => { root.dataset.act = next; }, 110);
  }

  function play(step) {
    const [next, seconds] = ROUTINE[step % ROUTINE.length];
    pose(next);
    clearInterval(glance);
    if (next === "chin") {
      let side = 1;
      glance = setInterval(() => { side = -side; lookAt(side * 6, -3); }, 1500);
    }
    routine = setTimeout(() => play(step + 1), seconds * 1000);
  }

  function stopPlaying() {
    playing = false;
    clearTimeout(routine);
    clearInterval(glance);
    pose("rest");
  }

  function look(event) {
    const box = canvas.getBoundingClientRect();
    const dx = (event.clientX - (box.left + box.width / 2)) / window.innerWidth;
    const dy = (event.clientY - (box.top + box.height / 2)) / window.innerHeight;
    if (root.dataset.mood !== "thinking") lookAt(Math.max(-7, Math.min(7, dx * 16)), Math.max(-5, Math.min(6, dy * 12)));
  }

  const grab = (e) => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); };
  const drag = (e) => { if (dragX !== null) { push = (e.clientX - dragX) * 0.004; dragX = e.clientX; } };
  const drop = () => { dragX = null; };
  canvas.addEventListener("pointerdown", grab);
  canvas.addEventListener("pointermove", drag);
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  window.addEventListener("pointermove", look, { passive: true });
  const resized = new ResizeObserver(() => { if (calm.matches) draw(performance.now()); });
  resized.observe(canvas);
  const visible = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; });
  visible.observe(canvas);
  if (calm.matches) draw(performance.now()); else tick();

  return {
    update({ mood, line: next, idlePoses }) {
      root.dataset.mood = mood;
      if (mood === "thinking") lookAt(5, -6);
      const shouldPlay = mood === "idle" && idlePoses && !calm.matches;
      if (shouldPlay && !playing) { playing = true; play(0); }
      if (!shouldPlay && playing) stopPlaying();
      say(next);
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      clearInterval(typing);
      clearTimeout(routine);
      clearTimeout(swap);
      clearInterval(glance);
      resized.disconnect();
      visible.disconnect();
      window.removeEventListener("pointermove", look);
      canvas.removeEventListener("pointerdown", grab);
      canvas.removeEventListener("pointermove", drag);
      canvas.removeEventListener("pointerup", drop);
      canvas.removeEventListener("pointercancel", drop);
    },
  };
}

const running = new WeakMap();

export default function ({ data, parentElement }) {
  const root = parentElement.querySelector(".guide");
  if (!running.has(root)) running.set(root, start(root));
  running.get(root).update(data);
  return () => {
    running.get(root)?.stop();
    running.delete(root);
  };
}
