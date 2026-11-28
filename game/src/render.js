// Gobble's Great Escape — drawing only: the world's state and the current screen in,
// pixels out. The 960x540 playfield is scaled to fit the window and centred. Every
// sprite is drawn with canvas shapes (a turkey, the farmer, the oven, the carving
// knife, the farm and the kitchen): no image files, no network.

import { ESCAPE_DISTANCE_M, GROUND_Y, LIVES, STAGES, TURKEY, VIEW, stageFor } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const INK = '#3a2415';
const CREAM = '#fff6e3';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function text(value, x, y, size, color, align = 'left', weight = 700) {
    if (!fonts.has(size + weight)) fonts.set(size + weight, `${weight} ${size}px ${FONT}`);
    ctx.font = fonts.get(size + weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(58, 36, 21, 0.82)';
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // ---- scenery -------------------------------------------------------------
  function drawSky(stage, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, stage.sky[0]);
    grad.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Low autumn sun.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(820, 92, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.45)';
    ctx.beginPath();
    ctx.arc(820, 92, 58, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 340 + time * 12) % 1100) - 70;
      const cy = 56 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 6, 38, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rolling hills and a distant farmhouse.
    ctx.fillStyle = '#a8b060';
    ctx.beginPath();
    ctx.moveTo(0, 330);
    ctx.quadraticCurveTo(240, 280, 480, 326);
    ctx.quadraticCurveTo(720, 368, 960, 322);
    ctx.lineTo(960, 470);
    ctx.lineTo(0, 470);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b0492f';
    ctx.fillRect(700, 268, 92, 62);
    ctx.fillStyle = '#7c2f1d';
    ctx.beginPath();
    ctx.moveTo(694, 270);
    ctx.lineTo(746, 232);
    ctx.lineTo(798, 270);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6e3';
    ctx.fillRect(730, 292, 16, 16);
    ctx.fillRect(758, 292, 16, 16);
  }

  function drawGround(stage) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, GROUND_Y, VIEW.width, 14);
    // Tufts of grass and the odd fallen leaf.
    ctx.fillStyle = 'rgba(60, 90, 30, 0.5)';
    for (let i = 0; i < 24; i += 1) {
      const x = (i * 137) % VIEW.width;
      ctx.fillRect(x, GROUND_Y + 4, 3, 8);
      ctx.fillRect(x + 5, GROUND_Y + 2, 3, 10);
    }
    ctx.fillStyle = '#d97b2f';
    for (let i = 0; i < 8; i += 1) {
      const x = (i * 211 + 40) % VIEW.width;
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y + 34 + (i % 3) * 12, 7, 4, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- the turkey ----------------------------------------------------------
  function drawTurkey(x, feetY, time, airborne, ducking, invuln, big = false) {
    const s = big ? 1.9 : 1;
    ctx.save();
    ctx.translate(x, feetY);
    ctx.scale(s, s);
    if (invuln && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.45;
    const bob = airborne ? 0 : Math.sin(time * 14) * 2;
    // Tail fan.
    const tailColors = ['#a0522d', '#d2691e', '#e8a33c', '#b0492f', '#8a5a2b'];
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.fillStyle = tailColors[i];
      ctx.save();
      ctx.translate(-20, -26 + bob);
      ctx.rotate(angle + Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, -22, 9, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#8a5230';
    ctx.beginPath();
    ctx.ellipse(0, -24 + bob, 26, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9713f';
    ctx.beginPath();
    ctx.ellipse(2, -18 + bob, 18, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing: flaps hard in the air, tucks in while running.
    const wingAngle = airborne ? Math.sin(time * 22) * 0.7 - 0.4 : 0.15;
    ctx.fillStyle = '#6e3f22';
    ctx.save();
    ctx.translate(-4, -28 + bob);
    ctx.rotate(wingAngle);
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Head, beak, wattle, eye.
    ctx.fillStyle = '#c9d2e3';
    ctx.beginPath();
    ctx.arc(24, -48 + bob, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.moveTo(32, -50 + bob);
    ctx.lineTo(44, -46 + bob);
    ctx.lineTo(32, -43 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e5534b';
    ctx.beginPath();
    ctx.ellipse(28, -38 + bob, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(27, -51 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Legs: scissor while running, tucked while flying.
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 3;
    const legSwing = airborne ? 6 : Math.sin(time * 14) * 7;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -6);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    ctx.restore();
  }

  // ---- the farmer ----------------------------------------------------------
  function drawFarmer(x, feetY, time, grabbing) {
    ctx.save();
    ctx.translate(x, feetY);
    const bob = grabbing ? 0 : Math.abs(Math.sin(time * 12)) * -4;
    // Legs in blue overalls, pumping as he runs.
    const swing = grabbing ? 0 : Math.sin(time * 12) * 12;
    ctx.strokeStyle = '#2f4d7a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-4, -34 + bob);
    ctx.lineTo(-4 + swing, 0);
    ctx.moveTo(4, -34 + bob);
    ctx.lineTo(4 - swing, 0);
    ctx.stroke();
    // Body: red checked shirt under overalls.
    ctx.fillStyle = '#b0492f';
    ctx.beginPath();
    ctx.ellipse(0, -52 + bob, 20, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f4d7a';
    ctx.fillRect(-14, -58 + bob, 28, 26);
    // Arms reaching forward, pitchfork in hand when he is close.
    ctx.strokeStyle = '#e8b88a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(10, -56 + bob);
    ctx.lineTo(30, -44 + bob);
    ctx.moveTo(8, -48 + bob);
    ctx.lineTo(28, -36 + bob);
    ctx.stroke();
    // Straw hat and a very determined face.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(8, -76 + bob, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(8, -84 + bob, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-2, -98 + bob, 20, 12);
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(13, -78 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a3a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -70 + bob);
    ctx.lineTo(18, -70 + bob);
    ctx.stroke();
    ctx.restore();
  }

  // ---- obstacles and pickups ----------------------------------------------
  function drawObstacle(o) {
    const y = GROUND_Y;
    ctx.save();
    if (o.type === 'fence') {
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(o.x, y - 64, 6, 64);
      ctx.fillRect(o.x + 20, y - 64, 6, 64);
      ctx.fillRect(o.x - 4, y - 58, 34, 7);
      ctx.fillRect(o.x - 4, y - 32, 34, 7);
    } else if (o.type === 'hay') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(o.x + 36, y - 27, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b07f2a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(o.x + 36, y - 27, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(o.x + 36, y - 27, 10, 0, Math.PI * 2);
      ctx.stroke();
    } else if (o.type === 'puddle') {
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.ellipse(o.x + 48, y - 6, 48, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a6a45';
      ctx.beginPath();
      ctx.ellipse(o.x + 48, y - 8, 34, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === 'pumpkin') {
      ctx.fillStyle = '#e8862e';
      ctx.beginPath();
      ctx.ellipse(o.x + 24, y - 21, 24, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96a1e';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(o.x + 24 + i * 9, y - 21, 8, 21, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a7a2f';
      ctx.fillRect(o.x + 20, y - 48, 8, 10);
    } else if (o.type === 'pitchfork') {
      ctx.strokeStyle = '#7a4a26';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(o.x + 15, y);
      ctx.lineTo(o.x + 15, y - 92);
      ctx.stroke();
      ctx.strokeStyle = '#c9ced6';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(o.x + 15 + i * 10, y - 92);
        ctx.lineTo(o.x + 15 + i * 10, y - 72);
        ctx.stroke();
      }
    } else if (o.type === 'barrel') {
      ctx.fillStyle = '#8a5a2b';
      roundRect(ctx, o.x, y - 58, 54, 58, 8);
      ctx.fill();
      ctx.strokeStyle = '#5a3a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(o.x, y - 42);
      ctx.lineTo(o.x + 54, y - 42);
      ctx.moveTo(o.x, y - 18);
      ctx.lineTo(o.x + 54, y - 18);
      ctx.stroke();
    } else if (o.type === 'oven') {
      // The dreaded oven: a big iron box, its window glowing with dinner's heat.
      ctx.fillStyle = '#3a3a42';
      roundRect(ctx, o.x, y - 102, 112, 102, 8);
      ctx.fill();
      ctx.fillStyle = '#22222a';
      roundRect(ctx, o.x + 12, y - 84, 88, 56, 6);
      ctx.fill();
      const flicker = 0.7 + Math.sin(o.swing * 3) * 0.3;
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + 60 * flicker)}, 30, ${0.75 + 0.25 * flicker})`;
      roundRect(ctx, o.x + 18, y - 78, 76, 44, 4);
      ctx.fill();
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(o.x + 12, y - 22, 88, 6);
      ctx.fillStyle = '#55555e';
      ctx.fillRect(o.x + 46, y - 126, 20, 26);
      ctx.fillStyle = '#ffb347';
      text('HOT!', o.x + 56, y - 108, 13, '#ffb347', 'center');
    } else if (o.type === 'knife') {
      // The carving knife, hanging by a string and swinging low over the run.
      const dip = 46 + Math.sin(o.swing) * 44;
      const top = y - o.h - 150 + dip;
      ctx.strokeStyle = '#d9c9a8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(o.x + 17, 0);
      ctx.lineTo(o.x + 17, top);
      ctx.stroke();
      // Handle at the top, blade tapering to a point at the bottom.
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(o.x + 8, top, 18, 14);
      ctx.fillStyle = '#c9ced6';
      ctx.beginPath();
      ctx.moveTo(o.x + 4, top + 14);
      ctx.lineTo(o.x + 30, top + 14);
      ctx.lineTo(o.x + 17, top + o.h);
      ctx.closePath();
      ctx.fill();
    } else if (o.type === 'pot') {
      ctx.fillStyle = '#4a4a55';
      roundRect(ctx, o.x, y - 46, 62, 46, 8);
      ctx.fill();
      ctx.fillStyle = '#e8a33c';
      ctx.beginPath();
      ctx.ellipse(o.x + 31, y - 46, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === 'rollingpin') {
      ctx.fillStyle = '#d9b48a';
      roundRect(ctx, o.x, y - 22, 66, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(o.x - 6, y - 18, 8, 8);
      ctx.fillRect(o.x + 64, y - 18, 8, 8);
    } else if (o.type === 'log') {
      ctx.fillStyle = '#7a4a26';
      roundRect(ctx, o.x, y - 42, 84, 42, 20);
      ctx.fill();
      ctx.fillStyle = '#a9713f';
      ctx.beginPath();
      ctx.ellipse(o.x + 84, y - 21, 6, 21, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === 'bush') {
      ctx.fillStyle = '#4a7a2f';
      ctx.beginPath();
      ctx.arc(o.x + 18, y - 22, 20, 0, Math.PI * 2);
      ctx.arc(o.x + 40, y - 30, 24, 0, Math.PI * 2);
      ctx.arc(o.x + 56, y - 18, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.type === 'stump') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(o.x, y - 38, 42, 38);
      ctx.fillStyle = '#d9b48a';
      ctx.beginPath();
      ctx.ellipse(o.x + 21, y - 38, 21, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPickup(p, time) {
    const bobY = Math.sin(time * 5 + p.x * 0.05) * 3;
    if (p.type === 'corn') {
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + bobY, 10, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a33c';
      for (let i = -1; i <= 1; i += 1) {
        ctx.fillRect(p.x - 6 + i * 6, p.y - 10 + bobY, 2, 20);
      }
      ctx.fillStyle = '#5d8a3e';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 14 + bobY, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // A golden feather, worth a feast of points.
      ctx.fillStyle = '#ffd94c';
      ctx.save();
      ctx.translate(p.x, p.y + bobY);
      ctx.rotate(-0.5 + Math.sin(time * 3) * 0.15);
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e8a33c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(0, 16);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---- HUD -----------------------------------------------------------------
  function drawHearts(lives) {
    for (let i = 0; i < LIVES; i += 1) {
      const x = 916 - i * 30;
      const y = 30;
      ctx.fillStyle = i < lives ? '#e5534b' : 'rgba(58, 36, 21, 0.25)';
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 12, x, y - 4);
      ctx.bezierCurveTo(x + 6, y - 12, x + 12, y - 4, x, y + 8);
      ctx.fill();
    }
  }

  function drawHud(state) {
    const stage = stageFor(state.distanceM);
    const left = Math.max(0, ESCAPE_DISTANCE_M - state.distanceM);
    ctx.fillStyle = 'rgba(58, 36, 21, 0.55)';
    roundRect(ctx, 12, 10, 936, 46, 12);
    ctx.fill();
    text(`SCORE ${state.score}`, 28, 40, 24, CREAM);
    text(`${stage.name}  •  ${Math.floor(left)}m to freedom`, 480, 40, 20, '#ffe1a8', 'center');
    drawHearts(state.lives);
    // Farmer proximity: the closer the bar fills, the closer he is.
    ctx.fillStyle = 'rgba(58, 36, 21, 0.55)';
    roundRect(ctx, 12, 62, 220, 20, 10);
    ctx.fill();
    ctx.fillStyle = state.heat > 0.72 ? '#e5534b' : '#ffb347';
    const w = Math.max(6, 208 * state.heat);
    roundRect(ctx, 18, 66, w, 12, 6);
    ctx.fill();
    text('FARMER', 232, 78, 13, CREAM);
    if (state.heat > 0.72) text('HE IS RIGHT BEHIND YOU!', 480, 78, 15, '#ff6b5e', 'center');
  }

  // ---- screens ---------------------------------------------------------------
  function drawTitle(state, best) {
    drawTurkey(700, 420, state.time, false, false, false, true);
    panel(90, 96, 560, 330);
    text("GOBBLE'S", 120, 168, 54, '#ffb347');
    text('GREAT ESCAPE', 120, 222, 54, CREAM);
    text('Thanksgiving is coming. The farmer is coming faster.', 120, 262, 19, '#ffe1a8');
    text('Run 1200m to the forest — dodge the oven, the carving knife,', 120, 292, 17, CREAM);
    text('and everything else between you and dinner. Do not get caught.', 120, 316, 17, CREAM);
    text('↑ / W / click — flap & jump (twice in the air)   ← → — slow down / sprint', 120, 352, 15, '#ffe1a8');
    text('↓ / S — duck & drop fast   Hold mouse — glide to the pointer', 120, 376, 15, '#ffe1a8');
    if (best > 0) text(`Best score so far: ${best}`, 120, 404, 16, '#ffb347');
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) text('Press ENTER or click to run!', 370, 470, 24, CREAM, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(30, 18, 10, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(280, 190, 400, 140);
    text('PAUSED', 480, 248, 40, CREAM, 'center');
    text('Press P or click to keep running', 480, 292, 17, '#ffe1a8', 'center');
  }

  function drawEnd(state, escaped, best) {
    const caught = !escaped;
    ctx.fillStyle = caught ? 'rgba(40, 12, 8, 0.6)' : 'rgba(20, 50, 20, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(150, 110, 660, 300);
    if (caught) {
      text('CAUGHT!', 480, 182, 56, '#ff6b5e', 'center');
      text('The farmer has you. Thanksgiving dinner is served…', 480, 222, 19, CREAM, 'center');
      text('…unless you run it back.', 480, 248, 19, '#ffe1a8', 'center');
    } else {
      text('ESCAPED!', 480, 182, 56, '#8fe388', 'center');
      text('Free at last! No Thanksgiving dinner for this turkey.', 480, 222, 19, CREAM, 'center');
      text('The forest smells of pine, not of roast.', 480, 248, 19, '#ffe1a8', 'center');
    }
    text(
      `Score ${state.score}   •   ${Math.floor(state.distanceM)}m run   •   ${state.corn} corn   •   ${state.feathers} golden feathers`,
      480, 292, 17, CREAM, 'center',
    );
    if (state.score >= best && best > 0) text('A new best score!', 480, 322, 18, '#ffb347', 'center');
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) text('Press ENTER or click to run again', 480, 372, 22, CREAM, 'center');
    // The tableau, in front of the panel and below it, so it is never hidden:
    // the farmer with the turkey he caught, or the free turkey in the forest.
    if (caught) {
      drawFarmer(880, 486, state.time, true);
      drawTurkey(812, 486, state.time, false, false, false);
    } else {
      drawTurkey(880, 486, state.time, false, false, false, true);
      ctx.fillStyle = '#7fae4c';
      for (let i = 0; i < 10; i += 1) {
        const x = (i * 97 + 30) % VIEW.width;
        const y = 120 + ((i * 53) % 200);
        ctx.beginPath();
        ctx.ellipse(x, y, 9, 5, 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ---- the frame -------------------------------------------------------------
  function draw(state, screen, best) {
    const stage = stageFor(state.distanceM);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#3a2415';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(stage, state.time);
    drawGround(stage);
    for (const p of state.pickups) if (!p.taken) drawPickup(p, state.time);
    for (const o of state.obstacles) drawObstacle(o);
    // The farmer runs in from the left as his heat rises.
    const farmerX = TURKEY.x - 60 - (1 - state.heat) * 230;
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      if (state.heat > 0.04) drawFarmer(farmerX, GROUND_Y, state.time, false);
      if (state.heat > 0.72) {
        ctx.fillStyle = 'rgba(229, 83, 75, 0.10)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      }
    }
    const t = state.turkey;
    // The running turkey shows during play and pause. The title screen has its
    // big portrait turkey, and the end screens draw their own tableau.
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawTurkey(TURKEY.x, t.y, state.time, !t.grounded, t.ducking, t.invuln > 0);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_CAUGHT) drawEnd(state, false, best);
    else if (screen === SCREEN_ESCAPED) drawEnd(state, true, best);
  }

  return {
    draw,
    /** Client-pixel pointer height to view-space height, for the glide control. */
    toViewY(clientY) {
      const rect = canvas.getBoundingClientRect();
      return (clientY - rect.top - view.y / (window.devicePixelRatio || 1)) / view.scale;
    },
  };
}
