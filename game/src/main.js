// Tideledger — Glasswater Archipelago.
// Cast into three waters across one day: read the bite, lean against the
// surge, land the fish, and watch the day ledger fill with what it was worth.

import { VIEW, SPOTS, SPECIES, GEAR, DAY_START, DAY_END, speciesAt, rollWeight, fishValue } from './config.js';
import { drawSky, drawWater, drawBoatAndAngler, drawLine, drawBobber } from './scene.js';
import { drawFish, fishLengthPx } from './fish-art.js';
import { drawTopBar, drawLedger, drawShop, drawTension, drawCatchCard, drawPrompt, drawTitle, drawDaySummary, text, panel } from './hud.js';
import { startFight, stepFight } from './fight.js';
import { initAudio, toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.width = Math.round(VIEW.w * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW.h * scale * (window.devicePixelRatio || 1));
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Seeded random for screenshot scenes; live play uses Math.random.
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 1) >>> 0;
function seededRand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
const shotMode = params.get('shot');
const rand = shotMode ? seededRand : Math.random;

const state = {
  phase: 'title', // title | aim | casting | waiting | bite | fight | caught | dayend
  day: 1, hour: 7.2, spot: 0,
  coins: 40, ledger: [], totalCaught: 0, bestKg: 0,
  gear: { rod: 0, line: 0, lure: 0 },
  unlocked: [true, false, false],
  dayGoal: 220,
  aimX: 820, charge: 0, charging: false,
  bobber: null, castAnim: null,
  waitTimer: 0, nibbleTimer: 0, biteTimer: 0, hookedSpecies: null, hookedKg: 0,
  fight: null, catchCard: null, message: null, messageTimer: 0,
  showLedger: true, showShop: false, shopButtons: [],
  flashLedger: 0, shake: 0, time: 0,
  particles: [], ripples: [], ambient: [],
};

function say(msg) { statusEl.textContent = msg; }
function toast(msg, secs = 2.6) { state.message = msg; state.messageTimer = secs; say(msg); }

function spawnAmbient() {
  state.ambient = [];
  const pool = SPECIES.filter((s) => s.spot === state.spot);
  for (let i = 0; i < 7; i++) {
    state.ambient.push({
      species: pool[i % pool.length],
      x: 420 + rand() * 780,
      y: VIEW.surface + 70 + rand() * 300,
      dir: rand() < 0.5 ? 1 : -1,
      speed: 14 + rand() * 30,
      len: 46 + rand() * 60,
      phase: rand() * 6.28,
    });
  }
}
spawnAmbient();

function splash(x, y, count, power = 1) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: (rand() - 0.5) * 260 * power,
      vy: -(60 + rand() * 240) * power,
      r: 1.6 + rand() * 3.4, life: 0.7 + rand() * 0.5, age: 0,
    });
  }
  state.ripples.push({ x, y, r: 8, age: 0 });
}

function bubbles(x, y, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + (rand() - 0.5) * 40, y: y + rand() * 20,
      vx: (rand() - 0.5) * 14, vy: -(22 + rand() * 36),
      r: 1.4 + rand() * 2.6, life: 1.6, age: 0, bubble: true,
    });
  }
}

// ---------- day / spot / shop ----------
function advanceClock(hours) {
  state.hour += hours;
  if (state.hour >= DAY_END && state.phase !== 'fight') endDay();
}
function endDay() {
  state.phase = 'dayend';
  state.showShop = false;
  sfx.dayEnd();
  say(`Day ${state.day} over. ${state.ledger.length} fish in the ledger.`);
}
function startNextDay() {
  state.day += 1;
  state.hour = DAY_START + 0.4;
  state.ledger = [];
  state.dayGoal = Math.round(state.dayGoal * 1.35);
  state.phase = 'aim';
  state.bobber = null; state.fight = null; state.catchCard = null;
  spawnAmbient();
  toast(`Day ${state.day} — goal ${state.dayGoal} coins. Dawn fish are biting.`);
}
function switchSpot(i) {
  if (i === state.spot) return;
  if (!state.unlocked[i]) {
    if (state.coins >= SPOTS[i].unlock) {
      state.coins -= SPOTS[i].unlock;
      state.unlocked[i] = true;
      sfx.buy();
      toast(`${SPOTS[i].name} unlocked for ${SPOTS[i].unlock} coins!`);
    } else {
      sfx.deny();
      toast(`${SPOTS[i].name} needs ${SPOTS[i].unlock} coins — you have ${state.coins}.`);
      return;
    }
  }
  state.spot = i;
  state.phase = 'aim';
  state.bobber = null; state.fight = null;
  spawnAmbient();
  toast(`${SPOTS[i].name} — ${SPOTS[i].blurb}`);
}
function buyGear(button) {
  if (button.spot !== undefined) { switchSpot(button.spot); return; }
  if (state.coins < button.price) { sfx.deny(); toast(`Need ${button.price} coins for that.`); return; }
  state.coins -= button.price;
  state.gear[button.gear] = button.tier;
  sfx.buy();
  const gear = GEAR.find((g) => g.id === button.gear);
  toast(`${gear.tiers[button.tier].name} equipped — ${gear.tiers[button.tier].note}.`);
}

// ---------- cast / bite / hook ----------
function castTargetX(power) {
  const rodCast = GEAR[0].tiers[state.gear.rod].cast;
  const near = 520, far = 520 + 560 * rodCast;
  return Math.min(1240, near + (far - near) * power);
}
function releaseCast() {
  const power = 0.25 + state.charge * 0.75;
  const targetX = castTargetX(power);
  state.castAnim = { t: 0, fromX: 430, fromY: 150, toX: targetX, toY: VIEW.surface };
  state.phase = 'casting';
  state.charging = false; state.charge = 0;
  sfx.cast();
  advanceClock(0.12);
}
function landBobber() {
  const x = state.castAnim.toX;
  state.bobber = { x, y: VIEW.surface, dip: 0 };
  state.castAnim = null;
  state.phase = 'waiting';
  const spot = SPOTS[state.spot];
  const lureRare = GEAR[2].tiers[state.gear.lure].rare;
  state.hookedSpecies = speciesAt(state.spot, state.hour, lureRare, rand);
  state.hookedKg = rollWeight(state.hookedSpecies, rand);
  const depthBonus = 1 - Math.abs(x - 900) / 1400; // far casts reach deeper fish
  state.waitTimer = (2.2 + rand() * 4.5) / (spot.biteRate * (0.7 + depthBonus * 0.6));
  state.nibbleTimer = state.waitTimer * 0.55;
  splash(x, VIEW.surface, 16, 0.8);
  sfx.splash(false);
  say('Bobber down. Watch it.');
}
function startBite() {
  state.phase = 'bite';
  state.biteTimer = 0.85; // the window to strike
  if (state.bobber) state.bobber.dip = 1;
  splash(state.bobber.x, VIEW.surface, 10, 0.7);
  sfx.bite();
  say('Bite! Press space!');
}
function strike() {
  const quality = state.biteTimer > 0.55 ? 'perfect' : state.biteTimer > 0.25 ? 'good' : 'late';
  const species = state.hookedSpecies;
  const distance = Math.max(6, (state.bobber.x - 300) / 46);
  state.fight = startFight(species, state.hookedKg, distance, state.gear.line);
  if (quality === 'perfect') state.fight.stamina = 0.82;
  if (quality === 'late') state.fight.tension = 0.62;
  state.phase = 'fight';
  state.bobber = null;
  splash(state.castX || 800, VIEW.surface, 22, 1.1);
  sfx.hook(quality === 'perfect');
  toast(quality === 'perfect' ? 'PERFECT HOOK! It is on!' : 'Hooked! Lean against the surge!', 1.8);
}
function missBite() {
  state.phase = 'aim';
  state.bobber = null;
  sfx.escape();
  toast('It spat the hook… cast again.', 2);
  advanceClock(0.1);
}
function landFish() {
  const { species, kg } = state.fight;
  const value = fishValue(species, kg);
  const entry = { species, kg, value, age: 0 };
  state.ledger.push(entry);
  state.coins += value;
  state.totalCaught += 1;
  const isRecord = kg > state.bestKg;
  state.bestKg = Math.max(state.bestKg, kg);
  state.catchCard = { ...entry, isRecord };
  state.flashLedger = 1;
  state.phase = 'caught';
  state.fight = null;
  splash(360, VIEW.surface, 30, 1.2);
  sfx.splash(true);
  sfx.catchFish(species.rarity === 'Epic' || species.rarity === 'Legendary');
  setTimeout(() => sfx.coin(), 350);
  say(`Caught a ${species.name}, ${kg.toFixed(1)} kilograms, worth ${value} coins.`);
  advanceClock(0.22);
}
function loseFish(kind) {
  state.phase = 'aim';
  state.fight = null;
  state.bobber = null;
  if (kind === 'snapped') { sfx.snap(); toast('💥 The line snapped! Ease off in the red, or buy a stronger line (B).', 3.2); }
  else { sfx.escape(); toast('It shook the hook in the slack. Keep gentle tension on.', 3); }
  advanceClock(0.15);
}

// ---------- input ----------
const keys = {};
let mouse = { x: 820, y: 300 };
function toGameCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) / rect.width * VIEW.w,
    y: (e.clientY - rect.top) / rect.height * VIEW.h,
  };
}
canvas.addEventListener('mousemove', (e) => { mouse = toGameCoords(e); state.aimX = mouse.x; });
canvas.addEventListener('mousedown', (e) => {
  initAudio();
  mouse = toGameCoords(e);
  if (state.showShop) {
    const hit = state.shopButtons.find((b) =>
      mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h);
    if (hit) { buyGear(hit); return; }
  }
  pressAction();
});
window.addEventListener('mouseup', () => releaseAction());
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys[e.code] = true;
  initAudio();
  if (e.code === 'Space') { e.preventDefault(); pressAction(); }
  if (e.code === 'Digit1') switchSpot(0);
  if (e.code === 'Digit2') switchSpot(1);
  if (e.code === 'Digit3') switchSpot(2);
  if (e.code === 'KeyB') { state.showShop = !state.showShop; }
  if (e.code === 'KeyL') { state.showLedger = !state.showLedger; }
  if (e.code === 'KeyM') toast(isMuted() || toggleMute() ? 'Sound off (M)' : 'Sound on (M)', 1.2);
  if (e.code === 'KeyR' && state.phase !== 'fight') { state.phase = 'aim'; state.bobber = null; }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'Space') releaseAction();
});
function pressAction() {
  if (state.phase === 'title') { state.phase = 'aim'; toast('Hold SPACE to charge your cast, release to throw.'); return; }
  if (state.phase === 'dayend') { startNextDay(); return; }
  if (state.phase === 'caught') { state.catchCard = null; state.phase = state.hour >= DAY_END ? 'dayend' : 'aim'; return; }
  if (state.phase === 'bite') { strike(); return; }
  if (state.phase === 'aim' && !state.showShop) { state.charging = true; state.charge = 0; }
}
function releaseAction() {
  if (state.phase === 'aim' && state.charging) releaseCast();
}

// ---------- update ----------
function update(dt) {
  state.time += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.flashLedger > 0) state.flashLedger = Math.max(0, state.flashLedger - dt * 0.5);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3);

  for (const fish of state.ambient) {
    fish.x += fish.dir * fish.speed * dt;
    fish.y += Math.sin(state.time * 1.4 + fish.phase) * 9 * dt;
    if (fish.x > 1330) fish.dir = -1;
    if (fish.x < 380) fish.dir = 1;
  }
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (!p.bubble) p.vy += 620 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life && p.y < VIEW.h);
  for (const r of state.ripples) { r.age += dt; r.r += 46 * dt; }
  state.ripples = state.ripples.filter((r) => r.age < 1.1);

  if (state.phase === 'aim' && state.charging) {
    state.charge = Math.min(1, state.charge + dt * 0.85);
  }
  if (state.phase === 'casting' && state.castAnim) {
    state.castAnim.t += dt * 1.5;
    if (state.castAnim.t >= 1) landBobber();
  }
  if (state.phase === 'waiting') {
    state.waitTimer -= dt;
    state.nibbleTimer -= dt;
    if (state.nibbleTimer <= 0 && state.waitTimer > 0.4) {
      state.nibbleTimer = 0.7 + rand() * 0.9;
      if (state.bobber) { state.bobber.dip = 0.45; bubbles(state.bobber.x, VIEW.surface + 26, 5); sfx.nibble(); }
    }
    if (state.bobber) state.bobber.dip = Math.max(0, state.bobber.dip - dt * 2.2);
    if (state.waitTimer <= 0) startBite();
  }
  if (state.phase === 'bite') {
    state.biteTimer -= dt;
    if (state.biteTimer <= 0) missBite();
  }
  if (state.phase === 'fight' && state.fight) {
    const lean = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const reel = !!(keys.Space || mouseDown);
    const events = stepFight(state.fight, dt, { reel, lean }, state.gear.line);
    for (const ev of events) {
      if (ev === 'reel') sfx.reel();
      if (ev === 'surge') { sfx.surge(); splash(fightFishPos().x, VIEW.surface, 12, 0.9); }
      if (ev === 'jump') { splash(fightFishPos().x, VIEW.surface, 26, 1.3); sfx.splash(true); }
      if (ev === 'splashdown') splash(fightFishPos().x, VIEW.surface, 20, 1.1);
      if (ev === 'landed') landFish();
      if (ev === 'snap') { state.shake = 1; loseFish('snapped'); }
      if (ev === 'escape') loseFish('escaped');
    }
  }
  if (state.phase === 'caught' && state.catchCard) {
    state.catchCard.age += dt;
    if (state.catchCard.age > 3.4) {
      state.catchCard = null;
      state.phase = state.hour >= DAY_END ? 'dayend' : 'aim';
      if (state.phase === 'dayend') endDay();
    }
  }
  // the clock always creeps; dusk ends the day
  if (state.phase !== 'title' && state.phase !== 'dayend') {
    state.hour += dt * 0.006;
    if (state.hour >= DAY_END && state.phase !== 'fight' && state.phase !== 'caught') endDay();
  }
}
let mouseDown = false;
canvas.addEventListener('mousedown', () => { mouseDown = true; });
window.addEventListener('mouseup', () => { mouseDown = false; });

// Where the hooked fish is drawn: distance pulls it toward the boat,
// surges throw it sideways, jumps arc it out of the water.
function fightFishPos() {
  const f = state.fight;
  const baseX = 340 + f.distance * 42;
  const surgeX = f.surgeDir * Math.min(90, f.surgePower * 80);
  let y = VIEW.surface + 96 + Math.sin(state.time * 2.2) * 16 - f.stamina * -30;
  y = VIEW.surface + 70 + (1 - f.stamina) * -34 + Math.sin(state.time * 2.2) * 13;
  let tilt = f.surgeDir * -0.22;
  if (f.jumping > 0) {
    const arc = Math.sin(f.jumping * Math.PI);
    y = VIEW.surface + 40 - arc * 165;
    tilt = -0.7 + f.jumping * 1.4;
  }
  return { x: Math.min(1010, baseX + surgeX), y, tilt };
}

// ---------- render ----------
function render() {
  const scale = canvas.width / VIEW.w;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (state.shake > 0) {
    ctx.translate((rand() - 0.5) * 10 * state.shake, (rand() - 0.5) * 8 * state.shake);
  }
  const spot = SPOTS[state.spot];
  const t = state.time;
  drawSky(ctx, spot, state.hour, t);
  drawWater(ctx, spot, state.hour, t);

  // ambient fish, soft silhouettes under the surface
  for (const fish of state.ambient) {
    ctx.globalAlpha = 0.5;
    drawFish(ctx, fish.species, fish.x, fish.y, fish.len, fish.dir, t,
      { phase: fish.phase, wagSpeed: 4 });
    ctx.globalAlpha = 1;
  }

  const bend = state.phase === 'fight' && state.fight
    ? Math.min(1, state.fight.tension * 0.95)
    : state.charging ? state.charge * 0.35 : 0.06;
  const lean = state.fight ? state.fight.lean * 0.7 : 0;
  const { tip } = drawBoatAndAngler(ctx, t, bend, lean);

  // cast arc + bobber + line
  if (state.phase === 'aim') {
    const power = state.charging ? 0.25 + state.charge * 0.75 : 0.55;
    const tx = castTargetX(power);
    ctx.strokeStyle = 'rgba(255,233,168,0.55)';
    ctx.setLineDash([5, 7]); ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + tx) / 2, Math.min(tip.y, VIEW.surface) - 130, tx, VIEW.surface);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,233,168,0.9)';
    ctx.beginPath(); ctx.ellipse(tx, VIEW.surface + 3, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
    if (state.charging) {
      panel(ctx, 330, VIEW.h - 78, 300, 40, 10);
      text(ctx, 'CAST POWER', 348, VIEW.h - 58, 13, '#9fc9d6', 'left', 900);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(448, VIEW.h - 66, 160, 15);
      const grad = ctx.createLinearGradient(448, 0, 608, 0);
      grad.addColorStop(0, '#3fae7a'); grad.addColorStop(0.7, '#f2c14e'); grad.addColorStop(1, '#e4572e');
      ctx.fillStyle = grad; ctx.fillRect(448, VIEW.h - 66, 160 * state.charge, 15);
    }
  }
  if (state.phase === 'casting' && state.castAnim) {
    const a = state.castAnim;
    const x = a.fromX + (a.toX - a.fromX) * a.t;
    const y = a.fromY + (a.toY - a.fromY) * a.t - Math.sin(a.t * Math.PI) * 150;
    drawLine(ctx, tip, { x, y }, 0.25);
    drawBobber(ctx, x, y, t, false);
  }
  if ((state.phase === 'waiting' || state.phase === 'bite') && state.bobber) {
    const b = state.bobber;
    // the interested fish circles the bait, visible under the surface
    if (state.hookedSpecies) {
      const fx = b.x + Math.sin(t * 1.6) * 66;
      const fy = VIEW.surface + 74 + Math.cos(t * 1.6) * 16;
      const dir = Math.cos(t * 1.6) >= 0 ? 1 : -1;
      ctx.globalAlpha = state.phase === 'bite' ? 0.95 : 0.72;
      drawFish(ctx, state.hookedSpecies, fx, fy,
        fishLengthPx(state.hookedSpecies, state.hookedKg) * 0.8, dir, t, { wagSpeed: 5 });
      ctx.globalAlpha = 1;
      if (state.phase === 'bite') {
        // mouth on the bobber: the line is taken
        drawLine(ctx, tip, { x: b.x, y: b.y + 16 }, 0.75);
      }
    }
    if (state.phase !== 'bite') drawLine(ctx, tip, { x: b.x, y: b.y - 14 }, 0.18);
    drawBobber(ctx, b.x, b.y + b.dip * 12, t, b.dip > 0.3);
    if (state.phase === 'bite') {
      const pulse = 1 + Math.sin(t * 18) * 0.14;
      ctx.save();
      ctx.translate(b.x, b.y - 74);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#e4572e';
      ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, '!', 0, 2, 36, '#ffffff', 'center', 900);
      ctx.restore();
      text(ctx, 'SPACE — STRIKE!', b.x, b.y - 122, 24, '#ffe95c', 'center', 900);
    }
  }
  if (state.phase === 'fight' && state.fight) {
    const f = state.fight;
    const pos = fightFishPos();
    const len = fishLengthPx(f.species, f.kg);
    // shadow under a jumping fish
    if (f.jumping > 0) {
      ctx.fillStyle = 'rgba(4,32,46,0.4)';
      ctx.beginPath(); ctx.ellipse(pos.x, VIEW.surface + 8, len * 0.42, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
    const mouth = drawFish(ctx, f.species, pos.x, pos.y, len, -1, t,
      { tilt: pos.tilt, wagSpeed: 9 });
    drawLine(ctx, tip, { x: pos.x - len * 0.5, y: pos.y }, f.tension);
    if (f.surgeDir !== 0) {
      text(ctx, f.surgeDir < 0 ? '◀◀' : '▶▶', pos.x + f.surgeDir * (len * 0.62), pos.y - 54,
        30, '#ffb35c', 'center', 900);
    }
    void mouth;
  }

  // particles + ripples
  for (const r of state.ripples) {
    ctx.strokeStyle = 'rgba(230,250,255,0.55)'; ctx.lineWidth = 2;
    ctx.globalAlpha = 0.55 * (1 - r.age / 1.1);
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 3, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const p of state.particles) {
    ctx.fillStyle = p.bubble ? 'rgba(200,240,255,0.75)' : 'rgba(235,250,255,0.92)';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }

  drawTopBar(ctx, state);
  if (state.showLedger && !state.showShop && state.phase !== 'title') drawLedger(ctx, state, t);
  if (state.showShop) state.shopButtons = drawShop(ctx, state);
  else state.shopButtons = [];

  if (state.phase === 'fight' && state.fight) drawTension(ctx, state.fight);
  if (state.phase === 'caught' && state.catchCard) {
    drawCatchCard(ctx, state.catchCard, t, state.catchCard.isRecord);
  }
  if (state.phase === 'aim' && !state.showShop) {
    drawPrompt(ctx, ['Hold SPACE to charge · release to cast · B shop · L ledger']);
  }
  if (state.phase === 'waiting') {
    drawPrompt(ctx, ['Watch the bobber… strike the instant it plunges']);
  }
  if (state.message && state.messageTimer > 0 && state.phase !== 'title') {
    panel(ctx, 250, 64, 560, 42, 11);
    text(ctx, state.message, 530, 86, 17, '#ffe9a8', 'center', 800);
  }
  if (state.phase === 'title') drawTitle(ctx, state, t);
  if (state.phase === 'dayend') drawDaySummary(ctx, state);
}

// ---------- screenshot scenes (real renders of this same code) ----------
function ledgerEntry(id, kg) {
  const species = SPECIES.find((s) => s.id === id);
  return { species, kg, value: fishValue(species, kg), age: 9 };
}
function setupShot(name) {
  state.time = 12.4;
  if (name === 'cover') {
    // Mid-fight at Coral Drop: fish leaping on a tight line, ledger full.
    state.phase = 'fight'; state.spot = 1; state.hour = 11.4; state.day = 2;
    state.unlocked = [true, true, false];
    state.gear = { rod: 1, line: 1, lure: 1 };
    state.ledger = [ledgerEntry('azure', 2.4), ledgerEntry('jade', 1.6),
      ledgerEntry('coral', 6.8), ledgerEntry('mirror', 3.9),
      ledgerEntry('azure', 2.9), ledgerEntry('coral', 8.4)];
    state.coins = 318; state.flashLedger = 0.9;
    const species = SPECIES.find((s) => s.id === 'prism');
    state.fight = startFight(species, 4.6, 7.4, 1);
    state.fight.tension = 0.68; state.fight.stamina = 0.46;
    state.fight.surgeDir = 1; state.fight.surgePower = 0.8;
    state.fight.jumping = 0.5; state.fight.lean = -0.8;
    spawnAmbient(); splash(715, VIEW.surface, 34, 1.35); bubbles(715, VIEW.surface + 40, 12);
    state.message = 'Prism Wrasse on! Lean A against the surge!';
    state.messageTimer = 9;
  } else if (name === 'bite') {
    state.phase = 'bite'; state.spot = 0; state.hour = 7.1; state.day = 1;
    state.ledger = [ledgerEntry('ember', 0.5), ledgerEntry('jade', 1.4)];
    state.coins = 74;
    state.hookedSpecies = SPECIES.find((s) => s.id === 'mirror');
    state.hookedKg = 4.1;
    state.bobber = { x: 790, y: VIEW.surface, dip: 1 };
    state.biteTimer = 0.7;
    spawnAmbient(); splash(790, VIEW.surface, 18, 0.9);
  } else if (name === 'shop') {
    state.phase = 'aim'; state.spot = 2; state.hour = 18.6; state.day = 3;
    state.unlocked = [true, true, true];
    state.gear = { rod: 2, line: 1, lure: 2 };
    state.ledger = [ledgerEntry('gloom', 4.8), ledgerEntry('lantern', 2.1), ledgerEntry('tideking', 17.5)];
    state.coins = 864; state.showShop = true;
    spawnAmbient();
  } else if (name === 'catch') {
    state.phase = 'caught'; state.spot = 2; state.hour = 19.2; state.day = 3;
    state.unlocked = [true, true, true];
    state.gear = { rod: 2, line: 2, lure: 2 };
    state.ledger = [ledgerEntry('gloom', 4.8), ledgerEntry('lantern', 2.1),
      ledgerEntry('tideking', 17.5), ledgerEntry('aurora', 36.4)];
    state.coins = 2210; state.flashLedger = 1;
    state.catchCard = { ...ledgerEntry('aurora', 36.4), age: 1, isRecord: true };
    spawnAmbient(); splash(360, VIEW.surface, 30, 1.2);
  }
}
if (shotMode) setupShot(shotMode);

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) update(dt);
  else { state.time += dt * 0.25; } // near-frozen dramatic moment, still alive
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
say('Tideledger loaded. Press space to start.');
