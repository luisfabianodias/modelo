/* Stone House — filme controlado pela rolagem (JavaScript puro) */
(() => {
"use strict";

const POSTER = "src/imagens/stone-house-poster.webp";
const ANCHOR_DETAILS = "stone-house-details";
const ANCHOR_HOUSE = "stone-house-residence";
/** Seconds into the take where the camera is held. */
const HALT = 19.85;
/* Scroll progress against film seconds. The flat stretches are the slow
   zones where type is read: the picture still moves there, only very little,
   so the reader looks at the film, then reads, then moves on, and the film
   does not pull away underneath a sentence. The steep ones are where the
   camera travels and nothing is written. */
const TRAVEL = [
  [0, 0],
  [0.04, 0.35],
  [0.16, 2.5], // above the ridge, under the opening line
  [0.25, 5.7], // through the palms, film only
  [0.3, 6.25], // up the steps, under the material
  [0.35, 6.9],
  [0.48, 10.9], // under the roof: architecture and one small label
  [0.555, 11.2],
  [0.625, 11.45], // at the glass wall, all but still, while the three words gather
  [0.66, 11.85],
  [0.71, 14.2], // the doors open and the camera goes through them
  [0.77, 16.1],
  [0.82, 16.9], // along the water, under the light
  [0.86, 17.6],
  [0.93, 18.75], // slowly over the edge, while the last line rises behind it
  [0.96, HALT],
  [1, HALT],
];
/* Where the far edge of the pool is in the picture, as a share of the
   film's height, second by second, measured off the film. As the camera
   glides over it the edge sinks and leaves the frame just before 18.9 s.
   The last line stands behind it and is cut off exactly there, so it rises
   out from behind the water as the camera comes over. */
const EDGE = [
  [16.4, 0.611],
  [16.8, 0.625],
  [17.2, 0.645],
  [17.6, 0.672],
  [17.9, 0.705],
  [18.1, 0.735],
  [18.3, 0.776],
  [18.45, 0.815],
  [18.6, 0.862],
  [18.7, 0.912],
  [18.8, 0.978],
  [18.9, 1.08],
];
/** The pool's edge at a film second, straight between the measurements. */
const edgeAt = (time) => {
  if (time <= EDGE[0][0])
    return EDGE[0][1];
  for (let i = 0; i < EDGE.length - 1; i += 1) {
    const [t0, y0] = EDGE[i];
    const [t1, y1] = EDGE[i + 1];
    if (time <= t1)
      return y0 + ((y1 - y0) * (time - t0)) / (t1 - t0);
  }
  return 2;
};
/* The glass wall has three mullions, and each word at the wall hangs just
   right of one of them, one word to a pane, so the architecture sets the
   rhythm of the row. Measured off the film, as a share of its width, while
   the camera draws up to the glass: the right-hand edge of each mullion. The
   camera comes to rest at 11.45 s; before that the mullions still spread a
   little, and the words move with them as if they were on the glass. */
const POST = [
  [10.9, 0.2, 0.491, 0.745],
  [11.0, 0.211, 0.497, 0.756],
  [11.1, 0.224, 0.504, 0.768],
  [11.2, 0.229, 0.507, 0.774],
  [11.3, 0.234, 0.51, 0.779],
  [11.45, 0.236, 0.511, 0.78],
];
/** How far mullion `i` still is from where it comes to rest, in film widths. */
const postOffset = (time, i) => {
  const rest = POST[POST.length - 1][i];
  if (time <= POST[0][0])
    return POST[0][i] - rest;
  for (let j = 0; j < POST.length - 1; j += 1) {
    const a = POST[j];
    const b = POST[j + 1];
    if (time <= b[0])
      return a[i] + ((b[i] - a[i]) * (time - a[0])) / (b[0] - a[0]) - rest;
  }
  return 0;
};
/* Where the row of words cannot stand in the sky: a phone, and any window so
   much taller than the film that the outer panes are cropped away. There the
   words stack at the foot instead, in the order they arrived. */
const COLUMN = "(max-width: 767px), (max-aspect-ratio: 4/3)";
/** Frames a second in the file; seeks are asked for in whole frames. */
const FRAME_RATE = 24;
/* The two dense stretches, in frames of the take: from, to, and how many
   frames of the file each frame of the take became there. */
const DENSITY = [
  [138, 162, 3], // up the steps
  [256, 275, 4], // in towards the glass wall, until the camera has settled
];
/** Where a second of the take lies in the file, in frames of the file. */
const fileImage = (time) => {
  const image = time * FRAME_RATE;
  let n = image;
  for (const [from, to, factor] of DENSITY) {
    n += Math.min(Math.max(image - from, 0), to - from) * (factor - 1);
  }
  return n;
};
/** The held frame, in the file's seconds. */
const HALT_FILE = fileImage(HALT) / FRAME_RATE;
/* Tangents for a monotone cubic through TRAVEL, worked out once. A straight
   line between the points would change speed with a jolt at every point;
   this keeps the speed continuous and never runs backwards. */
const TANGENTS = (() => {
  const n = TRAVEL.length;
  const d = [];
  for (let i = 0; i < n - 1; i += 1) {
    d.push((TRAVEL[i + 1][1] - TRAVEL[i][1]) / (TRAVEL[i + 1][0] - TRAVEL[i][0]));
  }
  const m = new Array(n);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i += 1)
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i += 1) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return m;
})();
const filmTime = (p) => {
  let i = 0;
  while (i < TRAVEL.length - 2 && p > TRAVEL[i + 1][0])
    i += 1;
  const [x0, y0] = TRAVEL[i];
  const [x1, y1] = TRAVEL[i + 1];
  const h = x1 - x0;
  const t = Math.min(1, Math.max(0, (p - x0) / h));
  const t2 = t * t;
  const t3 = t2 * t;
  return ((2 * t3 - 3 * t2 + 1) * y0 +
    (t3 - 2 * t2 + t) * h * TANGENTS[i] +
    (-2 * t3 + 3 * t2) * y1 +
    (t3 - t2) * h * TANGENTS[i + 1]);
};
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const gentle = (t) => t * t * (3 - 2 * t);
/* The last line rises from behind the pool's edge over this stretch of
   scroll. It starts just below where the edge is at the beginning of it, so
   none of it shows until it comes up, and it is at rest by the time the edge
   has left the frame. */
const STAIRS = [0.862, 0.935];
const EDGE_AT_START = edgeAt(filmTime(STAIRS[0]));
/** A piecewise line through [progress, value] pairs, eased per piece. */
const curve = (points, p) => {
  if (p <= points[0][0])
    return points[0][1];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (p <= x1)
      return y0 + (y1 - y0) * gentle((p - x0) / (x1 - x0));
  }
  return points[points.length - 1][1];
};
/* How much darker the whole picture is, never a region of it. Only where a
   line has to hold on the picture, and always over long ramps: a change of
   light over a percent or two of scroll, together with a line arriving and a
   seek landing, reads as a small jolt even when nothing is late. Where no
   line is set (the palms, the door) the film is shown as it is. Under the
   roof and at the glass wall a tenth, so the ceiling holds its label and the
   windows stop glaring, while the sky stays light enough for the row of
   words set on it in ink; more on the water; at the end a tenth, so the type
   over the forest settles. */
const EXPOSURE = [
  [0.34, 0],
  [0.4, 0.1],
  [0.64, 0.1],
  [0.69, 0],
  [0.74, 0],
  [0.795, 0.22],
  [0.855, 0.22],
  [0.93, 0.1],
  [1, 0.12],
];
/* On a phone the picture is cropped to its middle, where most of the empty
   parts are gone, so every line is set light over a darker picture instead,
   over the same long ramps. */
const EXPOSURE_NARROW = [
  [0, 0],
  [0.035, 0.22],
  [0.14, 0.22],
  [0.19, 0],
  [0.22, 0],
  [0.26, 0.3],
  [0.335, 0.3],
  [0.37, 0.14],
  [0.47, 0.14],
  [0.51, 0.34],
  [0.655, 0.34],
  [0.7, 0],
  [0.74, 0],
  [0.79, 0.34],
  [0.86, 0.34],
  [0.93, 0.22],
  [1, 0.24],
];
/* A window that is not a phone but too tall for the row of words gets them
   as a column at the foot, light over the terrace and the floor, which need
   the same shade there that a phone gives them. */
const EXPOSURE_COLUMN = [
  [0.47, 0],
  [0.505, 0.3],
  [0.64, 0.3],
  [0.69, 0],
];
/* When each piece of type is on screen, in scroll progress. Every exit
   takes half as long again as the entrance. Two stretches have no type at
   all: the palms, and the doors, where the film and the sound carry it. The
   last state has no exit and stays until the frame itself leaves. */
const BEATS = {
  // The invitation to switch the sound on is there from the first frame and
  // goes with the opening line.
  invitation: [{ enter: [-1, -0.5], exit: [0.13, 0.175] }],
  brand: [{ enter: [0.004, 0.03], exit: [0.155, 0.2] }, { enter: [0.935, 0.955] }],
  privateNote: [{ enter: [0.028, 0.052], exit: [0.155, 0.2] }, { enter: [0.94, 0.96] }],
  place: [{ enter: [0.012, 0.04], exit: [0.155, 0.2] }],
  one: [{ enter: [0.03, 0.06], exit: [0.125, 0.17] }],
  stoneNumber: [{ enter: [0.255, 0.275], exit: [0.32, 0.35] }],
  stoneSentence: [{ enter: [0.26, 0.28], exit: [0.32, 0.35] }],
  stoneNote: [{ enter: [0.272, 0.292], exit: [0.318, 0.348] }],
  shadow: [{ enter: [0.385, 0.405], exit: [0.445, 0.475] }],
  wordHead: [{ enter: [0.49, 0.51], exit: [0.628, 0.66] }],
  wordStone: [{ enter: [0.49, 0.51], exit: [0.628, 0.66] }],
  wordShadow: [{ enter: [0.525, 0.545], exit: [0.628, 0.66] }],
  wordAir: [{ enter: [0.56, 0.58], exit: [0.628, 0.66] }],
  light: [{ enter: [0.785, 0.805], exit: [0.835, 0.865] }],
  // "Made for the heat." is not in here: the pool's edge lets it in.
  endPlace: [{ enter: [0.93, 0.95] }],
  endText: [{ enter: [0.94, 0.96] }],
  cta: [{ enter: [0.945, 0.965] }],
};
/* The three words at the glass wall are one composition, not three slides.
   Each stays when the next arrives and only steps back to a third, then
   all three come up together for a moment and leave as one. */
const DAMPING = {
  wordStone: [
    [0.525, 1],
    [0.545, 0.3],
    [0.592, 0.3],
    [0.607, 1],
  ],
  wordShadow: [
    [0.56, 1],
    [0.58, 0.3],
    [0.592, 0.3],
    [0.607, 1],
  ],
};
/** Whether an element takes part in focus; everything else is only read. */
const INTERACTIVE = new Set(["cta", "invitation"]);
/** How far behind the line above it each line of a block moves, in scroll
  progress: about three percent of a screen. */
const STAGGER = 0.006;
const risen = (s, i) => (i <= 0 ? 1 : gentle(clamp((s - (i - 1) - 0.22) / 0.6)));
/* The sound of the place, off until somebody asks for it. Five loops and a
   handful of single calls, mixed by the same number that drives the film,
   so the birds and the forest thin out where the camera goes indoors, the
   surf comes back where the sea does and the water comes up where it
   reaches the pool. The loops are plain buffers, not <audio>
   elements: a buffer loops to the sample, an element leaves a gap at every
   turn. Nothing is fetched before the first click. */
const SOUND = {
  birds: "src/audio/birds-far.mp3",
  wald: "src/audio/forest-dusk.mp3",
  surf: "src/audio/surf-far.mp3",
  water: "src/audio/pool-water.mp3",
  room: "src/audio/room-air.mp3",
};
const CALLS = ["src/audio/bird-call-1.mp3", "src/audio/bird-call-2.mp3"];
/** The glass doors sliding apart, played once as they start to move. */
const DOOR = "src/audio/door-slide.mp3";
/** Seconds into the take where the two middle doors begin to part. */
const DOOR_TIME = 11.92;
/** How loud each loop may get at most. The water and the surf are the
  densest and the easiest to hear as noise, so they get the least. */
const TIP = { birds: 0.9, wald: 0.7, surf: 0.45, water: 0.5, room: 0.75 };
/** Where a decoded loop really starts and ends. An mp3 decoder may leave a
  few milliseconds of silence at either end, and a loop that plays them
  stutters once per turn. */
const bounds = (b) => {
  const d = b.getChannelData(0);
  let a = 0;
  while (a < Math.min(d.length, 6000) && Math.abs(d[a]) < 1e-4)
    a += 1;
  let e = d.length - 1;
  while (e > d.length - 6000 && e > a && Math.abs(d[e]) < 1e-4)
    e -= 1;
  return [a / b.sampleRate, (e + 1) / b.sampleRate];
};
const buildSound = () => {
  const Ctx = window.AudioContext ??
    window.webkitAudioContext;
  if (!Ctx)
    return null;
  const ctx = new Ctx();
  const sum = ctx.createGain();
  sum.gain.value = 0;
  sum.connect(ctx.destination);
  // Everything outside goes through one filter, so glass and walls take the
  // top off the birds and the water together.
  const muffled = ctx.createBiquadFilter();
  muffled.type = "lowpass";
  muffled.frequency.value = 16000;
  muffled.Q.value = 0.4;
  muffled.connect(sum);
  const tracks = {
    birds: ctx.createGain(),
    wald: ctx.createGain(),
    surf: ctx.createGain(),
    water: ctx.createGain(),
    room: ctx.createGain(),
  };
  tracks.birds.connect(muffled);
  tracks.wald.connect(muffled);
  tracks.surf.connect(muffled);
  tracks.water.connect(muffled);
  tracks.room.connect(sum);
  for (const g of Object.values(tracks))
    g.gain.value = 0;
  let calls = [];
  let door = null;
  let shown = false;
  let onScreen = true;
  let nextCall = 0;
  let sleep = 0;
  const alt = { birds: -1, wald: -1, surf: -1, water: -1, room: -1, muffled: -1 };
  const loadBuffer = async (url) => {
    const reply = await fetch(url);
    return ctx.decodeAudioData(await reply.arrayBuffer());
  };
  void Promise.all([...Object.values(SOUND), ...CALLS, DOOR].map(loadBuffer))
    .then((puffer) => {
    Object.keys(SOUND).forEach((track, i) => {
      const b = puffer[i];
      const [a, e] = bounds(b);
      const q = ctx.createBufferSource();
      q.buffer = b;
      q.loop = true;
      q.loopStart = a;
      q.loopEnd = e;
      q.connect(tracks[track]);
      // Each loop starts somewhere else, so their turns never line up.
      q.start(0, a + Math.random() * (e - a));
    });
    calls = puffer.slice(Object.keys(SOUND).length, -1);
    door = puffer[puffer.length - 1];
  })
    .catch(() => { });
  const updateLevel = () => {
    const loud = shown && onScreen;
    window.clearTimeout(sleep);
    if (loud && ctx.state !== "running")
      void ctx.resume();
    sum.gain.setTargetAtTime(loud ? 1 : 0, ctx.currentTime, loud ? 0.6 : 0.2);
    // Once it is quiet the context is put to sleep, so a page left open
    // with the sound switched on costs nothing while it is scrolled away.
    if (!loud)
      sleep = window.setTimeout(() => void ctx.suspend(), 1200);
  };
  const call = (strength) => {
    const b = calls[Math.floor(Math.random() * calls.length)];
    if (!b)
      return;
    const q = ctx.createBufferSource();
    q.buffer = b;
    q.playbackRate.value = 0.93 + Math.random() * 0.14;
    const g = ctx.createGain();
    g.gain.value = (0.3 + Math.random() * 0.35) * strength;
    q.connect(g);
    if (typeof ctx.createStereoPanner === "function") {
      const side = ctx.createStereoPanner();
      side.pan.value = (Math.random() * 2 - 1) * 0.75;
      g.connect(side);
      side.connect(muffled);
    }
    else {
      g.connect(muffled);
    }
    q.start();
  };
  return {
    set(m) {
      if (!shown || ctx.state !== "running")
        return;
      const current = ctx.currentTime;
      for (const track of Object.keys(SOUND)) {
        if (Math.abs(m[track] - alt[track]) < 0.01)
          continue;
        alt[track] = m[track];
        tracks[track].gain.setTargetAtTime(m[track] * TIP[track], current, 0.35);
      }
      if (Math.abs(m.muffled - alt.muffled) >= 0.01) {
        alt.muffled = m.muffled;
        // From open air to behind glass on a log scale, the way it is heard.
        muffled.frequency.setTargetAtTime(16000 * Math.pow(900 / 16000, m.muffled), current, 0.35);
      }
      const clock = performance.now();
      if (calls.length && m.birds > 0.35 && clock > nextCall) {
        if (nextCall)
          call(m.birds);
        nextCall = clock + 3500 + Math.random() * 6500;
      }
    },
    // Inside the room, so it bypasses the filter that dulls the outside.
    door() {
      if (!shown || !onScreen || !door || ctx.state !== "running")
        return;
      const q = ctx.createBufferSource();
      q.buffer = door;
      const g = ctx.createGain();
      g.gain.value = 0.85;
      q.connect(g);
      g.connect(sum);
      q.start();
    },
    toggle(yes) {
      shown = yes;
      updateLevel();
    },
    setVisible(yes) {
      onScreen = yes;
      updateLevel();
    },
    close() {
      window.clearTimeout(sleep);
      void ctx.close();
    },
  };
};
/* The mix along the drive, in film seconds rather than scroll, so it stays
   with the camera however the drive is paced: birds and the insects of the
   forest at dusk in the open, the surf far below the cliff wherever the sea
   is in the picture, the room under the roof, the pool once the doors are
   open, and everything outside dulled while there is glass between the
   camera and it. */
const KLANG = {
  wald: [
    [0, 0.55],
    [5.3, 0.6],
    [6.15, 0.45],
    [7.52, 0.25],
    [12.95, 0.25],
    [15.9, 0.45],
    [HALT, 0.4],
  ],
  surf: [
    [0, 0.35],
    [2.7, 0.2],
    [7.52, 0.08],
    [12.3, 0.08],
    [15.3, 0.4],
    [18.07, 0.8],
    [HALT, 0.85],
  ],
  birds: [
    [0, 1],
    [5.3, 1],
    [6.15, 0.75],
    [7.52, 0.3],
    [12.95, 0.3],
    [15.9, 0.7],
    [HALT, 0.6],
  ],
  water: [
    [12.3, 0],
    [14.66, 0.5],
    [16.86, 1],
    [HALT, 0.9],
  ],
  room: [
    [0, 0.1],
    [6.15, 0.15],
    [7.76, 0.9],
    [12.95, 0.9],
    [15.9, 0.2],
    [HALT, 0.15],
  ],
  muffled: [
    [6.45, 0],
    [7.76, 1],
    [12.95, 1],
    [15.3, 0],
  ],
};
/* The colour of the sound switch, from what the film shows in its corner at
   each second, measured once off the film itself. On a wide window the
   corner is forest and roof until the camera is out on the terrace; on a
   tall one it starts in the sky, is under the palms and the roof from about
   the sixth second, and is sky again on the terrace. A switch reading the
   picture live copied a frame back from the graphics card four times a
   second for the same answer. */
const TONE_COLOR = { wide: [14.65], high: [6.0, 14.5] };
/** Whether the switch is light at this film second: light over the dark. */
const toneLight = (time, portrait) => portrait ? time >= TONE_COLOR.high[0] && time < TONE_COLOR.high[1] : time < TONE_COLOR.wide[0];
/** Plain noise, one grain per device pixel, as a data URL for a tile. */
const grainTile = () => {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const side = Math.round(96 * dpr);
  const c = document.createElement("canvas");
  c.width = side;
  c.height = side;
  const g = c.getContext("2d");
  if (!g)
    return null;
  const image = g.createImageData(side, side);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const bright = Math.random() < 0.5;
    const v = bright ? 255 : 0;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = Math.round(Math.random() * (bright ? 16 : 22));
  }
  g.putImageData(image, 0, 0);
  return { url: c.toDataURL("image/png"), size: side / dpr };
};

/* ================================================================
   MONTAGEM DA PÁGINA
   ================================================================ */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const root = $(".stone-house");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const parts = {};
for (const el of $$("[data-part]")) parts[el.dataset.part] = el;

/* ---------- Granulado ---------- */
const tile = grainTile();
if (tile) {
  for (const k of $$(".sh-grain")) {
    k.style.backgroundImage = `url(${tile.url})`;
    k.style.backgroundSize = `${tile.size}px ${tile.size}px`;
  }
}

/* ---------- Som ---------- */
let anlage = null;
let sound = false;
let heard = false;
const soundButton = $(".sh-sound");
const invite = $(".sh-invite");

const toggleSound = () => {
  if (!anlage) anlage = buildSound();
  sound = !sound;
  if (sound) heard = true;
  anlage?.toggle(sound);
  soundButton.setAttribute("aria-pressed", sound);
  invite.setAttribute("aria-pressed", sound);
  $(".sh-icon-on", soundButton).toggleAttribute("hidden", !sound);
  $(".sh-icon-off", soundButton).toggleAttribute("hidden", sound);
  $(".sh-sound-label", soundButton).textContent = sound ? "Sound on" : "Sound off";
  $(".sh-waves", invite).dataset.on = sound;
  $("small", invite).textContent = sound ? "Sound on" : "Best with sound";
  $(".sh-invite-word", invite).textContent = sound ? "Now scroll slowly" : "Turn the sound on";
};
soundButton.addEventListener("click", toggleSound);
invite.addEventListener("click", toggleSound);

/* ---------- Botão circular: rola suavemente até os detalhes ---------- */
$(".sh-cta a").addEventListener("click", (e) => {
  const target = document.getElementById(ANCHOR_DETAILS);
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  target.focus({ preventScroll: true });
});

/* ================================================================
   MOVIMENTO REDUZIDO: imagem parada no lugar do filme
   ================================================================ */
function startCalm() {
  root.classList.add("sh-calm");
  const still = document.createElement("img");
  still.className = "sh-film";
  still.src = POSTER;
  still.alt = "Two steep green peaks rising from the sea at dusk, seen from a forested ridge";
  $(".sh-film").replaceWith(still);

  const keep = ["brand", "privateNote", "place", "cta"];
  for (const name of keep) parts[name].removeAttribute("style");
  const end = $(".sh-end");
  end.innerHTML = '<div><p class="sh-serif sh-end-sentence">Built from<br>the ground itself.</p></div>';
  end.append(parts.cta);
  for (const el of $$(".sh-frame > .sh-part:not(.sh-final)")) {
    if (!keep.includes(el.dataset.part)) el.remove();
  }
  soundButton.remove();

  const house = $(".sh-house");
  const stills = document.createElement("div");
  stills.className = "sh-stills";
  stills.id = ANCHOR_HOUSE;
  stills.tabIndex = -1;
  for (const sheet of $$(".sh-sheet", house)) {
    const i = stills.children.length;
    const figure = document.createElement("figure");
    const img = $("img", sheet);
    img.loading = "lazy";
    const caption = document.createElement("figcaption");
    const b = document.createElement("b");
    b.textContent = $$(".sh-name", house)[i].lastChild.textContent;
    caption.append(b, $$(".sh-description p", house)[i].cloneNode(true));
    $("p", caption).removeAttribute("aria-hidden");
    figure.append(img, caption);
    stills.append(figure);
  }
  house.replaceWith(stills);
}

/* ================================================================
   ENTRADA EM SEQUÊNCIA (depois do filme)
   ================================================================ */
function startSequences() {
  const show = (selector, rootMargin) => {
    const el = $(selector);
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      el.classList.add("sh-shown");
      seen.disconnect();
    }, { rootMargin });
    seen.observe(el);
  };
  show(".sh-next", "0px 0px -12% 0px");
  show(".sh-index", "0px 0px -20% 0px");
}

/* ================================================================
   RESIDÊNCIA: os quatro ambientes sobem um sobre o outro
   ================================================================ */
function startResidence() {
  const segment = $(".sh-house");
  const pane = $(".sh-window-pane", segment);
  const sheets = $$(".sh-sheet", segment);
  const names = $$(".sh-name", segment);
  const texts = $$(".sh-description p", segment);
  let active = 0;
  let position = null;
  let velocity = 0;
  let last = 0;

  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = last ? Math.min(64, now - last) / 1000 : 1 / 60;
    last = now;
    const r = segment.getBoundingClientRect();
    const vh = window.innerHeight;
    const run = clamp(-r.top / Math.max(1, r.height - vh));
    const arrival = clamp((vh - r.top) / vh);

    // Mola curta (stiffness 170, damping 32, mass 0.4), em passos pequenos
    if (position === null) position = run;
    const steps = Math.ceil(dt / 0.004);
    for (let i = 0; i < steps; i += 1) {
      const force = -170 * (position - run) - 32 * velocity;
      velocity += (force / 0.4) * (dt / steps);
      position += velocity * (dt / steps);
    }
    if (Math.abs(position - run) < 0.0004 && Math.abs(velocity) < 0.01) {
      position = run;
      velocity = 0;
    }

    pane.style.transform = `scale(${(0.9 + 0.1 * arrival).toFixed(4)})`;
    const s = position * (sheets.length - 1);
    sheets.forEach((sheet, i) => {
      const lastOne = i === sheets.length - 1;
      const up = (1 - risen(s, i)) * 100;
      const next = lastOne ? 0 : risen(s, i + 1) * 14;
      sheet.style.transform = `translateY(${(up - next).toFixed(3)}%)`;
      $("img", sheet).style.transform =
        `translateY(${(-(1 - risen(s, i)) * 68).toFixed(3)}%) scale(${(1.1 - 0.1 * risen(s, i)).toFixed(4)})`;
      $(".sh-shadow", sheet).style.opacity = lastOne ? 0 : risen(s, i + 1) * 0.55;
    });

    const n = Math.min(sheets.length - 1, Math.max(0, Math.floor(s + 0.48)));
    if (n === active) return;
    active = n;
    names.forEach((el, i) => {
      el.dataset.on = i === n;
      if (i === n) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    texts.forEach((el, i) => {
      el.dataset.on = i === n;
      el.setAttribute("aria-hidden", i !== n);
    });
  };
  requestAnimationFrame(tick);
}

/* ================================================================
   FILME: a rolagem é o "play"
   ================================================================ */
function startFilm() {
  const el = $(".sh-segment");
  const image = $(".sh-frame");
  const v = $(".sh-film");
  const dark = $(".sh-exposure");
  const fuss = $(".sh-handover");
  const open = $(".sh-stairs");
  const tit = $(".sh-end-sentence", open);
  const words = [parts.wordStone, parts.wordShadow, parts.wordAir];
  const narrow = window.matchMedia("(max-width: 767px)");
  const column = window.matchMedia(COLUMN);
  /* The decoder is woken at once, not when the first frame has arrived: a
     phone does not fetch a video nobody has asked to play (iOS ignores
     preload), so waiting for that frame waits for ever and the film stays
     black or frozen. A muted, inline video may be started without a touch,
     so it is started and stopped straight away, which is enough for the
     browser to load it and to show the frame a seek asks for. The muted
     flag is set on the element as well as the attribute, because React
     only sets the property and some browsers check the attribute. Where a
     phone refuses even that (in power saving), the first touch on the page
     does it; a touch that ends a scroll counts. */
  let kicked = false;
  const wake = () => {
    if (kicked)
      return;
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute("muted", "");
    const run = v.play();
    if (!run)
      return;
    run
      .then(() => {
      kicked = true;
      v.pause();
    })
      .catch(() => { });
  };
  wake();
  window.addEventListener("touchend", wake, { passive: true });
  window.addEventListener("pointerup", wake, { passive: true });
  /* Styles are written only when they change. Most frames nothing has
     moved, and a style written is a style the browser has to look at. */
  const last = new Map();
  const write = (target, property, value) => {
    let alt = last.get(target);
    if (!alt)
      last.set(target, (alt = {}));
    if (alt[property] === value)
      return;
    alt[property] = value;
    target.style.setProperty(property, value);
  };
  // The lines of each block, found once. They rise out of their masks one
  // after the other; the block around them only fades.
  const rows = new Map();
  for (const name of Object.keys(BEATS)) {
    const block = parts[name];
    if (block)
      rows.set(name, [...block.querySelectorAll(".sh-zi")]);
  }
  const set = (name, p) => {
    const target = parts[name];
    if (!target)
      return;
    let visibility = 0;
    let enter = 0;
    let exit = 0;
    let windowPane = null;
    for (const f of BEATS[name]) {
      const e = gentle(clamp((p - f.enter[0]) / (f.enter[1] - f.enter[0])));
      const a = f.exit ? gentle(clamp((p - f.exit[0]) / (f.exit[1] - f.exit[0]))) : 0;
      const s = e * (1 - a);
      if (s >= visibility || !windowPane) {
        visibility = s;
        enter = e;
        exit = a;
        windowPane = f;
      }
    }
    const damping = DAMPING[name];
    const opaque = visibility * (damping ? curve(damping, p) : 1);
    const lines = rows.get(name);
    if (lines?.length && windowPane) {
      const f = windowPane;
      /* In: each line rises out of its mask, one after the other. Out:
         the lines stay where they are and the block only fades, lifting
         eight pixels and softening by a pixel and a half. Pushed back
         through their masks they looked pulled away. */
      lines.forEach((z, j) => {
        const e = gentle(clamp((p - f.enter[0] - j * STAGGER) / (f.enter[1] - f.enter[0])));
        write(z, "transform", `translate3d(0, ${((1 - e) * 108).toFixed(2)}%, 0)`);
      });
      write(target, "opacity", opaque.toFixed(3));
      write(target, "transform", `translate3d(0, ${(-exit * 8).toFixed(2)}px, 0)`);
      write(target, "filter", exit < 0.02 || opaque < 0.002 ? "none" : `blur(${(exit * 1.5).toFixed(2)}px)`);
      return;
    }
    // In from 14 px below, out 8 px upwards; never further than that.
    const y = (1 - enter) * 14 - exit * 8;
    const blur = (1 - enter) * 3.5 + exit * 1.5;
    write(target, "opacity", opaque.toFixed(3));
    write(target, "transform", `translate3d(0, ${y.toFixed(2)}px, 0)`);
    write(target, "filter", blur < 0.02 || visibility < 0.002 ? "none" : `blur(${blur.toFixed(2)}px)`);
    if (INTERACTIVE.has(name))
      write(target, "visibility", visibility < 0.02 ? "hidden" : "visible");
  };
  let frame = 0;
  let running = false;
  let erst = true;
  let actual = 0;
  let doorReady = true;
  let lastDoor = Number.POSITIVE_INFINITY;
  let lastTime = 0;
  const beat = (current) => {
    if (!running)
      return;
    frame = requestAnimationFrame(beat);
    /* An eighth of the gap per sixtieth of a second, whatever the refresh
       rate; per frame it would run twice as fast at 120 Hz. Capped, so the
       first frame after a pause does not jump. */
    const dt = lastTime ? Math.min(64, current - lastTime) : 16.7;
    lastTime = current;
    const follow = 1 - Math.pow(1 - 0.12, dt / 16.7);
    // Geometry first, once, before anything is written.
    const high = image.clientHeight;
    const r = el.getBoundingClientRect();
    const range = Math.max(1, r.height - high);
    const travel = -r.top;
    const goal = clamp(travel / range);
    if (erst) {
      actual = goal;
      erst = false;
    }
    actual += (goal - actual) * follow;
    if (Math.abs(goal - actual) < 0.0003)
      actual = goal;
    const p = actual;
    const wide = image.clientWidth;
    const filmWide = Math.max(wide, (high * 16) / 9);
    const filmHigh = Math.max(high, wide * 0.5625);
    // Where the last line stands in the frame, read only near the end.
    let openTop = 0;
    let openBottom = 0;
    if (open && p > 0.8) {
      const a = open.getBoundingClientRect();
      const b = image.getBoundingClientRect();
      openTop = a.top - b.top;
      openBottom = a.bottom - b.top;
    }
    /* Rounded to the middle of a frame, so a seek lands on that frame and
       not on the edge of the one before it; asked for only when that is a
       different frame from the one on screen. */
    const time = Math.min(filmTime(p), HALT);
    const imageTime = Math.min((Math.floor(fileImage(time)) + 0.5) / FRAME_RATE, HALT_FILE);
    if (v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - imageTime) > 0.04) {
      v.currentTime = imageTime;
    }
    /* The doors sound once, when the film crosses the moment they start to
       move going forwards. Scrolling back well before it arms it again. */
    if (doorReady && time >= DOOR_TIME && lastDoor < DOOR_TIME) {
      anlage?.door();
      doorReady = false;
    }
    if (time < DOOR_TIME - 0.5)
      doorReady = true;
    lastDoor = time;
    /* The held frame keeps coming closer by two percent, and by half a
       percent more while it leaves. */
    const halt = gentle(clamp((p - 0.96) / 0.04));
    const walk = clamp((travel - range) / high);
    const scale = 1 + 0.02 * halt + 0.005 * walk;
    write(v, "transform", `translate3d(0, ${(-4 * halt).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`);
    const coverage = narrow.matches
      ? curve(EXPOSURE_NARROW, p)
      : Math.max(curve(EXPOSURE, p), column.matches ? curve(EXPOSURE_COLUMN, p) : 0);
    write(dark, "opacity", coverage.toFixed(3));
    /* The foot turns into the page from raw geometry, not from the eased
       value: an eased fade lags a fast flick, and the lagging edge of the
       picture would come into view unfaded. */
    write(fuss, "opacity", gentle(clamp((travel - (range - high * 0.6)) / (high * 0.6))).toFixed(3));
    for (const name of Object.keys(BEATS))
      set(name, p);
    /* The words at the glass wall ride with their mullions until the
       camera has come to rest; in the column at the foot they stand. */
    const inColumn = column.matches;
    words.forEach((w, i) => {
      if (!w)
        return;
      const dx = inColumn ? 0 : postOffset(time, (i + 1)) * filmWide;
      write(w, "translate", inColumn ? "none" : `${dx.toFixed(1)}px 0`);
    });
    /* The last line is cut off where the pool's edge is on screen, so
       only what stands above the water shows, and it rises from just
       under where the edge was when the stretch began. The edge sinks as
       the camera comes over it and the line comes up to meet it; once
       the edge has passed below, the cut is dropped. */
    if (open && tit) {
      if (p <= 0.8) {
        write(open, "opacity", "0");
      }
      else {
        const top = (high - filmHigh) / 2;
        const edge = top + edgeAt(time) * filmHigh;
        const deep = Math.max(0, top + EDGE_AT_START * filmHigh - openTop + 6);
        const rise = gentle(clamp((p - STAIRS[0]) / (STAIRS[1] - STAIRS[0])));
        write(tit, "transform", `translate3d(0, ${(deep * (1 - rise)).toFixed(2)}px, 0)`);
        write(open, "clip-path", edge > openBottom + 40
          ? "none"
          : `inset(-40% -12% ${(openBottom - edge).toFixed(1)}px -12%)`);
        write(open, "opacity", "1");
      }
    }
    /* The small switch keeps out of the first frame, where the large
       invitation already asks: it comes once the sound has been switched
       on, or once the invitation has gone with the opening line, so the
       sound can still be found later. */
    const tk = soundButton;
    if (tk) {
      const present = heard || p > 0.175;
      if (tk.dataset.present !== String(present))
        tk.dataset.present = String(present);
      const bright = toneLight(time, wide < high);
      write(tk, "color", bright ? "var(--sh-bright)" : "var(--sh-ink)");
    }
    anlage?.set({
      birds: curve(KLANG.birds, time),
      wald: curve(KLANG.wald, time),
      surf: curve(KLANG.surf, time),
      water: curve(KLANG.water, time),
      room: curve(KLANG.room, time),
      muffled: curve(KLANG.muffled, time),
    });
  };
  /* The loop runs only while the stretch is within a third of a window of
     the screen; further away it reads nothing and writes nothing. */
  // The sound goes quiet with the loop: scrolled away or in a hidden tab.
  let inImage = false;
  const audible = () => anlage?.setVisible(inImage && !document.hidden);
  const start = () => {
    if (running)
      return;
    running = true;
    lastTime = 0;
    frame = requestAnimationFrame(beat);
  };
  const pause = () => {
    running = false;
    cancelAnimationFrame(frame);
  };
  const awake = new IntersectionObserver(([entry]) => {
    inImage = !!entry?.isIntersecting;
    if (inImage)
      start();
    else
      pause();
    audible();
  }, { rootMargin: "35% 0px" });
  awake.observe(el);
  document.addEventListener("visibilitychange", audible);
}

if (calm) startCalm();
else {
  startFilm();
  startSequences();
  startResidence();
}
})();
