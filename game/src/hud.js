// Interface that stays out of the water: a top ledger bar, a right-hand day
// ledger, the dock shop, tension meter and catch cards.

import { VIEW, SPOTS, GEAR, RARITY_COLOR } from './config.js';
import { drawFish } from './fish-art.js';

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = 'rgba(6,32,44,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,225,235,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function text(ctx, str, x, y, size, color = '#eaf7fa', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function clockLabel(hour) {
  const hh = Math.floor(hour);
  const mm = Math.floor((hour - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function drawTopBar(ctx, state) {
  const { w } = VIEW;
  ctx.fillStyle = 'rgba(6,32,44,0.72)';
  ctx.fillRect(0, 0, w, 54);
  ctx.fillStyle = 'rgba(160,225,235,0.35)';
  ctx.fillRect(0, 54, w, 1.6);
  text(ctx, 'TIDELEDGER', 22, 28, 25, '#ffe9a8', 'left', 900);
  text(ctx, `Day ${state.day}`, 196, 28, 18, '#bfe9f2');
  // day clock with a sun-track
  const cx = 330, cw = 210;
  text(ctx, clockLabel(state.hour), cx, 28, 20, '#ffffff');
  ctx.strokeStyle = 'rgba(191,233,242,0.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx + 66, 38); ctx.lineTo(cx + 66 + cw, 38); ctx.stroke();
  const frac = Math.min(1, Math.max(0, (state.hour - 6) / 14));
  ctx.strokeStyle = '#f2c14e';
  ctx.beginPath(); ctx.moveTo(cx + 66, 38); ctx.lineTo(cx + 66 + cw * frac, 38); ctx.stroke();
  ctx.fillStyle = '#ffe95c';
  ctx.beginPath(); ctx.arc(cx + 66 + cw * frac, 38, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, '06:00', cx + 66, 16, 11, '#9fc9d6', 'center', 600);
  text(ctx, '20:00', cx + 66 + cw, 16, 11, '#9fc9d6', 'center', 600);
  // spot tabs
  SPOTS.forEach((spot, i) => {
    const x = 636 + i * 116;
    const active = state.spot === i;
    const locked = !state.unlocked[i];
    ctx.beginPath(); ctx.roundRect(x, 10, 108, 34, 9);
    ctx.fillStyle = active ? 'rgba(242,193,78,0.92)' : 'rgba(20,70,90,0.85)';
    ctx.fill();
    text(ctx, locked ? `${['Mangrove','Coral','Abyss'][i]} ${spot.unlock}c` : `${spot.key} ${['Mangrove','Coral','Abyss'][i]}`,
      x + 54, 28, 13.5, active ? '#3a2a08' : '#d9f2f8', 'center', 800);
  });
  // coins + catch count, always visible: the catch is counted
  text(ctx, `${state.coins} coins`, w - 178, 28, 20, '#ffe95c', 'right', 900);
  text(ctx, `${state.ledger.length} caught`, w - 22, 28, 19, '#bfe9f2', 'right', 800);
}

export function drawLedger(ctx, state, t) {
  const x = VIEW.w - 316, y = 66, w = 300, h = 470;
  panel(ctx, x, y, w, h);
  text(ctx, 'DAY LEDGER', x + 18, y + 28, 20, '#ffe9a8', 'left', 900);
  text(ctx, SPOTS[state.spot].name, x + w - 18, y + 28, 12.5, '#9fc9d6', 'right', 700);
  ctx.strokeStyle = 'rgba(160,225,235,0.3)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 16, y + 48); ctx.lineTo(x + w - 16, y + 48); ctx.stroke();
  const rows = state.ledger.slice(-8).reverse();
  if (rows.length === 0) {
    text(ctx, 'No fish yet today.', x + 18, y + 84, 16, '#9fc9d6');
    text(ctx, 'Cast, hook the bite, land one.', x + 18, y + 110, 14, '#7fb2c2', 'left', 600);
  }
  rows.forEach((entry, i) => {
    const ry = y + 76 + i * 42;
    if (i === 0 && state.flashLedger > 0) {
      ctx.fillStyle = `rgba(242,193,78,${0.25 * state.flashLedger})`;
      ctx.beginPath(); ctx.roundRect(x + 10, ry - 19, w - 20, 38, 8); ctx.fill();
    }
    drawFish(ctx, entry.species, x + 44, ry, 52, 1, t, { phase: i * 1.3, wagSpeed: 3 });
    text(ctx, entry.species.name, x + 86, ry - 8, 15.5, '#eaf7fa', 'left', 800);
    text(ctx, `${entry.kg.toFixed(1)} kg · ${entry.species.rarity}`, x + 86, ry + 10, 12.5,
      RARITY_COLOR[entry.species.rarity], 'left', 700);
    text(ctx, `+${entry.value}c`, x + w - 18, ry, 16, '#ffe95c', 'right', 900);
  });
  const totalKg = state.ledger.reduce((a, e) => a + e.kg, 0);
  const totalValue = state.ledger.reduce((a, e) => a + e.value, 0);
  const best = state.ledger.reduce((a, e) => Math.max(a, e.kg), 0);
  ctx.strokeStyle = 'rgba(160,225,235,0.3)';
  ctx.beginPath(); ctx.moveTo(x + 16, y + h - 86); ctx.lineTo(x + w - 16, y + h - 86); ctx.stroke();
  text(ctx, `Today: ${state.ledger.length} fish · ${totalKg.toFixed(1)} kg`, x + 18, y + h - 62, 16, '#eaf7fa', 'left', 800);
  text(ctx, `Best ${best.toFixed(1)} kg`, x + w - 18, y + h - 62, 14, '#9fc9d6', 'right', 700);
  text(ctx, `DAY'S WORTH  ${totalValue} coins`, x + 18, y + h - 30, 19, '#ffe95c', 'left', 900);
  return { x, y, w, h };
}

export function drawShop(ctx, state) {
  const x = VIEW.w - 640, y = 66, w = 624, h = 470;
  panel(ctx, x, y, w, h, 16);
  text(ctx, 'DOCK SHOP', x + 22, y + 30, 23, '#ffe9a8', 'left', 900);
  text(ctx, `${state.coins} coins`, x + w - 22, y + 30, 19, '#ffe95c', 'right', 900);
  text(ctx, 'Gear changes the cast, the line and what bites. Click a row or press its number.',
    x + 22, y + 58, 13.5, '#9fc9d6', 'left', 600);
  const buttons = [];
  GEAR.forEach((gear, gi) => {
    const gy = y + 92 + gi * 108;
    const tier = state.gear[gear.id];
    text(ctx, gear.name.toUpperCase(), x + 22, gy + 12, 15, '#7ad4ff', 'left', 900);
    gear.tiers.forEach((tdef, ti) => {
      const tx = x + 22 + ti * 148;
      const owned = ti <= tier;
      const next = ti === tier + 1;
      const afford = state.coins >= tdef.price;
      ctx.beginPath(); ctx.roundRect(tx, gy + 28, 140, 66, 10);
      ctx.fillStyle = owned ? 'rgba(46,143,134,0.55)'
        : next && afford ? 'rgba(242,193,78,0.28)' : 'rgba(20,50,66,0.8)';
      ctx.fill();
      ctx.strokeStyle = next ? '#f2c14e' : 'rgba(160,225,235,0.3)';
      ctx.lineWidth = next ? 2.2 : 1.2;
      ctx.stroke();
      text(ctx, tdef.name, tx + 70, gy + 46, 13.5, '#eaf7fa', 'center', 800);
      text(ctx, tdef.note, tx + 70, gy + 64, 10.5, '#9fc9d6', 'center', 600);
      text(ctx, owned ? (ti === tier ? 'EQUIPPED' : 'owned')
        : `${tdef.price} coins`, tx + 70, gy + 82, 13,
        owned ? '#7ae7b0' : afford ? '#ffe95c' : '#e88a7a', 'center', 900);
      if (next) buttons.push({ x: tx, y: gy + 28, w: 140, h: 66, gear: gear.id, tier: ti, price: tdef.price });
    });
  });
  // spot unlocks live in the shop too
  const sy = y + 92 + 3 * 108;
  text(ctx, 'WATERS', x + 22, sy + 2, 15, '#7ad4ff', 'left', 900);
  SPOTS.forEach((spot, i) => {
    const tx = x + 22 + i * 198;
    ctx.beginPath(); ctx.roundRect(tx, sy + 16, 188, 40, 10);
    ctx.fillStyle = state.unlocked[i] ? 'rgba(46,143,134,0.45)' : 'rgba(242,193,78,0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,225,235,0.35)'; ctx.stroke();
    text(ctx, state.unlocked[i] ? `✓ ${spot.name}` : `${spot.name} · ${spot.unlock}c`,
      tx + 94, sy + 36, 14, '#eaf7fa', 'center', 800);
    if (!state.unlocked[i]) buttons.push({ x: tx, y: sy + 16, w: 188, h: 40, spot: i, price: spot.unlock });
  });
  return buttons;
}

export function drawTension(ctx, fight) {
  const x = 430, y = VIEW.h - 64, w = 420, h = 22;
  panel(ctx, x - 16, y - 40, w + 32, 86, 12);
  text(ctx, 'LINE TENSION', x, y - 20, 13, '#9fc9d6', 'left', 900);
  text(ctx, fight.surgeDir !== 0
    ? (fight.surgeDir < 0 ? 'SURGE left — lean D ▶' : '◀ SURGE right — lean A')
    : 'hold SPACE to reel · ease off in the red', x + w, y - 20, 14,
    fight.surgeDir !== 0 ? '#ffb35c' : '#d9f2f8', 'right', 800);
  // zones: slack / sweet / danger
  const zones = [[0, 0.25, '#3d7ea6'], [0.25, 0.78, '#3fae7a'], [0.78, 1, '#e4572e']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color; ctx.globalAlpha = 0.75;
    ctx.fillRect(x + a * w, y, (b - a) * w, h);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.4;
  ctx.strokeRect(x, y, w, h);
  const mx = x + Math.min(1, fight.tension) * w;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx, y - 7); ctx.lineTo(mx - 7, y - 16); ctx.lineTo(mx + 7, y - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 2, y, 4, h);
  // fish stamina + distance
  text(ctx, `fish stamina`, x, y + h + 16, 12, '#9fc9d6', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 96, y + h + 10, 150, 10);
  ctx.fillStyle = '#7ad4ff'; ctx.fillRect(x + 96, y + h + 10, 150 * fight.stamina, 10);
  text(ctx, `${Math.max(0, fight.distance).toFixed(1)} m`, x + w, y + h + 16, 14, '#eaf7fa', 'right', 800);
}

export function drawCatchCard(ctx, entry, t, isRecord) {
  const w = 460, h = 252;
  const x = (VIEW.w - w) / 2 - 140, y = 120;
  const pop = Math.min(1, entry.age * 3);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(0.85 + pop * 0.15, 0.85 + pop * 0.15);
  ctx.translate(-w / 2, -h / 2);
  panel(ctx, 0, 0, w, h, 18);
  ctx.strokeStyle = RARITY_COLOR[entry.species.rarity]; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(0, 0, w, h, 18); ctx.stroke();
  text(ctx, isRecord ? '★ NEW RECORD ★' : 'CAUGHT!', w / 2, 32, 26, '#ffe9a8', 'center', 900);
  drawFish(ctx, entry.species, w / 2, 112, Math.min(280, 120 + entry.kg * 7), 1, t, { wagSpeed: 7 });
  text(ctx, entry.species.name, w / 2, 176, 27, '#ffffff', 'center', 900);
  text(ctx, `${entry.kg.toFixed(1)} kg · ${entry.species.rarity} · +${entry.value} coins`,
    w / 2, 206, 18, RARITY_COLOR[entry.species.rarity], 'center', 800);
  text(ctx, 'counted in the day ledger →', w / 2, 232, 13.5, '#9fc9d6', 'center', 600);
  ctx.restore();
}

export function drawPrompt(ctx, lines, y = VIEW.h - 44) {
  const w = Math.max(...lines.map((l) => l.length)) * 9.4 + 44;
  panel(ctx, (VIEW.w - w) / 2 - 130, y - 24, w, 48, 12);
  lines.forEach((line, i) => {
    text(ctx, line, (VIEW.w) / 2 - 130, y + (i - (lines.length - 1) / 2) * 21, 17.5, '#eaf7fa', 'center', 800);
  });
}

export function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(4,24,36,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'TIDELEDGER', VIEW.w / 2, 150, 84, '#ffe9a8', 'center', 900);
  text(ctx, 'three waters · one day · every fish counted', VIEW.w / 2, 202, 24, '#d9f2f8', 'center', 700);
  const lines = [
    'Aim with the mouse — hold SPACE to charge, release to cast',
    'Watch the bobber: press SPACE the instant it plunges',
    'Fight: hold SPACE to reel, lean A / D against the surge',
    'Keep tension in the green. Land fish, fill the ledger,',
    'spend coins in the dock shop (B), unlock new waters (1·2·3)',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW.w / 2, 268 + i * 34, 20, '#eaf7fa', 'center', 700));
  const pulse = 0.75 + 0.25 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  text(ctx, '▶  CLICK or press SPACE to start Day 1', VIEW.w / 2, 478, 27, '#ffe95c', 'center', 900);
  ctx.globalAlpha = 1;
  text(ctx, 'Species bite at their own hours — dawn and dusk are worth fishing.',
    VIEW.w / 2, 524, 16, '#9fc9d6', 'center', 600);
}

export function drawDaySummary(ctx, state) {
  ctx.fillStyle = 'rgba(4,24,36,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 560, h = 430, x = (VIEW.w - w) / 2, y = 120;
  panel(ctx, x, y, w, h, 18);
  text(ctx, `DAY ${state.day} — LEDGER CLOSED`, x + w / 2, y + 44, 30, '#ffe9a8', 'center', 900);
  const totalKg = state.ledger.reduce((a, e) => a + e.kg, 0);
  const totalValue = state.ledger.reduce((a, e) => a + e.value, 0);
  const best = state.ledger.reduce((a, e) => (e.kg > (a?.kg || 0) ? e : a), null);
  text(ctx, `${state.ledger.length} fish · ${totalKg.toFixed(1)} kg · worth ${totalValue} coins`,
    x + w / 2, y + 92, 21, '#eaf7fa', 'center', 800);
  if (best) {
    drawFish(ctx, best.species, x + w / 2, y + 168, 220, 1, 0, { wagSpeed: 2 });
    text(ctx, `Best of the day: ${best.species.name}, ${best.kg.toFixed(1)} kg`,
      x + w / 2, y + 232, 19, RARITY_COLOR[best.species.rarity], 'center', 800);
  }
  const goal = state.dayGoal;
  text(ctx, totalValue >= goal
    ? `✓ Day goal ${goal} coins — beaten by ${totalValue - goal}!`
    : `Day goal was ${goal} coins — short by ${goal - totalValue}.`,
    x + w / 2, y + 278, 18, totalValue >= goal ? '#7ae7b0' : '#ffb35c', 'center', 800);
  text(ctx, `Coins in purse: ${state.coins} · press B for the shop`, x + w / 2, y + 316, 16, '#9fc9d6', 'center', 700);
  text(ctx, '▶  SPACE — start the next day at 06:00', x + w / 2, y + 372, 22, '#ffe95c', 'center', 900);
}
