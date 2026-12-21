// The falling 0s and 1s down the left and right sides of the page.

const FRAME = 50;        // milliseconds between drawings (20 a second)
const OPACITY = 0.85;    // how solid all the digits are (1 = full, 0.15 = barely there)
const CHANGE = 0.03;     // how often a digit flips between 0 and 1 (0 = never, 1 = always)
const PAGE_WIDTH = 1096; // the widest the middle of the page gets, same as --page in page.css
const DEEPEST = 320;     // on very wide screens, the rain stops this far from the edge

const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

// Three layers, like the picture: tiny digits far away, big blurry ones up close.
const LAYERS = [
  { size: 11, gap: 10, speed: [18, 40], light: [0.25, 0.6], blur: 0 },
  { size: 19, gap: 34, speed: [40, 80], light: [0.55, 0.95], blur: 0 },
  { size: 46, gap: 120, speed: [70, 110], light: [0.55, 0.85], blur: 2 },
];

const between = ([low, high]) => low + Math.random() * (high - low);
const digit = () => (Math.random() < 0.5 ? 0 : 1);

// Drawing text is slow, so each digit is drawn once here and then stamped many times.
function makeStamp(text, { size, blur }, dpr) {
  const stamp = document.createElement("canvas");
  const room = size * 2;
  stamp.width = stamp.height = room * dpr;
  const ctx = stamp.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.font = `600 ${size}px Consolas, "Courier New", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#5b8cff";
  ctx.shadowBlur = size * 0.45 * dpr;
  if (blur) ctx.filter = `blur(${blur}px)`;
  ctx.fillStyle = "#d3e0ff";
  ctx.fillText(text, room / 2, room / 2);
  return stamp;
}

function start(canvas) {
  const ctx = canvas.getContext("2d");
  let columns = [], stamps = [], last = 0, timer = 0, width = 0, height = 0, dpr = 1, stopped = false;

  function setUp() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stamps = LAYERS.map((layer) => ["0", "1"].map((text) => makeStamp(text, layer, dpr)));

    // Full brightness beside the page, then a quick fade so digits never sit behind the words.
    const side = Math.min(DEEPEST, Math.max(14, (width - PAGE_WIDTH) / 2 - 20));
    const fade = Math.min(48, side);
    const phone = width <= 640; // phones only have room for one column on each side
    columns = [];
    LAYERS.forEach((layer, number) => {
      if (phone && number !== 1) return;
      for (let x = phone ? 7 : layer.gap * 0.4; x < side + fade; x += layer.gap * (0.8 + Math.random() * 0.4)) {
        const strength = x < side ? 1 : 1 - (x - side) / fade;
        for (const place of [x, width - x]) {
          const digits = Array.from({ length: Math.ceil(height / layer.size) + 1 }, digit);
          const strip = document.createElement("canvas");
          strip.width = layer.size * 2 * dpr;
          strip.height = digits.length * layer.size * dpr;
          const pen = strip.getContext("2d");
          pen.scale(dpr, dpr);
          const column = {
            layer, stamps: stamps[number], x: place, digits, strip, pen,
            light: OPACITY * strength * between(layer.light), speed: between(layer.speed),
            offset: Math.random() * height, wave: Math.random() * 10,
          };
          digits.forEach((_, row) => drawDigit(column, row));
          columns.push(column);
        }
      }
    });
  }

  // Each column is painted once onto its own strip. Moving a strip is one quick step,
  // so only the digits that flip need drawing again.
  function drawDigit(column, row) {
    const { layer: { size }, pen, digits, light, wave } = column;
    pen.save();
    pen.beginPath();
    pen.rect(0, row * size, size * 2, size);
    pen.clip();
    pen.clearRect(0, row * size, size * 2, size);
    for (const near of [row - 1, row, row + 1]) { // the glow of the digits above and below reaches in here
      if (near < 0 || near >= digits.length) continue;
      pen.globalAlpha = light * (0.55 + 0.45 * Math.sin((near + wave) * 0.35));
      pen.drawImage(column.stamps[digits[near]], 0, (near - 0.5) * size, size * 2, size * 2);
    }
    pen.restore();
  }

  function draw(seconds) {
    ctx.clearRect(0, 0, width, height);
    for (const column of columns) {
      const { layer: { size }, digits, strip, x } = column;
      const tall = digits.length * size;
      if (seconds) {
        const flips = digits.length * CHANGE; // for example 2.4 means 2 digits, and sometimes a 3rd
        for (let n = Math.floor(flips + Math.random()); n > 0; n--) {
          const row = Math.floor(Math.random() * digits.length);
          digits[row] = 1 - digits[row];
          drawDigit(column, row);
        }
      }
      column.offset = (column.offset + column.speed * seconds) % tall;
      ctx.drawImage(strip, x - size, column.offset, size * 2, tall);
      ctx.drawImage(strip, x - size, column.offset - tall, size * 2, tall); // the part coming in from the top
    }
  }

  // A timer instead of running on every screen refresh, which can be 240 times a second
  function tick() {
    timer = setTimeout(() => requestAnimationFrame((now) => {
      draw(Math.min(0.1, (now - last) / 1000));
      last = now;
      if (!stopped) tick();
    }), FRAME);
  }

  function resized() {
    if (window.innerWidth === width && Math.abs(window.innerHeight - height) < 120) return; // phone address bar
    setUp();
    if (calm.matches) draw(0);
  }

  setUp();
  if (calm.matches) draw(0); // a still picture for people who turn animations off
  else tick();
  window.addEventListener("resize", resized);
  return () => {
    clearTimeout(timer);
    stopped = true;
    window.removeEventListener("resize", resized);
  };
}

const running = new WeakMap();

export default function ({ parentElement }) {
  const canvas = parentElement.querySelector("canvas");
  if (!running.has(canvas)) running.set(canvas, start(canvas));
  return () => {
    running.get(canvas)?.();
    running.delete(canvas);
  };
}
