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
  let columns = [], stamps = [], last = 0, frame = 0, width = 0, height = 0;

  function setUp() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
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
          columns.push({
            number, layer, x: place, strength,
            digits: Array.from({ length: Math.ceil(height / layer.size) + 2 }, digit),
            light: between(layer.light), speed: between(layer.speed), offset: Math.random() * layer.size,
            wave: Math.random() * 10,
          });
        }
      }
    });
  }

  function draw(seconds) {
    ctx.clearRect(0, 0, width, height);
    for (const column of columns) {
      const { layer, digits } = column;
      column.offset += column.speed * seconds;
      while (column.offset >= layer.size) { // moved down one whole digit: add a new one at the top
        column.offset -= layer.size;
        digits.pop();
        digits.unshift(digit());
        column.wave -= 1;
      }
      const room = layer.size * 2;
      for (let row = 0; row < digits.length; row++) {
        if (Math.random() < CHANGE) digits[row] = 1 - digits[row];
        const shine = 0.55 + 0.45 * Math.sin((row + column.wave) * 0.35);
        ctx.globalAlpha = OPACITY * column.light * column.strength * shine;
        ctx.drawImage(stamps[column.number][digits[row]], column.x - layer.size,
          (row - 1) * layer.size + column.offset - layer.size / 2, room, room);
      }
    }
  }

  function tick(now) {
    if (now - last >= FRAME) {
      draw(Math.min(0.1, (now - last) / 1000));
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function resized() {
    if (window.innerWidth === width && Math.abs(window.innerHeight - height) < 120) return; // phone address bar
    setUp();
    if (calm.matches) draw(0);
  }

  setUp();
  if (calm.matches) draw(0); // a still picture for people who turn animations off
  else frame = requestAnimationFrame(tick);
  window.addEventListener("resize", resized);
  return () => {
    cancelAnimationFrame(frame);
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
