const still = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (selector) => document.querySelector(selector);
const clamp = (v) => Math.min(1, Math.max(0, v));

const hero = $('.hero');
const wordmark = $('.wordmark');
const aperture = $('.aperture');
const route = $('.route');
const ahead = $('.path .ahead');
const flown = $('.path .flown');
const quad = $('.quad');

let length = 0;
let samples = [];

// How far a tall section has been scrolled through its pinned stretch, 0 to 1.
function progress(section) {
  const box = section.getBoundingClientRect();
  return clamp(-box.top / (box.height - innerHeight));
}

function fitWordmark(stretch) {
  wordmark.style.fontStretch = stretch + '%';
  wordmark.style.fontSize = '100px';
  const width = wordmark.getBoundingClientRect().width;
  const room = document.documentElement.clientWidth * 0.9;
  wordmark.style.fontSize = Math.min((100 * room) / width, innerHeight * 0.52) + 'px';
}

// Draw a path that weaves between the log entries, then sample it by height.
function buildRoute() {
  const width = route.clientWidth;
  const narrow = matchMedia('(max-width: 760px)').matches;
  const points = [[narrow ? 22 : width / 2, 0]];
  route.querySelectorAll('li').forEach((li, i) => {
    const side = i % 2 ? -1 : 1;
    const x = narrow ? 22 + side * 10 : width / 2 + side * width * 0.045;
    points.push([x, li.offsetTop + li.offsetHeight / 2]);
  });
  points.push([narrow ? 22 : width / 2, route.clientHeight]);

  let d = `M${points[0]}`;
  for (let i = 1; i < points.length; i++) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    const mid = (py + y) / 2;
    d += `C${px},${mid} ${x},${mid} ${x},${y}`;
  }
  ahead.setAttribute('d', d);
  flown.setAttribute('d', d);
  length = flown.getTotalLength();
  flown.style.strokeDasharray = length;
  samples = Array.from({ length: 401 }, (_, i) => {
    const at = (length * i) / 400;
    const p = flown.getPointAtLength(at);
    return { at, x: p.x, y: p.y };
  });
}

function draw() {
  if (still.matches) return;

  fitWordmark(125 - 63 * progress(hero));
  aperture.style.setProperty('--open', 0.12 + 0.88 * clamp(progress(aperture) / 0.7));

  const target = innerHeight * 0.55 - route.getBoundingClientRect().top;
  const next = samples.findIndex((s) => s.y >= target);
  const i = next === -1 ? samples.length - 1 : next;
  const here = samples[i];
  const before = samples[Math.max(0, i - 4)];
  const after = samples[Math.min(samples.length - 1, i + 4)];
  const bank = Math.max(-25, Math.min(25, (before.x - after.x) * 0.9));
  flown.style.strokeDashoffset = length - here.at;
  quad.style.transform = `translate(${here.x}px, ${here.y}px) rotate(${bank}deg)`;
}

let queued = false;
function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; draw(); });
}

function rebuild() {
  if (still.matches) fitWordmark(125);
  buildRoute();
  schedule();
}

addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', rebuild);
addEventListener('load', rebuild);
new ResizeObserver(rebuild).observe(route);
document.fonts.ready.then(rebuild);
