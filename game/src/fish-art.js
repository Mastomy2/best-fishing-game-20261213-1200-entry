// Procedural fish: each species gets its own body plan, markings and fins,
// so a catch reads as its species at a glance, even shrunk in a screenshot.

function bodyPath(ctx, len, shape) {
  const h = { slim: 0.30, deep: 0.52, round: 0.46, cat: 0.38, eel: 0.20 }[shape] * len;
  ctx.beginPath();
  if (shape === 'eel') {
    ctx.moveTo(-len * 0.62, 0);
    ctx.bezierCurveTo(-len * 0.25, -h, len * 0.25, -h * 0.8, len * 0.5, 0);
    ctx.bezierCurveTo(len * 0.25, h * 0.8, -len * 0.25, h, -len * 0.62, 0);
  } else {
    ctx.moveTo(-len * 0.5, 0);
    ctx.bezierCurveTo(-len * 0.28, -h, len * 0.22, -h * 0.92, len * 0.5, -h * 0.08);
    ctx.bezierCurveTo(len * 0.52, h * 0.25, len * 0.2, h * 0.95, -len * 0.25, h * 0.9);
    ctx.bezierCurveTo(-len * 0.42, h * 0.6, -len * 0.5, h * 0.3, -len * 0.5, 0);
  }
  ctx.closePath();
  return h;
}

function tailAndFins(ctx, len, h, species, wag) {
  ctx.fillStyle = species.fin;
  // forked tail, wagging with the swim cycle
  ctx.beginPath();
  const tx = -len * 0.48, spread = h * (species.shape === 'eel' ? 0.45 : 0.82);
  ctx.moveTo(tx, 0);
  ctx.lineTo(tx - len * 0.24, -spread + wag * 6);
  ctx.lineTo(tx - len * 0.20, wag * 3);
  ctx.lineTo(tx - len * 0.24, spread + wag * 6);
  ctx.closePath(); ctx.fill();
  // dorsal fin (a sail on deep-bodied fish)
  ctx.beginPath();
  const sail = species.shape === 'deep' ? 1.5 : 0.8;
  ctx.moveTo(-len * 0.18, -h * 0.82);
  ctx.quadraticCurveTo(len * 0.02, -h * (0.82 + sail * 0.55), len * 0.24, -h * 0.78);
  ctx.quadraticCurveTo(0, -h * 0.95, -len * 0.18, -h * 0.82);
  ctx.fill();
  // pectoral fin
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(len * 0.16, h * 0.42, len * 0.13, h * 0.30, 0.7 + wag * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function markings(ctx, len, h, species, t) {
  ctx.save();
  bodyPath(ctx, len, species.shape);
  ctx.clip();
  if (species.pattern === 'stripe') {
    ctx.fillStyle = species.fin; ctx.globalAlpha = 0.75;
    ctx.fillRect(-len * 0.55, -h * 0.16, len * 1.1, h * 0.32);
    ctx.globalAlpha = 0.4; ctx.fillRect(-len * 0.55, h * 0.34, len * 1.1, h * 0.14);
  } else if (species.pattern === 'bars') {
    ctx.fillStyle = species.fin; ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.4 + i * len * 0.19, -h, len * 0.07, h * 2);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = species.fin; ctx.globalAlpha = 0.6;
    for (let i = 0; i < 14; i++) {
      const x = -len * 0.42 + ((i * 37) % 80) / 80 * len * 0.85;
      const y = -h * 0.7 + ((i * 53) % 70) / 70 * h * 1.4;
      ctx.beginPath(); ctx.arc(x, y, len * 0.035, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = species.fin; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.6;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      ctx.beginPath();
      ctx.arc(-len * 0.4 + c * len * 0.13 + (r % 2) * 6, -h * 0.6 + r * h * 0.4, len * 0.07, 0, Math.PI);
      ctx.stroke();
    }
  } else if (species.pattern === 'glow') {
    for (let i = 0; i < 7; i++) {
      const x = -len * 0.4 + i * len * 0.14;
      const pulse = 0.65 + 0.35 * Math.sin(t * 3 + i);
      ctx.fillStyle = '#aef7ff'; ctx.globalAlpha = pulse;
      ctx.shadowColor = '#7ae7ff'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(x, h * 0.25, len * 0.032, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  } else if (species.pattern === 'prism') {
    const hues = ['#ff5c8a', '#ffb35c', '#ffe95c', '#3dd4a8', '#2f9be8', '#b45fe8'];
    hues.forEach((c, i) => {
      ctx.fillStyle = c; ctx.globalAlpha = 0.5;
      ctx.fillRect(-len * 0.55, -h + i * (h * 2 / hues.length), len * 1.1, h * 2 / hues.length);
    });
  } else if (species.pattern === 'crown') {
    ctx.fillStyle = '#e8b13d'; ctx.globalAlpha = 0.9;
    for (let i = 0; i < 4; i++) {
      const x = len * 0.08 + i * len * 0.1;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.9); ctx.lineTo(x + len * 0.045, -h * 1.35); ctx.lineTo(x + len * 0.09, -h * 0.9);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 0.45; ctx.fillStyle = species.fin;
    ctx.fillRect(-len * 0.55, -h * 0.1, len * 1.1, h * 0.2);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// Draw one fish centred at (x,y), facing `dir` (+1 right, -1 left).
export function drawFish(ctx, species, x, y, len, dir, t, opts = {}) {
  const wag = Math.sin(t * (opts.wagSpeed || 6) + (opts.phase || 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate((opts.tilt || 0) * dir);
  if (opts.shadow) { ctx.globalAlpha = 0.35; ctx.fillStyle = '#04202e'; }
  const h = { slim: 0.30, deep: 0.52, round: 0.46, cat: 0.38, eel: 0.20 }[species.shape] * len;
  tailAndFins(ctx, len, h, species, wag);
  // body: back colour over a pale belly
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.55, species.body);
  grad.addColorStop(1, species.belly);
  bodyPath(ctx, len, species.shape);
  ctx.fillStyle = opts.shadow ? '#04202e' : grad;
  ctx.fill();
  if (!opts.shadow) markings(ctx, len, h, species, t);
  // gill curve + eye + mouth (the hook point)
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = Math.max(1.4, len * 0.014);
  ctx.beginPath(); ctx.arc(len * 0.30, 0, h * 0.72, -1.1, 1.1); ctx.stroke();
  if (species.shape === 'cat') { // whiskers
    ctx.strokeStyle = species.belly; ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.46, h * 0.18 * s);
      ctx.quadraticCurveTo(len * 0.72, h * 0.4 * s, len * 0.86, h * 0.15 * s); ctx.stroke();
    }
  }
  const eyeR = Math.max(2, len * 0.032);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.28, eyeR * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.28, eyeR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.40, -h * 0.36, eyeR * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = Math.max(1.4, len * 0.016);
  ctx.beginPath(); ctx.arc(len * 0.47, h * 0.12, len * 0.05, 0.4, 2.4); ctx.stroke();
  ctx.restore();
  return { mouthX: x + dir * len * 0.5, mouthY: y + h * 0.1 };
}

export function fishLengthPx(species, kg) {
  const t = (kg - species.kg[0]) / Math.max(0.1, species.kg[1] - species.kg[0]);
  return 74 + t * 150 + species.fight * 26;
}
