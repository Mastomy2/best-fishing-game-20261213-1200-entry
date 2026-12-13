// The fight: a fish that surges in a direction you must read and lean
// against, tension you feather rather than mash, stamina that drains
// when you play it right. Pure state stepping — main.js renders it.

export function startFight(species, kg, distance, lineTier) {
  return {
    species, kg,
    distance,               // metres of line out
    tension: 0.42,          // 0 slack .. 1 snapping
    stamina: 1,             // fish stamina 1 .. 0
    surgeDir: 0,            // -1 left, +1 right, 0 resting
    surgeTimer: 1.1,        // seconds until the next surge decision
    surgePower: 0,
    dangerTime: 0,          // time spent in the red
    slackTime: 0,           // time spent fully slack (hook works loose)
    lean: 0,                // player's lean -1..1, smoothed
    jumpTimer: 2 + Math.random() * 3,
    jumping: 0,             // 0..1 jump arc progress when > 0
    done: null,             // 'landed' | 'snapped' | 'escaped'
    reelClick: 0,
  };
}

const TENSION_CAP = [1.0, 1.3, 1.65, 2.1];

// input: { reel: bool, lean: -1|0|1 }
// Returns events that happened this step, for sound and splashes.
export function stepFight(fight, dt, input, lineTier) {
  const events = [];
  if (fight.done) return events;
  const strength = fight.species.fight * (0.7 + fight.kg / Math.max(1, fight.species.kg[1]) * 0.6);
  const cap = TENSION_CAP[lineTier];

  // --- fish behaviour: rest, telegraph, surge ---
  fight.surgeTimer -= dt * (0.7 + (1 - fight.stamina) * 0.5);
  if (fight.surgeTimer <= 0) {
    if (fight.surgeDir === 0) {
      fight.surgeDir = Math.random() < 0.5 ? -1 : 1;
      fight.surgePower = (0.55 + Math.random() * 0.6) * strength * (0.45 + fight.stamina * 0.55);
      fight.surgeTimer = 0.85 + Math.random() * 0.9;
      events.push('surge');
    } else {
      fight.surgeDir = 0;
      fight.surgePower = 0;
      fight.surgeTimer = 0.9 + Math.random() * 1.5 * (1.4 - fight.stamina);
    }
  }
  const surging = fight.surgeDir !== 0;

  // --- player lean: countering the surge bleeds tension ---
  fight.lean += (input.lean - fight.lean) * Math.min(1, dt * 7);
  const countered = surging && Math.sign(fight.lean) === -fight.surgeDir && Math.abs(fight.lean) > 0.4;
  const wrongWay = surging && Math.sign(fight.lean) === fight.surgeDir && Math.abs(fight.lean) > 0.4;

  // --- tension physics ---
  let tensionDelta = 0;
  if (input.reel) tensionDelta += surging ? 0.46 : 0.22;
  else tensionDelta -= 0.30;
  if (surging) tensionDelta += fight.surgePower * 0.40;
  if (countered) tensionDelta -= 0.34;
  if (wrongWay) tensionDelta += 0.30;
  fight.tension = clamp(fight.tension + tensionDelta * dt / cap, 0, 1.12);

  // --- distance: reel gains line only when tension is in the green ---
  if (input.reel) {
    const inGreen = fight.tension > 0.22 && fight.tension < 0.82;
    fight.distance -= dt * (inGreen ? 2.6 : 1.1) * (countered ? 1.25 : 1);
    fight.reelClick += dt;
    if (fight.reelClick > 0.09) { fight.reelClick = 0; events.push('reel'); }
  }
  if (surging && !countered) fight.distance += dt * fight.surgePower * 1.5;
  fight.distance = Math.max(0, fight.distance);

  // --- stamina drains when the fish is worked against a firm line ---
  if (fight.tension > 0.35 && fight.tension < 0.9) {
    fight.stamina -= dt * 0.055 * (surging ? 1.5 : 1) / Math.max(0.5, strength);
  }
  if (countered) fight.stamina -= dt * 0.05;
  fight.stamina = clamp(fight.stamina, 0, 1);
  // a tired fish comes in almost on its own
  if (fight.stamina <= 0.02 && input.reel) fight.distance -= dt * 2.2;

  // --- jumps: big fish leap; slack line during a jump shakes the hook ---
  fight.jumpTimer -= dt;
  if (fight.jumpTimer <= 0 && fight.kg > 3) {
    fight.jumping = 0.0001;
    fight.jumpTimer = 3.5 + Math.random() * 4;
    events.push('jump');
  }
  if (fight.jumping > 0) {
    fight.jumping += dt * 1.5;
    if (fight.jumping >= 1) { fight.jumping = 0; events.push('splashdown'); }
  }

  // --- failure and success ---
  if (fight.tension >= 1) {
    fight.dangerTime += dt;
    if (fight.dangerTime > 0.45) { fight.done = 'snapped'; events.push('snap'); }
  } else {
    fight.dangerTime = Math.max(0, fight.dangerTime - dt * 2);
  }
  if (fight.tension < 0.08) {
    fight.slackTime += dt * (fight.jumping > 0 ? 2.2 : 1);
    if (fight.slackTime > 2.4) { fight.done = 'escaped'; events.push('escape'); }
  } else {
    fight.slackTime = Math.max(0, fight.slackTime - dt * 1.6);
  }
  if (fight.distance <= 1.2) { fight.done = 'landed'; events.push('landed'); }
  return events;
}

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
