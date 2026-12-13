// The painted world: sky by the hour, three waters, the boat and the angler.
// Everything is canvas shapes — no images, so the game loads offline whole.

import { VIEW } from './config.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
export function mixColor(c1, c2, t) {
  const a = hexRgb(c1), b = hexRgb(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}

// Sun height and warmth from the day clock (06:00 low gold, noon high, 20:00 ember).
export function sunAt(hour) {
  const t = Math.min(1, Math.max(0, (hour - 6) / 14));
  return { x: lerp(180, 1080, t), y: 250 - Math.sin(t * Math.PI) * 185, t };
}

export function drawSky(ctx, spot, hour, t) {
  const { w, surface } = VIEW;
  const sun = sunAt(hour);
  const dusk = Math.max(0, (hour - 16.5) / 3.5);
  const grad = ctx.createLinearGradient(0, 0, 0, surface);
  grad.addColorStop(0, mixColor(spot.sky[0], '#2b2350', dusk * 0.55));
  grad.addColorStop(0.6, mixColor(spot.sky[1], '#8a3b5e', dusk * 0.5));
  grad.addColorStop(1, mixColor(spot.sky[2], '#e2703a', dusk * 0.45));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, surface + 2);
  // sun with a halo, sinking into ember at dusk
  const halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 150);
  halo.addColorStop(0, 'rgba(255,244,200,0.85)');
  halo.addColorStop(0.25, 'rgba(255,214,140,0.35)');
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 160, sun.y - 160, 320, 320);
  ctx.fillStyle = mixColor(spot.sun, '#ff9a4d', dusk);
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 30, 0, Math.PI * 2); ctx.fill();
  // drifting clouds, lit from below
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (6 + i * 2)) % (w + 320)) - 160;
    const cy = 42 + (i * 37) % 110;
    const s = 0.7 + (i % 3) * 0.35;
    ctx.globalAlpha = 0.5 + (i % 3) * 0.16;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // birds working the evening air
  ctx.strokeStyle = 'rgba(30,40,60,0.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 331 + t * 22) % (w + 200)) - 100;
    const by = 70 + (i * 29) % 80 + Math.sin(t * 2 + i) * 5;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx, by);
    ctx.quadraticCurveTo(bx, by + 3, bx + 11, by - flap);
    ctx.stroke();
  }
  drawIslands(ctx, spot, dusk);
}

function drawIslands(ctx, spot, dusk) {
  const { w, surface } = VIEW;
  const far = mixColor(spot.water[1], '#1c1838', 0.35 + dusk * 0.3);
  const near = mixColor(spot.water[2], '#120e2a', 0.3 + dusk * 0.3);
  ctx.fillStyle = far; ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, surface);
  ctx.quadraticCurveTo(240, surface - 74, 470, surface - 30);
  ctx.quadraticCurveTo(700, surface - 96, 940, surface - 38);
  ctx.quadraticCurveTo(1120, surface - 66, w, surface - 24);
  ctx.lineTo(w, surface); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.9; ctx.fillStyle = near;
  ctx.beginPath();
  ctx.moveTo(820, surface);
  ctx.quadraticCurveTo(980, surface - 58, 1120, surface - 20);
  ctx.quadraticCurveTo(1210, surface - 44, w, surface - 12);
  ctx.lineTo(w, surface); ctx.closePath(); ctx.fill();
  // palm silhouettes on the near island
  ctx.strokeStyle = near; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const [px, ph] of [[1010, 52], [1085, 40], [1175, 58]]) {
    ctx.beginPath(); ctx.moveTo(px, surface - 26);
    ctx.quadraticCurveTo(px + 6, surface - 26 - ph * 0.6, px + 14, surface - 26 - ph);
    ctx.stroke();
    ctx.lineWidth = 3;
    for (let f = 0; f < 6; f++) {
      const a = -0.4 - f * 0.42;
      ctx.beginPath(); ctx.moveTo(px + 14, surface - 26 - ph);
      ctx.quadraticCurveTo(
        px + 14 + Math.cos(a) * 24, surface - 26 - ph + Math.sin(a) * 16 - 8,
        px + 14 + Math.cos(a) * 40, surface - 26 - ph + Math.sin(a) * 22 + 10);
      ctx.stroke();
    }
    ctx.lineWidth = 4;
  }
  ctx.globalAlpha = 1;
}

export function drawWater(ctx, spot, hour, t) {
  const { w, h, surface } = VIEW;
  const sun = sunAt(hour);
  const grad = ctx.createLinearGradient(0, surface, 0, h);
  grad.addColorStop(0, spot.water[0]);
  grad.addColorStop(0.45, spot.water[1]);
  grad.addColorStop(1, spot.water[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, surface, w, h - surface);
  // god rays slanting from the sun
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#fff7d6';
  for (let i = 0; i < 5; i++) {
    const x = sun.x - 260 + i * 130 + Math.sin(t * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, surface); ctx.lineTo(x + 46, surface);
    ctx.lineTo(x + 150, h); ctx.lineTo(x + 40, h);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // sun glitter path on the surface
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const y = surface + 4 + (i * 53) % 120;
    const spread = 26 + (y - surface) * 0.9;
    const x = sun.x + Math.sin(i * 12.9898) * spread + Math.sin(t * 2.2 + i * 1.7) * 7;
    ctx.globalAlpha = 0.35 * (1 - (y - surface) / 150);
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(x, y, 14 + (i % 4) * 7, 2.4);
  }
  ctx.restore();
  drawSeabed(ctx, spot, t);
  // surface wave line, two sine layers
  for (const [amp, alpha, speed] of [[3.2, 0.85, 1.6], [1.8, 0.5, 2.6]]) {
    ctx.strokeStyle = `rgba(230,250,255,${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 14) {
      const y = surface + Math.sin(x * 0.02 + t * speed) * amp + Math.sin(x * 0.006 - t) * amp * 0.7;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawSeabed(ctx, spot, t) {
  const { w, h } = VIEW;
  // sandy / rocky floor
  ctx.fillStyle = spot.id === 'abyss' ? '#0a1c33' : spot.id === 'coral' ? '#7a6a4a' : '#4a6b52';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 80) ctx.lineTo(x, h - 26 - Math.sin(x * 0.008 + 2) * 16);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  if (spot.id === 'mangrove') {
    // mangrove roots arching into the shallows
    ctx.strokeStyle = '#2e4a3a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const rx of [60, 1180, 1240]) {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(rx + i * 16 - 24, VIEW.surface - 4);
        ctx.quadraticCurveTo(rx + i * 26 - 30, VIEW.surface + 90, rx + i * 34 - 40, h - 40);
        ctx.stroke();
      }
    }
    drawKelp(ctx, t, '#2f8f6a', 9);
  } else if (spot.id === 'coral') {
    const corals = ['#ff7a6b', '#ffb35c', '#e86ab0', '#ff5c8a'];
    for (let i = 0; i < 12; i++) {
      const cx = 70 + i * 102 + Math.sin(i * 7) * 18;
      const cy = h - 34 - Math.sin(cx * 0.008 + 2) * 16;
      ctx.strokeStyle = corals[i % corals.length]; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let b = 0; b < 4; b++) {
        const sway = Math.sin(t * 1.3 + i + b) * 3;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + (b - 1.5) * 10 + sway, cy - 26, cx + (b - 1.5) * 18 + sway * 1.6, cy - 44 - (b % 2) * 14);
        ctx.stroke();
        ctx.fillStyle = corals[(i + b) % corals.length];
        ctx.beginPath(); ctx.arc(cx + (b - 1.5) * 18 + sway * 1.6, cy - 46 - (b % 2) * 14, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    drawKelp(ctx, t, '#1f7a6a', 6);
  } else {
    // abyss: glowing anemones and rock spires
    for (let i = 0; i < 10; i++) {
      const cx = 90 + i * 124;
      const cy = h - 36 - Math.sin(cx * 0.008 + 2) * 16;
      ctx.fillStyle = '#12283f';
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy + 8); ctx.lineTo(cx, cy - 52 - (i % 3) * 18); ctx.lineTo(cx + 26, cy + 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7ae7ff';
      ctx.shadowColor = '#7ae7ff'; ctx.shadowBlur = 10;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 2 + i * 1.3);
      ctx.beginPath(); ctx.arc(cx, cy - 54 - (i % 3) * 18, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }
    drawKelp(ctx, t, '#1c4a6e', 7);
  }
}

function drawKelp(ctx, t, color, count) {
  const { h } = VIEW;
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.globalAlpha = 0.8;
  for (let i = 0; i < count; i++) {
    const kx = 130 + i * (1040 / count) + Math.sin(i * 9.1) * 26;
    const kh = 74 + (i * 37) % 70;
    ctx.beginPath(); ctx.moveTo(kx, h - 30);
    ctx.quadraticCurveTo(kx + Math.sin(t * 1.1 + i) * 14, h - 30 - kh * 0.6,
      kx + Math.sin(t * 1.4 + i * 1.2) * 20, h - 30 - kh);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// The angler in a small wooden boat; returns the rod grip and tip points.
// bend: 0 straight .. 1 doubled over under a heavy fish.
export function drawBoatAndAngler(ctx, t, bend, lean) {
  const bob = Math.sin(t * 1.5) * 3;
  const bx = 196, by = VIEW.surface + bob;
  // hull reflection
  ctx.fillStyle = 'rgba(10,40,52,0.35)';
  ctx.beginPath(); ctx.ellipse(bx + 10, by + 34, 108, 13, 0, 0, Math.PI * 2); ctx.fill();
  // hull
  const hull = ctx.createLinearGradient(0, by - 26, 0, by + 30);
  hull.addColorStop(0, '#a8642f'); hull.addColorStop(1, '#6e3f1c');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(bx - 104, by - 22);
  ctx.quadraticCurveTo(bx - 88, by + 24, bx - 30, by + 30);
  ctx.lineTo(bx + 74, by + 30);
  ctx.quadraticCurveTo(bx + 118, by + 18, bx + 128, by - 26);
  ctx.quadraticCurveTo(bx + 10, by - 8, bx - 104, by - 22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,32,12,0.7)'; ctx.lineWidth = 2;
  for (const dy of [-8, 4, 16]) {
    ctx.beginPath(); ctx.moveTo(bx - 96, by + dy);
    ctx.quadraticCurveTo(bx + 10, by + dy + 9, bx + 118, by + dy - 2); ctx.stroke();
  }
  ctx.fillStyle = '#c98a4b';
  ctx.fillRect(bx - 106, by - 28, 238, 9); // gunwale
  // crate + lantern-free tackle box + coiled rope
  ctx.fillStyle = '#7a4a22'; ctx.fillRect(bx - 92, by - 52, 42, 26);
  ctx.strokeStyle = '#54320f'; ctx.strokeRect(bx - 92, by - 52, 42, 26);
  ctx.beginPath(); ctx.moveTo(bx - 92, by - 39); ctx.lineTo(bx - 50, by - 39); ctx.stroke();
  ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(bx + 86, by - 26, 17, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(bx + 86, by - 29, 12, 4.5, 0, 0, Math.PI * 2); ctx.stroke();

  // angler: seated, leaning with the fight
  const ax = bx + 6, ay = by - 28;
  const leanX = lean * 16;
  ctx.lineCap = 'round';
  // legs
  ctx.strokeStyle = '#31465e'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax, ay - 26); ctx.lineTo(ax + 34, ay - 16); ctx.lineTo(ax + 40, ay + 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 24); ctx.lineTo(ax + 22, ay - 6); ctx.lineTo(ax + 30, ay + 4); ctx.stroke();
  // torso (teal oilskin jacket)
  const shoulderX = ax + 4 + leanX, shoulderY = ay - 78;
  ctx.strokeStyle = '#177e7a'; ctx.lineWidth = 24;
  ctx.beginPath(); ctx.moveTo(ax, ay - 28); ctx.lineTo(shoulderX, shoulderY); ctx.stroke();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 5; // jacket stripe
  ctx.beginPath(); ctx.moveTo(ax + 2, ay - 44); ctx.lineTo(shoulderX + 2, shoulderY + 16); ctx.stroke();
  // head + wide hat
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(shoulderX + 3, shoulderY - 20, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8d28a';
  ctx.beginPath(); ctx.ellipse(shoulderX + 3, shoulderY - 30, 27, 7, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shoulderX + 3, shoulderY - 36, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b23a2e';
  ctx.fillRect(shoulderX - 12, shoulderY - 34, 30, 5);

  // rod: grip in both hands, tip bends toward the fish
  const grip = { x: shoulderX + 30, y: shoulderY + 26 };
  const rodLen = 215;
  const baseAngle = -0.72 + bend * 0.55;
  const tip = {
    x: grip.x + Math.cos(baseAngle) * rodLen * (1 - bend * 0.22),
    y: grip.y + Math.sin(baseAngle) * rodLen * (1 - bend * 0.1) + bend * 46,
  };
  const mid = {
    x: grip.x + Math.cos(baseAngle - bend * 0.28) * rodLen * 0.55,
    y: grip.y + Math.sin(baseAngle - bend * 0.28) * rodLen * 0.55,
  };
  // arms to the grip
  ctx.strokeStyle = '#177e7a'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY + 6); ctx.lineTo(grip.x - 14, grip.y + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY + 12); ctx.lineTo(grip.x + 16, grip.y - 6); ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath(); ctx.arc(grip.x - 14, grip.y + 8, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x + 16, grip.y - 6, 6, 0, Math.PI * 2); ctx.fill();
  // rod blank + guides + reel
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(grip.x - 34, grip.y + 20);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(grip.x - 34, grip.y + 20);
  ctx.quadraticCurveTo(mid.x, mid.y - 2, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#c9d4da';
  for (const f of [0.35, 0.58, 0.8, 0.97]) {
    const gx = (1 - f) * (1 - f) * (grip.x - 34) + 2 * (1 - f) * f * mid.x + f * f * tip.x;
    const gy = (1 - f) * (1 - f) * (grip.y + 20) + 2 * (1 - f) * f * mid.y + f * f * tip.y;
    ctx.beginPath(); ctx.arc(gx, gy + 4, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#31465e';
  ctx.beginPath(); ctx.arc(grip.x - 6, grip.y + 16, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9d4da'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(grip.x - 6, grip.y + 16, 6.5, 0, Math.PI * 2); ctx.stroke();
  return { grip, tip, boatX: bx, boatY: by };
}

// The line from rod tip to hook: sag when slack, straight and singing when tight.
export function drawLine(ctx, tip, hook, tension) {
  const sag = Math.max(0, 1 - tension) * 90;
  const midX = (tip.x + hook.x) / 2;
  const midY = (tip.y + hook.y) / 2 + sag;
  ctx.strokeStyle = tension > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(240,250,255,0.9)';
  ctx.lineWidth = tension > 0.82 ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, hook.x, hook.y);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, t, dipping) {
  const bob = Math.sin(t * 2.4) * 2.4 + (dipping ? 7 : 0);
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = '#e83a2e';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#31465e'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -20); ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(0, -22, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // ripple rings
  ctx.strokeStyle = 'rgba(230,250,255,0.5)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 2; i++) {
    const r = 16 + ((t * 22 + i * 18) % 36);
    ctx.globalAlpha = 0.5 * (1 - r / 56);
    ctx.beginPath(); ctx.ellipse(x, y + 3, r, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
