// All canvas drawing: the Ember Shrine stage at dusk, the two fighters drawn
// from vector shapes (no sprites, no images), the HUD, and every screen.
// The renderer never changes the world; it only reads state.
import { BODY, DISPLAY_FONT, FIELD, METER_MAX, PALETTE } from './config.js';
import { FIGHTERS } from './fighters.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_HOWTO = 'howto';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';

/** Title-screen buttons, in logical coordinates; main.js hit-tests clicks against these. */
export const TITLE_BUTTONS = {
  versus: { x: 440, y: 468, w: 400, h: 52, label: '2P VERSUS', sub: 'Two players, one keyboard' },
  cpu: { x: 440, y: 532, w: 400, h: 52, label: 'VS CPU', sub: 'Fight the shrine guardian AI' },
  howto: { x: 440, y: 596, w: 400, h: 52, label: 'HOW TO PLAY', sub: 'Controls and rules' },
};
export const PAUSE_BUTTON = { x: 1212, y: 12, w: 56, h: 34 };
export const HOWTO_BACK_BUTTON = { x: 490, y: 636, w: 300, h: 48 };
export const MATCH_BUTTONS = {
  rematch: { x: 440, y: 520, w: 400, h: 52, label: 'REMATCH', sub: 'Enter — same fighters' },
  title: { x: 440, y: 584, w: 400, h: 52, label: 'TITLE SCREEN', sub: 'Esc — back to the shrine gate' },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawTorii(ctx, x, groundY, scale, color, dark) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  // Pillars.
  ctx.fillRect(-86, -190, 16, 190);
  ctx.fillRect(70, -190, 16, 190);
  // Lower lintel (shimaki) and upper lintel (kasagi), slightly upturned.
  ctx.fillRect(-104, -196, 208, 14);
  ctx.fillRect(-116, -216, 232, 16);
  ctx.fillStyle = dark;
  ctx.fillRect(-116, -216, 232, 5);
  // Centre plaque.
  ctx.fillStyle = dark;
  ctx.fillRect(-14, -196, 28, 34);
  ctx.restore();
}

function drawLantern(ctx, x, groundY, glow) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = PALETTE.lanternStone;
  ctx.fillRect(-16, -14, 32, 14);
  ctx.fillRect(-11, -58, 22, 44);
  ctx.fillRect(-20, -66, 40, 9);
  ctx.fillRect(-14, -96, 28, 30);
  ctx.fillRect(-20, -104, 40, 9);
  ctx.fillRect(-8, -118, 16, 14);
  if (glow) {
    ctx.fillStyle = PALETTE.lanternGlow;
    ctx.fillRect(-14, -96, 28, 30);
    ctx.fillStyle = 'rgba(255, 179, 71, 0.18)';
    ctx.beginPath();
    ctx.arc(0, -81, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The shrine stage: dusk sky, moon, parallax torii gates, lanterns, ground, embers. */
function drawStage(ctx, state, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);

  // Moon with a soft halo.
  ctx.fillStyle = PALETTE.moonGlow;
  ctx.beginPath();
  ctx.arc(1050, 118, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1050, 118, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210, 180, 120, 0.5)';
  ctx.beginPath();
  ctx.arc(1036, 106, 9, 0, Math.PI * 2);
  ctx.arc(1064, 132, 6, 0, Math.PI * 2);
  ctx.fill();

  // Parallax: the gates drift a little against the fighters' midpoint.
  const mid = (state.fighters[0].x + state.fighters[1].x) / 2;
  const cam = Math.max(-46, Math.min(46, (mid - FIELD.width / 2) * 0.12));
  drawTorii(ctx, 210 - cam * 0.4, FIELD.groundY, 0.85, PALETTE.toriiFar, '#3d1626');
  drawTorii(ctx, 1075 - cam * 0.7, FIELD.groundY, 1.15, PALETTE.toriiNear, PALETTE.toriiDark);

  // Distant hills.
  ctx.fillStyle = 'rgba(30, 16, 34, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  ctx.quadraticCurveTo(320, 470, 640, FIELD.groundY);
  ctx.quadraticCurveTo(960, 500, 1280, FIELD.groundY);
  ctx.closePath();
  ctx.fill();

  drawLantern(ctx, 92, FIELD.groundY, true);
  drawLantern(ctx, 1188, FIELD.groundY, true);

  // Ground: stone slabs and a worn path.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
  ctx.strokeStyle = PALETTE.groundLine;
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const x = 60 + i * 150;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY + 12);
    ctx.lineTo(x - 18, FIELD.height);
    ctx.stroke();
  }

  // Drifting ember motes.
  for (const e of state.embers) {
    const twinkle = 0.45 + 0.4 * Math.sin(time * 2 + e.phase);
    ctx.fillStyle = `rgba(255, ${140 + Math.floor(60 * twinkle)}, 60, ${twinkle})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Joint targets for one pose, relative to the feet (0, 0), facing right. */
function poseFor(f) {
  const t = f.stateTime;
  const bob = Math.sin(t * 6) * 2;
  const pose = {
    hipY: -70 + bob * 0.4, shoulderY: -106 + bob * 0.4, headY: -122 + bob * 0.4,
    lean: 0, frontFoot: [26, 0], backFoot: [-24, 0],
    frontHand: [22, -72], backHand: [-18, -72], crouch: 0,
  };
  switch (f.state) {
    case 'walk': {
      const s = Math.sin(t * 11);
      pose.frontFoot = [26 + s * 18, -Math.max(0, -s) * 10];
      pose.backFoot = [-24 - s * 18, -Math.max(0, s) * 10];
      pose.frontHand = [20 - s * 10, -74];
      pose.backHand = [-16 + s * 10, -74];
      break;
    }
    case 'jump':
      pose.frontFoot = [18, -26];
      pose.backFoot = [-14, -18];
      pose.frontHand = [26, -96];
      pose.backHand = [-20, -100];
      break;
    case 'dash':
      pose.lean = 14;
      pose.frontFoot = [34, -6];
      pose.backFoot = [-30, -2];
      pose.frontHand = [28, -80];
      pose.backHand = [-24, -66];
      break;
    case 'block':
      pose.crouch = 8;
      pose.frontHand = [30, -92];
      pose.backHand = [28, -76];
      pose.frontFoot = [20, 0];
      pose.backFoot = [-28, 0];
      break;
    case 'hit':
      pose.lean = -16;
      pose.frontHand = [10, -118];
      pose.backHand = [-26, -112];
      pose.frontFoot = [14, -4];
      pose.backFoot = [-30, 0];
      break;
    case 'attack': {
      if (f.attack === 'jab') {
        pose.frontHand = [62, -96];
        pose.backHand = [-14, -70];
        pose.lean = 8;
      } else if (f.attack === 'kick') {
        pose.frontFoot = [84, -62];
        pose.backFoot = [-26, 0];
        pose.lean = -10;
        pose.frontHand = [-8, -84];
      } else if (f.attack === 'uppercut') {
        pose.frontHand = [26, -150];
        pose.backHand = [6, -88];
        pose.crouch = 10;
        pose.lean = -6;
      } else if (f.attack === 'fireball') {
        pose.frontHand = [44, -96];
        pose.backHand = [40, -84];
        pose.lean = 6;
      } else if (f.attack === 'air') {
        pose.frontFoot = [52, -44];
        pose.backFoot = [-20, -24];
        pose.frontHand = [48, -88];
      }
      break;
    }
    case 'win':
      pose.frontHand = [18, -152];
      pose.backHand = [-22, -78];
      pose.lean = -4;
      break;
    default:
      break;
  }
  return pose;
}

function drawFighter(ctx, f, time) {
  const c = f.def.colors;
  const flash = f.state === 'hit' && f.stateTime < 0.09;
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === 'ko') {
    // Lying flat on the stones, head toward the winner.
    ctx.rotate(-Math.PI / 2 * f.facing);
    ctx.translate(0, -14);
  } else {
    ctx.scale(f.facing, 1);
  }
  const pose = poseFor(f);
  const crouch = pose.crouch;
  const hipY = pose.hipY + crouch;
  const shoulderY = pose.shoulderY + crouch;
  const headY = pose.headY + crouch;
  const lean = pose.lean;

  // Shadow.
  if (f.state !== 'ko') {
    ctx.fillStyle = PALETTE.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const gi = flash ? '#ffffff' : c.gi;
  const giDark = flash ? '#e8e8e8' : c.giDark;
  const skin = flash ? '#ffffff' : c.skin;

  // Legs (dark gi trousers).
  limb(ctx, 0, hipY, pose.backFoot[0], pose.backFoot[1] - 4, 11, giDark);
  limb(ctx, 0, hipY, pose.frontFoot[0], pose.frontFoot[1] - 4, 11, gi);
  // Torso: a gi top, leaning with the pose.
  ctx.fillStyle = gi;
  ctx.save();
  ctx.translate(0, (hipY + shoulderY) / 2);
  ctx.rotate((lean * Math.PI) / 180);
  ctx.beginPath();
  ctx.moveTo(-17, (hipY - shoulderY) / 2);
  ctx.lineTo(17, (hipY - shoulderY) / 2);
  ctx.lineTo(13, -(hipY - shoulderY) / 2);
  ctx.lineTo(-13, -(hipY - shoulderY) / 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Belt.
  ctx.fillStyle = c.belt;
  ctx.fillRect(-18, hipY - 4, 36, 8);
  // Trim down the chest.
  ctx.strokeStyle = c.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lean * 0.3, shoulderY + 4);
  ctx.lineTo(-lean * 0.2, hipY - 2);
  ctx.stroke();
  // Back arm, then head, then front arm (so the front arm reads on top).
  limb(ctx, 0, shoulderY, pose.backHand[0], pose.backHand[1], 9, giDark);
  // Head with hair and headband.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(4 + lean * 0.25, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(2 + lean * 0.25, headY - 3, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-10 + lean * 0.25, headY - 6, 26, 4);
  ctx.fillStyle = c.headband;
  ctx.fillRect(-10 + lean * 0.25, headY - 8, 28, 4);
  // Headband tails fluttering behind.
  const flutter = Math.sin(time * 7 + f.index * 2) * 4;
  limb(ctx, -10 + lean * 0.25, headY - 6, -26, headY - 2 + flutter, 3, c.headband);
  limb(ctx, -10 + lean * 0.25, headY - 6, -24, headY + 6 + flutter, 3, c.headband);
  limb(ctx, 0, shoulderY, pose.frontHand[0], pose.frontHand[1], 9, gi);
  // Fist.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(pose.frontHand[0], pose.frontHand[1], 6, 0, Math.PI * 2);
  ctx.fill();

  // Fireball charge glow at the hands.
  if (f.state === 'attack' && f.attack === 'fireball') {
    const glow = ctx.createRadialGradient(pose.frontHand[0] + 14, -92, 2, pose.frontHand[0] + 14, -92, 26);
    glow.addColorStop(0, 'rgba(255, 190, 80, 0.95)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pose.frontHand[0] + 14, -92, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawProjectile(ctx, p) {
  const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 30);
  glow.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
  glow.addColorStop(0.5, 'rgba(255, 140, 50, 0.75)');
  glow.addColorStop(1, 'rgba(255, 80, 30, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(p.x + p.dir * 6, p.y, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFx(ctx, state) {
  for (const s of state.fx) {
    if (!s.active) continue;
    const a = Math.max(0, s.life / s.maxLife);
    if (s.kind === 'spark') {
      ctx.fillStyle = s.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * a + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (s.kind === 'ring') {
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, (1 - a) * 46 + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (s.kind === 'text') {
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.font = `bold ${s.size}px ${DISPLAY_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1a0e12';
      ctx.fillText(s.text, s.x + 2, s.y + 2);
      ctx.fillStyle = s.color;
      ctx.fillText(s.text, s.x, s.y);
      ctx.globalAlpha = 1;
    }
  }
}

function bar(ctx, x, y, w, h, frac, fill, back, flip) {
  ctx.fillStyle = back;
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillStyle = fill;
  if (fw > 0) {
    if (flip) {
      roundRect(ctx, x + w - fw, y, fw, h, 5);
    } else {
      roundRect(ctx, x, y, fw, h, 5);
    }
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(245, 234, 217, 0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 5);
  ctx.stroke();
}

function drawHud(ctx, state) {
  const [a, b] = state.fighters;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Health bars.
  const aFrac = a.health / a.maxHealth;
  const bFrac = b.health / b.maxHealth;
  bar(ctx, 36, 26, 480, 26, aFrac, aFrac > 0.3 ? PALETTE.healthFull : PALETTE.healthLow, PALETTE.healthBack, false);
  bar(ctx, 764, 26, 480, 26, bFrac, bFrac > 0.3 ? PALETTE.healthFull : PALETTE.healthLow, PALETTE.healthBack, true);
  // Names and round pips.
  ctx.font = `bold 20px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(a.def.name, 36, 78);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.name, 1244, 78);
  ctx.textAlign = 'left';
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd23e' : 'rgba(245, 234, 217, 0.25)';
    ctx.beginPath();
    ctx.arc(150 + i * 24, 70, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#ffd23e' : 'rgba(245, 234, 217, 0.25)';
    ctx.beginPath();
    ctx.arc(1130 - i * 24, 70, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.arc(640, 44, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = `bold 30px ${DISPLAY_FONT}`;
  ctx.fillStyle = state.timer <= 10 && state.phase === PHASE_FIGHT ? '#ff6b5e' : PALETTE.text;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(state.timer)), 640, 55);
  // Super meters.
  bar(ctx, 36, 60, 480, 10, a.meter / METER_MAX, PALETTE.meter, PALETTE.meterBack, false);
  bar(ctx, 764, 60, 480, 10, b.meter / METER_MAX, PALETTE.meter, PALETTE.meterBack, true);
  ctx.font = `bold 12px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText('SUPER — H: FIREBALL', 36, 88);
  ctx.textAlign = 'right';
  ctx.fillText('SUPER — L: FIREBALL', 1244, 88);
  ctx.textAlign = 'left';
  // Combo counters.
  if (a.combo >= 2) {
    ctx.font = `bold 26px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#ffb347';
    ctx.fillText(`${a.combo} HITS`, 36, 140);
  }
  if (b.combo >= 2) {
    ctx.font = `bold 26px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#ffb347';
    ctx.textAlign = 'right';
    ctx.fillText(`${b.combo} HITS`, 1244, 140);
  }
  ctx.textAlign = 'left';
  // Pause button.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, PAUSE_BUTTON.x, PAUSE_BUTTON.y, PAUSE_BUTTON.w, PAUSE_BUTTON.h, 6);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, PAUSE_BUTTON.x, PAUSE_BUTTON.y, PAUSE_BUTTON.w, PAUSE_BUTTON.h, 6);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('II', PAUSE_BUTTON.x + PAUSE_BUTTON.w / 2, PAUSE_BUTTON.y + 23);
  ctx.textAlign = 'left';
}

function banner(ctx, big, small, color) {
  ctx.textAlign = 'center';
  ctx.font = `bold 84px ${DISPLAY_FONT}`;
  ctx.fillStyle = 'rgba(20, 8, 14, 0.55)';
  ctx.fillText(big, 642, 322);
  ctx.fillStyle = color;
  ctx.fillText(big, 640, 320);
  if (small) {
    ctx.font = `bold 26px ${DISPLAY_FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(small, 640, 368);
  }
  ctx.textAlign = 'left';
}

function drawButton(ctx, rect, hover, label, sub) {
  ctx.fillStyle = hover ? 'rgba(255, 179, 71, 0.92)' : PALETTE.panel;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.fill();
  ctx.strokeStyle = hover ? '#ffd98a' : PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `bold 22px ${DISPLAY_FONT}`;
  ctx.fillStyle = hover ? '#241207' : PALETTE.text;
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + (sub ? 24 : 34));
  if (sub) {
    ctx.font = `14px ${DISPLAY_FONT}`;
    ctx.fillStyle = hover ? '#4a2c12' : PALETTE.muted;
    ctx.fillText(sub, rect.x + rect.w / 2, rect.y + 43);
  }
  ctx.textAlign = 'left';
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function drawFighterCard(ctx, def, x, y, flip, time) {
  const c = def.colors;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, 300, 210, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, 300, 210, 10);
  ctx.stroke();
  // Portrait: a large idle fighter drawn with the same vector shapes.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, 300, 210);
  ctx.clip();
  ctx.translate(x + 150, y + 178);
  if (flip) ctx.scale(-1, 1);
  ctx.scale(1.15, 1.15);
  const fake = { def, state: 'idle', stateTime: time, facing: 1, index: def.id === 'kaze' ? 0 : 1 };
  const pose = poseFor(fake);
  limb(ctx, 0, pose.hipY, pose.backFoot[0], pose.backFoot[1] - 4, 11, c.giDark);
  limb(ctx, 0, pose.hipY, pose.frontFoot[0], pose.frontFoot[1] - 4, 11, c.gi);
  ctx.fillStyle = c.gi;
  ctx.beginPath();
  ctx.moveTo(-17, pose.hipY);
  ctx.lineTo(17, pose.hipY);
  ctx.lineTo(13, pose.shoulderY);
  ctx.lineTo(-13, pose.shoulderY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.belt;
  ctx.fillRect(-18, pose.hipY - 4, 36, 8);
  limb(ctx, 0, pose.shoulderY, pose.backHand[0], pose.backHand[1], 9, c.giDark);
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(4, pose.headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(2, pose.headY - 3, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.headband;
  ctx.fillRect(-10, pose.headY - 8, 28, 4);
  limb(ctx, 0, pose.shoulderY, pose.frontHand[0], pose.frontHand[1], 9, c.gi);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.font = `bold 26px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(def.name, x + 150, y + 36);
  ctx.font = `16px ${DISPLAY_FONT}`;
  ctx.fillStyle = c.accent;
  ctx.fillText(def.title, x + 150, y + 60);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state, mouse, record) {
  const time = state.time;
  drawStage(ctx, state, time);
  ctx.fillStyle = 'rgba(16, 8, 16, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `bold 92px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#ffb347';
  ctx.fillText('EMBERFALL', 640, 128);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('CLASH', 640, 212);
  ctx.font = `20px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('A two-player duel at the shrine — best of three rounds, sixty seconds a round.', 640, 250);
  drawFighterCard(ctx, FIGHTERS[0], 150, 268, false, time);
  ctx.font = `bold 44px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText('VS', 640, 372);
  drawFighterCard(ctx, FIGHTERS[1], 830, 268, true, time);
  ctx.font = `15px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  const linesA = wrapLines(ctx, FIGHTERS[0].blurb, 290);
  const linesB = wrapLines(ctx, FIGHTERS[1].blurb, 290);
  linesA.forEach((line, i) => ctx.fillText(line, 300, 500 + i * 20));
  linesB.forEach((line, i) => ctx.fillText(line, 980, 500 + i * 20));
  const hover = (r) => mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
  drawButton(ctx, TITLE_BUTTONS.versus, hover(TITLE_BUTTONS.versus), TITLE_BUTTONS.versus.label, TITLE_BUTTONS.versus.sub);
  drawButton(ctx, TITLE_BUTTONS.cpu, hover(TITLE_BUTTONS.cpu), TITLE_BUTTONS.cpu.label, TITLE_BUTTONS.cpu.sub);
  drawButton(ctx, TITLE_BUTTONS.howto, hover(TITLE_BUTTONS.howto), TITLE_BUTTONS.howto.label, TITLE_BUTTONS.howto.sub);
  if (record && (record.wins > 0 || record.losses > 0)) {
    ctx.font = `16px ${DISPLAY_FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Match record on this browser — ${record.wins} wins, ${record.losses} losses`, 640, 668);
  } else {
    ctx.font = `16px ${DISPLAY_FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Player 1: A D move · W jump · S block · F jab · G kick · T uppercut · H fireball · Shift dash', 640, 668);
  }
  ctx.textAlign = 'left';
}

function drawHowTo(ctx, mouse) {
  ctx.fillStyle = 'rgba(16, 8, 16, 0.88)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `bold 44px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('HOW TO PLAY', 640, 88);
  ctx.font = `18px ${DISPLAY_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Best of 3 rounds · 60 seconds a round · first to 2 round wins takes the match.', 640, 122);
  const rows = [
    ['PLAYER 1 — KAZE', 'A / D move · W jump · S block (or hold back) · F jab · G kick · T uppercut'],
    ['', 'H fireball (costs 25 super) · Left Shift dash · build super by landing hits'],
    ['PLAYER 2 — BARA', '← / → move · ↑ jump · ↓ block (or hold back) · J jab · K kick · U uppercut'],
    ['', 'L fireball (costs 25 super) · Right Shift dash'],
    ['RULES', 'Blocking stops most damage (1 chip). Uppercuts launch jumping foes for bonus damage.'],
    ['', 'Combos add bonus damage. K.O. or more health left when the timer ends wins the round.'],
    ['', 'Esc pauses · M mutes · Enter confirms'],
  ];
  ctx.textAlign = 'left';
  let y = 176;
  for (const [head, body] of rows) {
    if (head) {
      ctx.font = `bold 19px ${DISPLAY_FONT}`;
      ctx.fillStyle = PALETTE.accent;
      ctx.fillText(head, 220, y);
    }
    ctx.font = `17px ${DISPLAY_FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(body, head ? 430 : 430, y);
    y += 34;
  }
  const hover = mouse.x >= HOWTO_BACK_BUTTON.x && mouse.x <= HOWTO_BACK_BUTTON.x + HOWTO_BACK_BUTTON.w
    && mouse.y >= HOWTO_BACK_BUTTON.y && mouse.y <= HOWTO_BACK_BUTTON.y + HOWTO_BACK_BUTTON.h;
  drawButton(ctx, HOWTO_BACK_BUTTON, hover, 'BACK', null);
  ctx.textAlign = 'left';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  /** Draw one frame. `view` carries the screen, mouse, mode and record for the overlays. */
  function draw(state, view) {
    fit();
    const time = state.time;
    // Screen shake: deterministic, driven by the world clock, not Math.random.
    const shake = state.shake;
    ctx.save();
    if (shake > 0.2) {
      ctx.translate(Math.sin(time * 91) * shake, Math.cos(time * 113) * shake * 0.7);
    }
    drawStage(ctx, state, time);
    for (const f of state.fighters) drawFighter(ctx, f, time);
    for (const p of state.projectiles) if (p.active) drawProjectile(ctx, p);
    drawFx(ctx, state);
    ctx.restore();

    if (view.screen === SCREEN_TITLE) {
      drawTitle(ctx, state, view.mouse, view.record);
      return;
    }
    if (view.screen === SCREEN_HOWTO) {
      drawHowTo(ctx, view.mouse);
      return;
    }
    drawHud(ctx, state);
    if (state.phase === PHASE_INTRO) {
      const label = state.phaseTime < INTRO_SECONDS * 0.55 ? `ROUND ${state.round}` : 'FIGHT!';
      banner(ctx, label, null, '#ffb347');
    } else if (state.phase === PHASE_ROUND_END) {
      if (state.winner >= 0) {
        banner(ctx, 'K.O.!', `${state.fighters[state.winner].def.name} takes round ${state.round}`, '#ff6b5e');
      } else {
        banner(ctx, 'DRAW', 'The round is replayed — no round awarded', '#ffd23e');
      }
    } else if (state.phase === PHASE_MATCH_END) {
      ctx.fillStyle = 'rgba(16, 8, 16, 0.62)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      const winner = state.fighters[state.matchWinner];
      banner(ctx, `${winner.def.name} WINS!`, `Match ${state.mode === 'cpu' ? 'vs CPU' : 'versus'} · ${winner.roundsWon} rounds to ${state.fighters[1 - state.matchWinner].roundsWon}`, '#ffd23e');
      const hover = (r) => view.mouse.x >= r.x && view.mouse.x <= r.x + r.w && view.mouse.y >= r.y && view.mouse.y <= r.y + r.h;
      drawButton(ctx, MATCH_BUTTONS.rematch, hover(MATCH_BUTTONS.rematch), MATCH_BUTTONS.rematch.label, MATCH_BUTTONS.rematch.sub);
      drawButton(ctx, MATCH_BUTTONS.title, hover(MATCH_BUTTONS.title), MATCH_BUTTONS.title.label, MATCH_BUTTONS.title.sub);
    } else if (view.screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(16, 8, 16, 0.66)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      banner(ctx, 'PAUSED', 'Esc or the II button resumes · M mutes sound', '#f5ead9');
    }
  }

  return { draw, fit };
}
