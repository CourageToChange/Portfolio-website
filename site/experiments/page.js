import data from './data.js?v=20261230b';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, text) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  return el;
};
const model = Object.fromEntries(data.models.map((m) => [m.id, m]));
const ORDER = ['opus-5.6', 'qwen-4', 'muse-glimmer-1.5'];
const SHORT = { 'opus-5.6': 'Opus', 'qwen-4': 'Qwen', 'muse-glimmer-1.5': 'Muse' };
document.documentElement.classList.add('exp-js');

/* A row of buttons where one is pressed. */
function choice(root, onPick) {
  const buttons = $$('button', root);
  const set = (value) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.value === value)));
  buttons.forEach((b) => b.addEventListener('click', () => { set(b.value); onPick(b.value); }));
  return set;
}

/* ---------- pictures: round 1 or round 2 ---------- */
choice($('#pic-round'), (r) => {
  for (const card of $$('.horse')) {
    const img = $('img', card);
    img.src = `${card.dataset.id}-${r}.webp?v=20261230b`;
    img.alt = img.dataset[`alt${r}`];
    const link = $('a', card);
    link.href = `https://horses.noorfamily.uk/${card.dataset.id}/round-${r}.html`;
    link.textContent = `Play round ${r}`;
    link.setAttribute('aria-label', `Play ${model[card.dataset.id].name}, round ${r}`);
  }
});

/* ---------- what it took: four measures ---------- */
const MEASURES = {
  minutes: {
    show: (v) => `${v} min`,
    say: 'Muse needed more than an hour for round 2. Opus runs online on much bigger computers, so its time is not a fair race with the other two.',
  },
  tokens: {
    show: (v) => v.toLocaleString('en-GB'),
    say: 'A token is a piece of a word. This counts everything a model wrote, including its thinking. Opus wrote the most and still finished first.',
  },
  speed: {
    show: (v) => `${v} a second`,
    say: 'This is most of why Muse took so long. It wrote up to a third more than Qwen, but two to three times slower.',
  },
  kb: {
    show: (v) => `${v} KB`,
    say: 'A bigger file is not a better game. Every round 2 game grew, because I asked for a more realistic horse, a better field and sound.',
  },
};
const bars = $('#bars');
for (const id of ORDER) {
  const row = document.createElement('div');
  row.className = 'bars__row';
  row.dataset.id = id;
  const name = document.createElement('p');
  name.textContent = model[id].name;
  row.append(name);
  for (const r of [0, 1]) {
    const line = document.createElement('div');
    line.className = 'bars__line';
    line.innerHTML = `<span class="bars__round">Round ${r + 1}</span><span class="bars__track"><i class="bars__bar${r ? '' : ' bars__bar--first'}"></i><b></b></span>`;
    row.append(line);
  }
  bars.append(row);
}
function drawBars(key) {
  const m = MEASURES[key];
  const max = Math.max(...data.models.flatMap((x) => x.rounds.map((r) => r[key] ?? 0)));
  for (const row of $$('.bars__row')) {
    $$('.bars__line', row).forEach((line, r) => {
      const v = model[row.dataset.id].rounds[r][key];
      $('i', line).style.setProperty('--w', v == null ? 0 : v / max);
      $('b', line).textContent = v == null ? 'not measured' : m.show(v);
    });
  }
  $('#bars-say').textContent = m.say;
}
choice($('#measure'), drawBars);
drawBars('minutes');

/* ---------- the 256 experts ---------- */
const grid = $('#experts');
for (let i = 0; i < 256; i++) grid.append(document.createElement('i'));
const cells = [...grid.children];
function nextWord() {
  cells.forEach((c) => c.classList.remove('is-on'));
  const on = new Set();
  while (on.size < 8) on.add(Math.floor(Math.random() * 256));
  on.forEach((i) => cells[i].classList.add('is-on'));
}
nextWord();
$('#next-word').addEventListener('click', nextWord);

/* ---------- the same ride in every game ---------- */
const END = 24, TOP = 50, box = { w: 720, h: 300, l: 34, r: 10, t: 14, b: 26 };
const ride = $('#ride'), chart = $('#ride-chart');
let round = 2, now = 8, chosen = 8, playing = 0, listen = 'qwen-4';
const x = (s) => box.l + (s / END) * (box.w - box.l - box.r);
const y = (v) => box.h - box.b - (v / TOP) * (box.h - box.t - box.b);
const rideOf = (id) => model[id].rides[round - 1];
const speedAt = (id, s) => rideOf(id).speed[Math.min(240, Math.round(s * 10))];

const lines = {}, dots = {}, cursor = svg('line', { class: 'cursor' });
const keyRow = $('#ride-keys');
for (const id of ORDER) {
  lines[id] = svg('path', { class: 'line', 'data-id': id });
  dots[id] = svg('circle', { r: 5, class: 'dot', 'data-id': id });
}

/* Drawn at the width it is shown at, so the text stays readable on a phone. */
function drawFrame() {
  box.w = Math.max(260, ride.clientWidth);
  box.h = box.w < 500 ? 240 : 300;
  chart.setAttribute('viewBox', `0 0 ${box.w} ${box.h}`);
  keyRow.setAttribute('viewBox', `0 0 ${box.w} 48`);
  chart.replaceChildren();
  for (const v of [0, 10, 20, 30, 40, 50]) {
    chart.append(svg('line', { x1: box.l, x2: box.w - box.r, y1: y(v), y2: y(v), class: 'grid' }));
    chart.append(svg('text', { x: box.l - 8, y: y(v) + 4, 'text-anchor': 'end' }, v));
  }
  for (let s = 0; s <= END; s += 4) chart.append(svg('text', { x: x(s), y: box.h - 6, 'text-anchor': 'middle' }, `${s}s`));
  cursor.setAttribute('y1', box.t);
  cursor.setAttribute('y2', box.h - box.b);
  chart.append(...Object.values(lines), cursor, ...Object.values(dots));
  keyRow.replaceChildren();
  const names = box.w < 500 ? { W: 'W', Shift: 'Shift', S: 'S' } : { W: 'W, go forward', Shift: 'Shift, gallop', S: 'S, go back' };
  for (const [key, from, to] of data.keys) {
    const top = key === 'Shift' ? 25 : 1;
    keyRow.append(svg('rect', { x: x(from), y: top, width: x(to) - x(from), height: 20, rx: 5 }), svg('text', { x: x(from) + 9, y: top + 14 }, names[key]));
  }
  drawRide();
}

const NOTES = {
  1: [
    'Qwen ran into a fence at 6 seconds and stopped. This test never jumps.',
    'Opus stays at 0 when S is held at the end. It is facing downhill, and there it cannot walk backwards.',
    'Round 1 games had no hoof sounds, so this ride is silent.',
    'Muse and Opus wait for Shift before they gallop, which is what I asked for. Qwen was galloping at 29 km/h without it.',
  ],
  2: [
    'Play it and listen when Shift goes down. Muse and Opus get quicker. Qwen gets slower, while its horse goes faster.',
    'Opus still stays at 0 when S is held. The fault survived round 2.',
    'Qwen and Muse now walk backwards at a walking pace. In round 1 they were too quick.',
  ],
};

function drawRide() {
  for (const id of ORDER) {
    const v = rideOf(id).speed;
    lines[id].setAttribute('d', 'M' + v.map((n, i) => `${x(i / 10).toFixed(1)} ${y(n).toFixed(1)}`).join('L'));
  }
  $('#listen').hidden = round === 1;
  $('#ride-notes').replaceChildren(...NOTES[round].map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  moveTo(now);
}
function moveTo(s) {
  now = Math.max(0, Math.min(END, s));
  cursor.setAttribute('x1', x(now));
  cursor.setAttribute('x2', x(now));
  for (const id of ORDER) {
    const v = speedAt(id, now);
    dots[id].setAttribute('cx', x(now));
    dots[id].setAttribute('cy', y(v));
    $(`[data-speed="${id}"]`).textContent = v;
  }
  const held = data.keys.filter(([, a, b]) => now >= a && now < b).map(([k]) => k);
  $('#ride-time').textContent = `${now.toFixed(1)} seconds`;
  $('#ride-held').textContent = held.length ? `holding ${held.join(' and ')}` : 'no keys held';
  ride.setAttribute('aria-valuenow', now.toFixed(1));
  ride.setAttribute('aria-valuetext', `${now.toFixed(1)} seconds. ${ORDER.map((id) => `${SHORT[id]} ${speedAt(id, now)} kilometres an hour`).join(', ')}`);
}
const fromPointer = (e) => {
  const b = chart.getBoundingClientRect();
  moveTo((((e.clientX - b.left) / b.width) * box.w - box.l) / (box.w - box.l - box.r) * END);
};
ride.addEventListener('pointermove', (e) => { if (!playing) fromPointer(e); });
ride.addEventListener('pointerdown', (e) => { stop(); fromPointer(e); chosen = now; });
ride.addEventListener('pointerleave', () => { if (!playing) moveTo(chosen); });
ride.addEventListener('keydown', (e) => {
  const step = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, PageUp: 4, PageDown: -4 }[e.key];
  if (step) moveTo(now + step);
  else if (e.key === 'Home') moveTo(0);
  else if (e.key === 'End') moveTo(END);
  else return;
  stop();
  chosen = now;
  e.preventDefault();
});

/* One short knock for each hoof beat. */
let audio, noise;
function sound() {
  audio ??= new AudioContext();
  audio.resume();
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate * 0.07, audio.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audio.sampleRate * 0.012));
  }
  return audio;
}
function knock(when) {
  const src = audio.createBufferSource(), low = audio.createBiquadFilter(), gain = audio.createGain();
  src.buffer = noise;
  low.type = 'bandpass';
  low.frequency.value = 420;
  gain.gain.value = 1.6;
  src.connect(low).connect(gain).connect(audio.destination);
  src.start(when);
  return src;
}

const playButton = $('#ride-play');
function stop() {
  cancelAnimationFrame(playing);
  if (playing) chosen = now;
  playing = 0;
  playButton.textContent = 'Play the ride';
}
playButton.addEventListener('click', () => {
  if (playing) return stop();
  stopBeats();
  const from = now >= END - 0.1 ? 0 : now;
  const ctx = sound(), t0 = ctx.currentTime + 0.05;
  let last = from;
  playButton.textContent = 'Pause';
  const tick = () => {
    const s = from + Math.max(0, ctx.currentTime - t0);
    const h = rideOf(listen).hooves;
    if (h && s - last < 0.25) h.filter((t) => t > last && t <= s).forEach(() => knock(ctx.currentTime));
    last = s;
    moveTo(s);
    if (s >= END) return stop();
    playing = requestAnimationFrame(tick);
  };
  playing = requestAnimationFrame(tick);
});
choice($('#listen'), (id) => { listen = id; });
choice($('#ride-round'), (r) => { round = +r; stop(); drawRide(); });
new ResizeObserver(() => { if (ride.clientWidth !== box.w) drawFrame(); }).observe(ride);
drawFrame();

/* ---------- mistake 1: the hidden track ---------- */
const wipe = $('#wipe');
wipe.addEventListener('input', () => $('.wipe').style.setProperty('--at', `${wipe.value}%`));

/* ---------- mistake 2: backwards on a hill ---------- */
const MOVED = [2.3, 0, 0, 0, 0, 2.7, 2.9, 2.8];
const compass = $('#compass');
MOVED.forEach((m, i) => {
  const a = (i * Math.PI) / 4, dx = Math.sin(a), dy = -Math.cos(a), len = 26 + m * 24;
  const up = m > 0;
  const g = svg('g', { class: up ? 'spoke' : 'spoke spoke--stuck' });
  if (up) g.append(svg('line', { x1: dx * 20, y1: dy * 20, x2: dx * len, y2: dy * len }));
  g.append(svg('circle', { cx: dx * len, cy: dy * len, r: up ? 6 : 5 }));
  g.append(svg('text', { x: dx * (len + 32), y: dy * (len + 20) + 5, 'text-anchor': 'middle' }, up ? `${m} m` : '0 m'));
  compass.append(g);
});
compass.append(svg('text', { x: -128, y: -108, 'text-anchor': 'middle', class: 'slope' }, 'uphill'), svg('text', { x: 108, y: 100, 'text-anchor': 'middle', class: 'slope' }, 'downhill'));

/* ---------- mistake 3: hoof beats ---------- */
let queued = [], beatTimer = 0;
function stopBeats() {
  queued.forEach((s) => s.stop());
  queued = [];
  clearTimeout(beatTimer);
  $$('#beats button').forEach((b) => b.classList.remove('is-playing'));
}
for (const b of $$('#beats button')) {
  const h = model[b.dataset.id].rides[1].hooves, from = b.dataset.gait === 'trot' ? 3 : 8;
  const beats = h.filter((t) => t >= from && t < from + 3).map((t) => t - from);
  const pic = svg('svg', { viewBox: '0 0 300 22', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  pic.append(svg('path', { d: beats.map((t) => `M${(t * 100).toFixed(1)} 2v18`).join(''), 'data-id': b.dataset.id, class: 'hoof' }));
  b.append(pic);
  b.addEventListener('click', () => {
    const again = b.classList.contains('is-playing');
    stop();
    stopBeats();
    if (again) return;
    const ctx = sound(), t0 = ctx.currentTime + 0.06;
    queued = beats.map((t) => knock(t0 + t));
    b.classList.add('is-playing');
    beatTimer = setTimeout(stopBeats, 3100);
  });
}
