// All drawing: the dawn-to-dusk sky, the cross-section water with its
// spots, the pier and angler, every species' silhouette, the line and its
// tension, and the interface that stays up on the pier rail and out of the
// water. The canvas is a fixed 1280x720 stage scaled to the window.

import { paletteAt, clockLabel, dayPhase, depthLabel, SPOTS } from './water.js';
import { speciesById } from './species.js';
import { UPGRADES, unsoldValue, dayWorth, dayWeight } from './shop.js';
import { tensionZone } from './tension.js';

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 302;
export const FLOOR_Y = 668;
export const ROD_TIP = { x: 362, y: 146 };

const INK = '#17303e';
const PAPER = '#fdf6e3';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function label(ctx, text, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// ---- one fish, drawn from its species parameters -------------------------
export function drawFish(ctx, species, x, y, size, dir, flap, alpha = 1) {
  const len = size * species.length;
  const hgt = size * species.girth;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const wig = Math.sin(flap) * hgt * 0.16;

  // Tail first, behind the body.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const tx = -len * 0.5;
  if (species.tail === 'fork') {
    ctx.moveTo(tx + 4, 0);
    ctx.lineTo(tx - len * 0.30, -hgt * 0.85 + wig);
    ctx.lineTo(tx - len * 0.16, wig * 0.4);
    ctx.lineTo(tx - len * 0.30, hgt * 0.85 + wig);
  } else if (species.tail === 'fan') {
    ctx.moveTo(tx + 4, 0);
    ctx.quadraticCurveTo(tx - len * 0.34, -hgt * 0.9 + wig, tx - len * 0.30, wig);
    ctx.quadraticCurveTo(tx - len * 0.34, hgt * 0.9 + wig, tx + 4, 0);
  } else if (species.tail === 'point') {
    ctx.moveTo(tx + 6, -hgt * 0.4);
    ctx.quadraticCurveTo(tx - len * 0.36, wig, tx + 6, hgt * 0.4);
  } else if (species.tail === 'square') {
    ctx.moveTo(tx + 4, -hgt * 0.35);
    ctx.lineTo(tx - len * 0.24, -hgt * 0.7 + wig);
    ctx.lineTo(tx - len * 0.24, hgt * 0.7 + wig);
    ctx.lineTo(tx + 4, hgt * 0.35);
  } else {
    ctx.moveTo(tx + 4, 0);
    ctx.quadraticCurveTo(tx - len * 0.30, -hgt * 0.75 + wig, tx - len * 0.26, wig);
    ctx.quadraticCurveTo(tx - len * 0.30, hgt * 0.75 + wig, tx + 4, 0);
  }
  ctx.closePath();
  ctx.fill();

  // Body: a tapered lens, nose to the right.
  const bodyPath = new Path2D();
  bodyPath.moveTo(len * 0.52, 0);
  bodyPath.bezierCurveTo(len * 0.30, -hgt * 0.95, -len * 0.28, -hgt * 0.8, -len * 0.5, -hgt * 0.12);
  bodyPath.bezierCurveTo(-len * 0.30, hgt * 0.72, len * 0.28, hgt * 0.92, len * 0.52, 0);
  bodyPath.closePath();
  const grad = ctx.createLinearGradient(0, -hgt, 0, hgt);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.fill(bodyPath);

  // Markings, clipped to the body so they never spill into the water.
  ctx.save();
  ctx.clip(bodyPath);
  ctx.fillStyle = species.markColor;
  ctx.strokeStyle = species.markColor;
  if (species.mark === 'bars') {
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.34 + i * len * 0.17, -hgt, len * 0.07, hgt * 2);
  } else if (species.mark === 'stripe') {
    ctx.globalAlpha = alpha * 0.75;
    ctx.fillRect(-len * 0.5, -hgt * 0.16, len, hgt * 0.3);
  } else if (species.mark === 'spots' || species.mark === 'mottle') {
    for (let i = 0; i < 14; i++) {
      const sx = -len * 0.42 + seeded(i * 3 + len) * len * 0.8;
      const sy = -hgt * 0.6 + seeded(i * 7 + len) * hgt * 1.1;
      ctx.beginPath();
      ctx.arc(sx, sy, hgt * (0.10 + seeded(i) * 0.12), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.mark === 'waves') {
    ctx.lineWidth = Math.max(2, hgt * 0.14);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      for (let px = -len * 0.45; px < len * 0.4; px += 6) {
        const py = -hgt * 0.55 + i * hgt * 0.34 + Math.sin(px * 0.09 + i) * hgt * 0.1;
        if (px === -len * 0.45) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (species.mark === 'flame') {
    for (let i = 0; i < 5; i++) {
      const fx = -len * 0.36 + i * len * 0.16;
      ctx.beginPath();
      ctx.moveTo(fx, hgt * 0.5);
      ctx.quadraticCurveTo(fx + len * 0.05, -hgt * 0.5, fx + len * 0.11, hgt * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (species.mark === 'glowline') {
    ctx.lineWidth = Math.max(2, hgt * 0.22);
    ctx.shadowColor = species.markColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(-len * 0.48, 0);
    ctx.quadraticCurveTo(0, -hgt * 0.25, len * 0.42, 0);
    ctx.stroke();
  } else if (species.mark === 'crown') {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const cx = len * 0.05 + i * len * 0.09;
      ctx.moveTo(cx, -hgt * 0.55);
      ctx.lineTo(cx + len * 0.045, -hgt * 1.0);
      ctx.lineTo(cx + len * 0.09, -hgt * 0.55);
    }
    ctx.fill();
    ctx.fillRect(-len * 0.5, -hgt * 0.1, len * 0.95, hgt * 0.18);
  }
  ctx.restore();

  // Dorsal and pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.05, -hgt * 0.72);
  ctx.quadraticCurveTo(len * 0.12, -hgt * 1.12, len * 0.30, -hgt * 0.62);
  ctx.quadraticCurveTo(len * 0.10, -hgt * 0.5, -len * 0.05, -hgt * 0.72);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(len * 0.16, hgt * 0.34, len * 0.09, hgt * 0.2, 0.7 + Math.sin(flap * 1.4) * 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Gill curve, eye, mouth.
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1.5, hgt * 0.07);
  ctx.beginPath();
  ctx.arc(len * 0.30, 0, hgt * 0.5, -1.0, 1.0);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(len * 0.38, -hgt * 0.26, Math.max(2.4, hgt * 0.13), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(len * 0.40, -hgt * 0.26, Math.max(1.4, hgt * 0.075), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.beginPath();
  ctx.arc(len * 0.50, hgt * 0.10, hgt * 0.16, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

// ---- sky, water, pier ------------------------------------------------------
function drawSky(ctx, view) {
  const pal = paletteAt(view.hour);
  const grad = ctx.createLinearGradient(0, 52, 0, SURFACE_Y);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.62, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 52, W, SURFACE_Y - 52);

  // Sun with a soft halo, travelling across the day.
  const sx = pal.sunX * W;
  const sy = 52 + pal.sunY * (SURFACE_Y - 52) + 46;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 86);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.25, pal.low);
  halo.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sx, sy, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sx, sy, 27, 0, Math.PI * 2);
  ctx.fill();

  // Distant headland and a lighthouse on the right horizon.
  ctx.fillStyle = 'rgba(38,66,88,0.55)';
  ctx.beginPath();
  ctx.moveTo(760, SURFACE_Y);
  ctx.quadraticCurveTo(950, 196, 1120, 252);
  ctx.quadraticCurveTo(1210, 276, W, 268);
  ctx.lineTo(W, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2ede0';
  ctx.fillRect(1158, 196, 20, 66);
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(1158, 212, 20, 12);
  ctx.fillRect(1158, 238, 20, 12);
  ctx.fillStyle = '#33414e';
  ctx.beginPath();
  ctx.moveTo(1152, 196);
  ctx.lineTo(1168, 178);
  ctx.lineTo(1184, 196);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a0';
  ctx.beginPath();
  ctx.arc(1168, 190, 5, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drift slowly; birds cross at dawn and dusk.
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 6; i++) {
    const cx = ((seeded(i * 13) * 1400 + view.time * (4 + i)) % 1450) - 90;
    const cy = 92 + seeded(i * 29) * 110;
    const s = 0.7 + seeded(i * 7) * 0.9;
    ctx.globalAlpha = 0.75;
    for (const [ox, oy, r] of [[0, 0, 30], [34, 6, 24], [-34, 8, 22], [8, -12, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + ox * s, cy + oy * s, r * s * 1.5, r * s * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(30,50,66,0.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = ((view.time * 26 + i * 230) % 1500) - 110;
    const by = 104 + i * 22 + Math.sin(view.time * 2 + i) * 5;
    const flap = Math.sin(view.time * 9 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, view) {
  const spot = view.spot;
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, spot.shallow);
  grad.addColorStop(0.45, spot.deep);
  grad.addColorStop(1, spot.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Light rays slanting down from the surface.
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#fffbe8';
  for (let i = 0; i < 7; i++) {
    const rx = 180 + i * 165 + Math.sin(view.time * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y);
    ctx.lineTo(rx + 52, SURFACE_Y);
    ctx.lineTo(rx + 150, FLOOR_Y);
    ctx.lineTo(rx + 40, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // The floor: sand, rocks, shells, and the trench drop-off on the right.
  ctx.fillStyle = spot.floor;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y + 14);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, FLOOR_Y + Math.sin(x * 0.008) * 12);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < spot.rocks; i++) {
    const rx = 90 + seeded(i * 17 + spot.id.length) * 1120;
    const rs = 26 + seeded(i * 31) * 54;
    ctx.fillStyle = i % 2 ? '#5d6b74' : '#6e7d84';
    ctx.beginPath();
    ctx.ellipse(rx, FLOOR_Y + 22, rs, rs * 0.52, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(rx - rs * 0.3, FLOOR_Y + 8, rs * 0.45, rs * 0.2, -0.3, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Kelp fronds swaying, denser at the Kelp Bed.
  const fronds = Math.round(4 + spot.kelp * 16);
  for (let i = 0; i < fronds; i++) {
    const kx = 340 + seeded(i * 41) * 900;
    const kh = 120 + seeded(i * 53) * 210;
    const sway = Math.sin(view.time * 0.9 + i * 1.7) * 16;
    ctx.strokeStyle = i % 3 ? 'rgba(24,110,72,0.85)' : 'rgba(46,150,92,0.85)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, FLOOR_Y + 18);
    ctx.bezierCurveTo(kx + sway, FLOOR_Y - kh * 0.4, kx - sway, FLOOR_Y - kh * 0.75, kx + sway * 1.4, FLOOR_Y - kh);
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,180,110,0.8)';
    for (let j = 1; j <= 3; j++) {
      const ly = FLOOR_Y + 18 - (kh * j) / 3.4;
      ctx.beginPath();
      ctx.ellipse(kx + sway * (j / 3) + (j % 2 ? 13 : -13), ly, 15, 6, j % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ambient fish going about their business, plus rising bubbles.
  for (const a of view.ambient) {
    drawFish(ctx, speciesById(a.speciesId), a.x, a.y, a.size, a.dir, view.time * 7 + a.phase, 0.55);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const bx = seeded(i * 61) * W;
    const by = H - ((view.time * (14 + seeded(i) * 22) + i * 97) % (H - SURFACE_Y));
    ctx.beginPath();
    ctx.arc(bx + Math.sin(view.time * 2 + i) * 4, by, 1.6 + seeded(i * 3) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Surface: a bright skin with moving wavelets and sun glitter.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, SURFACE_Y - 3, W, 5);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const wx = ((seeded(i * 71) * 1400 + view.time * (18 + i % 5 * 6)) % 1400) - 60;
    const wy = SURFACE_Y + 6 + (i % 4) * 9;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 16, wy - 4, wx + 34, wy);
    ctx.stroke();
  }
}

function drawPierAndAngler(ctx, view) {
  // Pilings and deck on the left; the interface lives up here, not in the water.
  ctx.fillStyle = '#5d4630';
  for (const px of [36, 128, 220, 306]) ctx.fillRect(px, SURFACE_Y - 6, 17, 250);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const px of [36, 128, 220, 306]) ctx.fillRect(px + 11, SURFACE_Y - 6, 6, 250);
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(0, 276, 348, 20);
  ctx.fillStyle = '#a07a50';
  for (let x = 4; x < 348; x += 44) ctx.fillRect(x, 276, 38, 6);
  ctx.strokeStyle = 'rgba(60,40,22,0.5)';
  ctx.lineWidth = 2;
  for (let x = 42; x < 348; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 276);
    ctx.lineTo(x, 296);
    ctx.stroke();
  }
  // Rail posts and rope behind the angler.
  ctx.fillStyle = '#6e5236';
  for (const px of [18, 96, 174]) ctx.fillRect(px, 218, 9, 60);
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, 226);
  ctx.quadraticCurveTo(60, 240, 100, 226);
  ctx.quadraticCurveTo(140, 240, 178, 226);
  ctx.stroke();

  // Creel bucket with the day's catch tails showing, tackle box, lantern.
  ctx.fillStyle = '#b5452f';
  ctx.beginPath();
  ctx.moveTo(52, 238);
  ctx.lineTo(112, 238);
  ctx.lineTo(104, 278);
  ctx.lineTo(60, 278);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8f3524';
  ctx.fillRect(48, 232, 68, 10);
  const tails = Math.min(4, view.ledger.catches.filter((c) => !c.sold).length);
  for (let i = 0; i < tails; i++) {
    const sp = speciesById(view.ledger.catches[i].speciesId);
    drawFish(ctx, sp, 66 + i * 13, 230 - (i % 2) * 7, 34, i % 2 ? -1 : 1, view.time * 6 + i * 2);
  }
  ctx.fillStyle = '#2e6b6b';
  roundRect(ctx, 128, 248, 58, 30, 5);
  ctx.fill();
  ctx.fillStyle = '#e8b23a';
  ctx.fillRect(148, 240, 18, 10);
  ctx.strokeStyle = '#33414e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30, 218);
  ctx.lineTo(30, 196);
  ctx.stroke();
  ctx.fillStyle = '#ffd95e';
  ctx.shadowColor = '#ffd95e';
  ctx.shadowBlur = view.hour < 8 || view.hour > 16.5 ? 22 : 0;
  roundRect(ctx, 20, 196, 20, 24, 4);
  ctx.fill();
  ctx.shadowBlur = 0;

  // The angler: oilskin coat, hat, and a rod that bends with the tension.
  const ax = 238;
  const ay = 276;
  const lean = view.lean ?? 0;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(lean);
  ctx.fillStyle = '#33414e'; // boots and legs
  ctx.fillRect(-14, -34, 11, 34);
  ctx.fillRect(4, -34, 11, 34);
  ctx.fillRect(-18, -6, 17, 7);
  ctx.fillRect(3, -6, 18, 7);
  ctx.fillStyle = '#e07840'; // oilskin coat
  ctx.beginPath();
  ctx.moveTo(-17, -32);
  ctx.quadraticCurveTo(-20, -86, -8, -104);
  ctx.lineTo(14, -104);
  ctx.quadraticCurveTo(22, -70, 18, -32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c95f2c';
  ctx.fillRect(-17, -58, 36, 7);
  ctx.fillStyle = '#f2c094'; // head
  ctx.beginPath();
  ctx.arc(3, -118, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e6b6b'; // sou'wester hat
  ctx.beginPath();
  ctx.ellipse(3, -128, 24, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(3, -129, 14, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(11, -118, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#e07840';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -96);
  ctx.lineTo(38, -78);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, -88);
  ctx.lineTo(30, -66);
  ctx.stroke();
  ctx.fillStyle = '#f2c094';
  ctx.beginPath();
  ctx.arc(39, -77, 6, 0, Math.PI * 2);
  ctx.arc(31, -65, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rod: a tapered curve from the grip to ROD_TIP, bowing under load.
  const bend = (view.tension ?? 0) * 46 + (view.castSwing ?? 0) * 30;
  const grip = { x: ax + 36, y: ay - 74 };
  const mid = { x: (grip.x + ROD_TIP.x) / 2 + 8, y: (grip.y + ROD_TIP.y) / 2 + bend * 0.55 };
  const tip = { x: ROD_TIP.x, y: ROD_TIP.y + bend };
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 14, grip.y + 12);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#7a5a36';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(grip.x + 16, grip.y - 16);
  ctx.quadraticCurveTo(mid.x + 4, mid.y - 2, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(grip.x + 2, grip.y + 8, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33414e';
  ctx.beginPath();
  ctx.arc(grip.x + 2, grip.y + 8, 4, 0, Math.PI * 2);
  ctx.fill();
  view.rodTipNow = tip;
}

// ---- line, float, hooked fish, splashes ------------------------------------
function lineColor(tension) {
  if (tension > 0.92) return '#e83a2a';
  if (tension > 0.72) return '#f08a2a';
  if (tension > 0.45) return '#f5d76e';
  return 'rgba(240,248,252,0.92)';
}

function drawLineAndFloat(ctx, view) {
  const tip = view.rodTipNow ?? ROD_TIP;
  const tension = view.tension ?? 0;
  if (view.mode === 'aim' || view.mode === 'charge') {
    // A short dangling line with the bait, ready to throw.
    const sway = Math.sin(view.time * 2.2) * 7;
    ctx.strokeStyle = lineColor(0.1);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 16 + sway, tip.y + 44, tip.x + 10 + sway, tip.y + 78);
    ctx.stroke();
    drawBobber(ctx, tip.x + 10 + sway, tip.y + 84, 0);
    return;
  }
  if (!view.floatPos) return;
  const f = view.floatPos;
  const shake = tension > 0.8 ? Math.sin(view.time * 46) * 2.2 : 0;
  const sag = Math.max(2, 64 * (1 - Math.min(1, tension * 1.5)));
  ctx.strokeStyle = lineColor(tension);
  ctx.lineWidth = tension > 0.85 ? 3 : 2.2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + f.x) / 2, Math.max(tip.y, f.y) + sag, f.x + shake, f.y);
  ctx.stroke();

  if (view.mode === 'wait' || view.mode === 'bite') {
    drawBobber(ctx, f.x, f.y, view.bobberDip ?? 0);
    // The bait hangs at the chosen depth under the float.
    const baitY = SURFACE_Y + view.depth * (FLOOR_Y - SURFACE_Y);
    ctx.strokeStyle = 'rgba(240,248,252,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y + 6);
    ctx.lineTo(f.x + Math.sin(view.time * 1.6) * 5, baitY);
    ctx.stroke();
    ctx.fillStyle = view.ledger.bait > 0 ? '#f2a0a0' : '#e8dcc0';
    ctx.beginPath();
    ctx.ellipse(f.x + Math.sin(view.time * 1.6) * 5, baitY + 5, 7, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    // Rings spreading from a dipping float: the bite you must read.
    for (const ring of view.rings ?? []) {
      ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - ring.age / ring.life)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(f.x, SURFACE_Y + 3, 12 + ring.age * 62, 4 + ring.age * 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (view.mode === 'bite') {
      const pulse = 1 + Math.sin(view.time * 14) * 0.14;
      ctx.save();
      ctx.translate(f.x + 34, f.y - 52);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#e83a2a';
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      label(ctx, '!', 0, 1, 30, '#fff', 'center', 900);
      ctx.restore();
    }
  }
}

function drawBobber(ctx, x, y, dip) {
  const dy = y + dip * 17;
  ctx.fillStyle = '#e83a2a';
  ctx.beginPath();
  ctx.arc(x, dy, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.arc(x, dy, 10, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(23,48,62,0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, dy, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e83a2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, dy - 9);
  ctx.lineTo(x, dy - 24);
  ctx.stroke();
  ctx.fillStyle = '#ffd95e';
  ctx.beginPath();
  ctx.arc(x, dy - 26, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawHookedFish(ctx, view) {
  if (!view.hooked) return;
  const { species, x, y, size, dir, surging, warn } = view.hooked;
  if (warn > 0) {
    // Telegraph: the fish turns broadside and the water shivers.
    ctx.strokeStyle = `rgba(255,217,94,${0.5 + warn * 0.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, size * 0.95, size * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    label(ctx, 'IT TURNS…', x, y - size * 0.78, 19, '#ffd95e', 'center', 900);
  }
  if (surging) label(ctx, 'SURGE — LET GO!', x, y - size * 0.78, 21, '#ff8a70', 'center', 900);
  drawFish(ctx, species, x, y, size, dir, view.time * (surging ? 17 : 10));
  // Hook and leader to the fish's mouth.
  const tip = view.rodTipNow ?? ROD_TIP;
  const mouthX = x + dir * size * species.length * 0.5;
  ctx.strokeStyle = lineColor(view.tension ?? 0);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = Math.max(2, 50 * (1 - Math.min(1, (view.tension ?? 0) * 1.5)));
  ctx.quadraticCurveTo((tip.x + mouthX) / 2, Math.max(tip.y, y) + sag, mouthX, y);
  ctx.stroke();
}

function drawParticles(ctx, view) {
  for (const p of view.particles ?? []) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- interface: top rail, tension bar, depth dial, hint --------------------
function drawHud(ctx, view) {
  ctx.fillStyle = 'rgba(18,38,52,0.94)';
  ctx.fillRect(0, 0, W, 52);
  ctx.fillStyle = '#e07840';
  ctx.fillRect(0, 52, W, 3);
  label(ctx, 'DAWN TIDE ANGLER', 16, 27, 21, PAPER, 'left', 900);
  label(ctx, `Day ${view.ledger.day} · ${clockLabel(view.hour)} ${dayPhase(view.hour)}`, 262, 27, 17.5, '#ffd9a0');

  // Spot tabs (clickable; keys 1/2/3 do the same).
  view.spotTabs = [];
  let tx = 446;
  for (const spot of SPOTS) {
    const active = spot.id === view.spot.id;
    const w = (spot.name.length + 2) * 8.6 + 18;
    ctx.fillStyle = active ? '#e07840' : 'rgba(255,255,255,0.13)';
    roundRect(ctx, tx, 10, w, 33, 8);
    ctx.fill();
    label(ctx, `${spot.key} ${spot.name}`, tx + w / 2, 27, 15, active ? '#fff' : '#cfe3ee', 'center', 800);
    view.spotTabs.push({ id: spot.id, x: tx, y: 10, w, h: 33 });
    tx += w + 7;
  }

  const caught = view.ledger.catches.length;
  label(ctx, `Caught ${caught} · worth ${dayWorth(view.ledger)}c`, 1032, 27, 16.5, '#a8e6c8', 'right', 900);
  label(ctx, `${view.ledger.coins} coins`, 1118, 27, 16.5, '#ffd95e', 'right', 900);
  view.buttons = [
    { id: 'log', text: 'Log (L)', x: 1128, y: 10, w: 66, h: 33 },
    { id: 'shop', text: 'Shop (B)', x: 1200, y: 10, w: 70, h: 33 },
  ];
  for (const b of view.buttons) {
    ctx.fillStyle = view.panel === b.id ? '#2e8b6b' : 'rgba(255,255,255,0.13)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    label(ctx, b.text, b.x + b.w / 2, 27, 15.5, '#fff', 'center', 800);
  }
}

function drawTensionBar(ctx, view) {
  if (view.mode !== 'fight' || !view.fight) return;
  const x = 372;
  const y = 66;
  const w = 452;
  const t = Math.min(1.18, view.fight.tension);
  ctx.fillStyle = 'rgba(18,38,52,0.82)';
  roundRect(ctx, x - 14, y - 12, w + 28, 74, 12);
  ctx.fill();
  label(ctx, `LINE TENSION — ${tensionZone(view.fight.tension).toUpperCase()}`, x, y + 2, 17, PAPER, 'left', 900);
  label(ctx, view.fight.surging > 0 ? 'release!' : 'hold to reel', x + w, y + 2, 16, view.fight.surging > 0 ? '#ff8a70' : '#a8e6c8', 'right', 800);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57b8c9');
  grad.addColorStop(0.45, '#7ac74f');
  grad.addColorStop(0.72, '#f5d76e');
  grad.addColorStop(0.9, '#f08a2a');
  grad.addColorStop(1, '#e83a2a');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y + 16, w, 18, 9);
  ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, x, y + 16, Math.max(18, (t / 1.18) * w), 18, 9);
  ctx.fill();
  // Snap marker and stamina pips.
  const snapX = x + ((view.snapLine ?? 1) / 1.18) * w;
  ctx.fillStyle = '#fff';
  ctx.fillRect(snapX - 1.5, y + 12, 3, 26);
  label(ctx, 'snap', snapX, y + 48, 13, '#ffb0a0', 'center', 800);
  const stam = Math.max(0, view.fight.stamina / view.fight.staminaMax);
  label(ctx, `fish stamina ${'●'.repeat(Math.round(stam * 8))}${'○'.repeat(8 - Math.round(stam * 8))}`, x, y + 48, 14.5, '#cfe3ee', 'left', 700);
}

function drawCastMeters(ctx, view) {
  if (view.mode === 'charge') {
    const x = 390;
    const y = 66;
    ctx.fillStyle = 'rgba(18,38,52,0.82)';
    roundRect(ctx, x - 14, y - 12, 528, 62, 12);
    ctx.fill();
    label(ctx, 'CAST POWER — release to throw', x, y + 2, 17, PAPER, 'left', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, x, y + 16, 500, 18, 9);
    ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + 500, 0);
    grad.addColorStop(0, '#57b8c9');
    grad.addColorStop(0.7, '#7ac74f');
    grad.addColorStop(1, '#f08a2a');
    ctx.fillStyle = grad;
    roundRect(ctx, x, y + 16, Math.max(18, view.castPower * 500), 18, 9);
    ctx.fill();
  }
  if ((view.mode === 'aim' || view.mode === 'charge') && view.panel === 'none') {
    // Depth dial on the right edge of the water.
    const x = 1218;
    const y0 = SURFACE_Y + 26;
    const y1 = FLOOR_Y - 16;
    ctx.fillStyle = 'rgba(18,38,52,0.75)';
    roundRect(ctx, x - 34, y0 - 34, 68, y1 - y0 + 66, 10);
    ctx.fill();
    label(ctx, 'DEPTH', x, y0 - 18, 14, PAPER, 'center', 900);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
    const dy = y0 + view.depth * (y1 - y0);
    ctx.fillStyle = '#ffd95e';
    ctx.beginPath();
    ctx.arc(x, dy, 10, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, depthLabel(view.depth), x, y1 + 20, 13.5, '#ffd9a0', 'center', 800);
    label(ctx, '↑↓', x, y1 + 38, 13, '#cfe3ee', 'center', 700);
  }
}

function drawHint(ctx, view) {
  ctx.fillStyle = 'rgba(18,38,52,0.88)';
  ctx.fillRect(0, H - 38, W, 38);
  label(ctx, view.hint, W / 2, H - 18, 17.5, PAPER, 'center', 700);
  if (view.message) {
    ctx.font = '800 21px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(view.message).width + 44;
    ctx.fillStyle = 'rgba(18,38,52,0.85)';
    roundRect(ctx, W / 2 - w / 2, 128, w, 42, 12);
    ctx.fill();
    label(ctx, view.message, W / 2, 150, 21, '#ffe9b0', 'center', 800);
  }
}

// ---- log & shop panels, catch card, day summary ----------------------------
function panelShell(ctx, title, subtitle) {
  const x = 872;
  const y = 66;
  const w = 392;
  const h = 596;
  ctx.fillStyle = 'rgba(253,246,227,0.97)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a6844';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#2e5a6b';
  roundRect(ctx, x, y, w, 64, 16);
  ctx.fill();
  ctx.fillRect(x, y + 40, w, 24);
  label(ctx, title, x + 22, y + 26, 25, '#fff', 'left', 900);
  label(ctx, subtitle, x + 22, y + 50, 15.5, '#cfe3ee');
  return { x, y: y + 76, w, h: h - 76 };
}

function drawLogPanel(ctx, view) {
  const ledger = view.ledger;
  const p = panelShell(ctx, `Day ${ledger.day} Log`, `${view.spot.name} · ${clockLabel(view.hour)} · ${dayPhase(view.hour)}`);
  let y = p.y + 8;
  label(ctx, `Caught today: ${ledger.catches.length} fish · ${dayWeight(ledger)} kg`, p.x + 22, y + 12, 19, INK, 'left', 900);
  y += 34;
  label(ctx, `Day worth: ${dayWorth(ledger)}c  (unsold ${unsoldValue(ledger)}c)`, p.x + 22, y + 12, 19, '#2e7a4a', 'left', 900);
  y += 40;
  ctx.strokeStyle = 'rgba(138,104,68,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + 22, y);
  ctx.lineTo(p.x + p.w - 22, y);
  ctx.stroke();
  y += 16;
  const rows = ledger.catches.slice(-9);
  if (rows.length === 0) {
    label(ctx, 'Nothing in the creel yet.', p.x + 22, y + 16, 17, '#6b7a84');
    label(ctx, 'Hold SPACE to cast your first line.', p.x + 22, y + 44, 17, '#6b7a84');
    y += 80;
  }
  for (const c of rows) {
    drawFish(ctx, speciesById(c.speciesId), p.x + 52, y + 17, 52, 1, 1.2);
    label(ctx, c.name, p.x + 96, y + 9, 17.5, INK, 'left', 800);
    label(ctx, `${c.at} · ${c.spot}`, p.x + 96, y + 29, 13.5, '#6b7a84');
    label(ctx, `${c.kg} kg · ${c.cm} cm`, p.x + p.w - 22, y + 9, 16, INK, 'right', 700);
    label(ctx, c.sold ? `sold ${c.value}c` : `${c.value}c`, p.x + p.w - 22, y + 29, 15, c.sold ? '#9aa5ad' : '#2e7a4a', 'right', 800);
    y += 46;
  }
  y += 8;
  ctx.strokeStyle = 'rgba(138,104,68,0.5)';
  ctx.beginPath();
  ctx.moveTo(p.x + 22, y);
  ctx.lineTo(p.x + p.w - 22, y);
  ctx.stroke();
  y += 26;
  label(ctx, ledger.bestName ? `Best ever: ${ledger.bestName}, ${ledger.bestKg} kg · bait ${ledger.bait}` : 'Best ever: —', p.x + 22, y, 16.5, INK, 'left', 800);
  y += 38;
  view.panelButtons = [{
    id: 'sell', x: p.x + 22, y: 604, w: p.w - 44, h: 44,
    text: unsoldValue(ledger) > 0 ? `Sell the creel for ${unsoldValue(ledger)}c  (S)` : 'Creel sold — keep fishing',
    enabled: unsoldValue(ledger) > 0,
  }];
  drawPanelButtons(ctx, view);
}

function drawShopPanel(ctx, view) {
  const ledger = view.ledger;
  const p = panelShell(ctx, 'Pier Shop', `Coins ${ledger.coins}c · creel worth ${unsoldValue(ledger)}c unsold`);
  let y = p.y + 6;
  view.panelButtons = [];
  for (const item of UPGRADES) {
    const owned = item.once && ledger.owned[item.id];
    const afford = ledger.coins >= item.price;
    ctx.fillStyle = owned ? 'rgba(46,139,107,0.14)' : 'rgba(255,255,255,0.65)';
    roundRect(ctx, p.x + 18, y, p.w - 36, 92, 12);
    ctx.fill();
    ctx.strokeStyle = owned ? '#2e8b6b' : 'rgba(138,104,68,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    label(ctx, item.name, p.x + 36, y + 24, 20, INK, 'left', 900);
    label(ctx, owned ? 'OWNED' : `${item.price}c`, p.x + p.w - 36, y + 24, 19, owned ? '#2e8b6b' : afford ? '#b57708' : '#b5452f', 'right', 900);
    // Wrap the note by hand into two lines.
    const words = item.note.split(' ');
    let line1 = '';
    let line2 = '';
    for (const word of words) {
      if ((line1 + ' ' + word).length <= 44) line1 = (line1 + ' ' + word).trim();
      else line2 = (line2 + ' ' + word).trim();
    }
    label(ctx, line1, p.x + 36, y + 52, 15.5, '#43565f');
    if (line2) label(ctx, line2, p.x + 36, y + 74, 15.5, '#43565f');
    if (!owned) {
      view.panelButtons.push({ id: `buy:${item.id}`, x: p.x + 18, y, w: p.w - 36, h: 92, text: '', enabled: afford, ghost: true });
    }
    y += 104;
  }
  label(ctx, `Shrimp bait in pocket: ${ledger.bait} · click an item to buy`, p.x + 22, y + 14, 16, INK, 'left', 700);
  y += 34;
  view.panelButtons.push({
    id: 'sell', x: p.x + 22, y, w: p.w - 44, h: 46,
    text: unsoldValue(ledger) > 0 ? `Sell the creel for ${unsoldValue(ledger)}c  (S)` : 'Creel is empty',
    enabled: unsoldValue(ledger) > 0,
  });
  drawPanelButtons(ctx, view);
}

function drawPanelButtons(ctx, view) {
  for (const b of view.panelButtons ?? []) {
    if (b.ghost) continue;
    ctx.fillStyle = b.enabled ? '#2e8b6b' : '#b9c2c8';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    label(ctx, b.text, b.x + b.w / 2, b.y + b.h / 2 + 1, 18, '#fff', 'center', 900);
  }
}

function drawCatchCard(ctx, view) {
  const c = view.lastCatch;
  if (!c) return;
  const x = 392;
  const y = 150;
  const w = 496;
  const h = 300;
  ctx.fillStyle = 'rgba(18,38,52,0.45)';
  ctx.fillRect(0, 55, W, H - 93);
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 4;
  ctx.stroke();
  label(ctx, 'CAUGHT!', x + w / 2, y + 38, 34, '#b57708', 'center', 900);
  const species = speciesById(c.speciesId);
  drawFish(ctx, species, x + w / 2, y + 128, 210, 1, view.time * 9);
  label(ctx, c.name, x + w / 2, y + 196, 30, INK, 'center', 900);
  label(ctx, `${c.kg} kg · ${c.cm} cm · worth ${c.value}c`, x + w / 2, y + 232, 21, '#2e7a4a', 'center', 800);
  label(ctx, `Catch #${view.ledger.catches.length} today · day worth ${dayWorth(view.ledger)}c`, x + w / 2, y + 264, 18, '#43565f', 'center', 700);
}

function drawDayEnd(ctx, view) {
  const ledger = view.ledger;
  const x = 340;
  const y = 118;
  const w = 600;
  const h = 420;
  ctx.fillStyle = 'rgba(18,38,52,0.5)';
  ctx.fillRect(0, 55, W, H - 93);
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#8a6844';
  ctx.lineWidth = 4;
  ctx.stroke();
  label(ctx, `Day ${ledger.day} is done`, x + w / 2, y + 46, 36, INK, 'center', 900);
  label(ctx, 'The light is gone and the pier lantern is lit.', x + w / 2, y + 84, 18, '#6b7a84', 'center');
  const lines = [
    [`Fish caught`, `${ledger.catches.length}`],
    [`Total weight`, `${dayWeight(ledger)} kg`],
    [`Day worth`, `${dayWorth(ledger)}c`],
    [`Sold at the shop`, `${ledger.soldToday}c`],
    [`Still in the creel`, `${unsoldValue(ledger)}c`],
    [`Coins in pocket`, `${ledger.coins}c`],
    [`Best fish ever`, ledger.bestName ? `${ledger.bestName} · ${ledger.bestKg} kg` : '—'],
  ];
  let ly = y + 132;
  for (const [k, v] of lines) {
    label(ctx, k, x + 70, ly, 21, '#43565f');
    label(ctx, v, x + w - 70, ly, 21, INK, 'right', 900);
    ly += 36;
  }
  label(ctx, 'Press ENTER for tomorrow dawn — gear and coins carry over.', x + w / 2, y + h - 34, 17.5, '#2e7a4a', 'center', 800);
}

// ---- the whole frame ---------------------------------------------------------
export function drawScene(ctx, view) {
  drawSky(ctx, view);
  drawWater(ctx, view);
  drawPierAndAngler(ctx, view);
  if (view.mode !== 'fight') drawLineAndFloat(ctx, view);
  drawHookedFish(ctx, view);
  if (view.airFish) {
    const a = view.airFish;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    drawFish(ctx, speciesById(a.speciesId), 0, 0, a.size, 1, view.time * 16);
    ctx.restore();
  }
  drawParticles(ctx, view);
  drawHud(ctx, view);
  drawTensionBar(ctx, view);
  drawCastMeters(ctx, view);
  if (view.panel === 'log') drawLogPanel(ctx, view);
  if (view.panel === 'shop') drawShopPanel(ctx, view);
  if (view.panel === 'catch') drawCatchCard(ctx, view);
  if (view.panel === 'dayend') drawDayEnd(ctx, view);
  drawHint(ctx, view);
}
