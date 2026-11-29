// The game's rules and state, with no drawing and no browser in it: two
// fighters, best-of-3 rounds, a 60-second timer, health, super meter,
// projectiles, hitstun / blockstun / knockback, combos and KO. step()
// advances one fixed step and returns what happened as bit flags, so the
// caller can react (sounds, banners) without the world knowing about
// screens or sound. Nothing here allocates after createWorld returns.
import {
  BODY, BLOCK_KNOCKBACK, CHIP, COMBO_BONUS, COMBO_WINDOW, EMBER_COUNT,
  FIELD, FIREBALL_COST, GRAVITY, INTRO_SECONDS, MATCH_END_DELAY, METER_MAX,
  METER_ON_BLOCK, METER_ON_HIT_DEALT, METER_ON_HIT_TAKEN, POOL_SIZE,
  PROJECTILE, ROUND_END_SECONDS, ROUND_SECONDS, ROUNDS_TO_WIN, SPAWN_GAP,
  WALK_MAX_X, WALK_MIN_X,
} from './config.js';
import { MOVE_AIR, MOVE_FIREBALL, MOVE_JAB, MOVE_KICK, MOVE_UPPERCUT, fighterDef, moveData } from './fighters.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND_END = 8;
export const EVENT_MATCH_END = 16;
export const EVENT_FIREBALL = 32;
export const EVENT_JUMP = 64;
export const EVENT_DASH = 128;
export const EVENT_UPPERCUT = 256;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

/** An empty per-step input: held directions plus edge-triggered presses. */
export function emptyInput() {
  return {
    left: false, right: false, jump: false, block: false,
    jabPressed: false, kickPressed: false, uppercutPressed: false,
    specialPressed: false, dashPressed: false, jumpPressed: false,
  };
}

function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function createWorld(random) {
  const fighters = [makeFighter(0), makeFighter(1)];
  const projectiles = [];
  for (let i = 0; i < 8; i += 1) {
    projectiles.push({ active: false, owner: 0, x: 0, y: 0, dir: 1, move: null });
  }
  const fx = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    fx.push({ active: false, kind: 'spark', x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, text: '', color: '#fff', size: 10 });
  }
  const embers = [];
  for (let i = 0; i < EMBER_COUNT; i += 1) {
    embers.push({ x: 0, y: 0, speed: 0, sway: 0, size: 2, phase: 0 });
  }

  const state = {
    fighters, projectiles, fx, embers,
    timer: ROUND_SECONDS, round: 1, phase: PHASE_INTRO, phaseTime: 0,
    winner: -1, matchWinner: -1, shake: 0, time: 0, mode: 'versus',
  };

  function makeFighter(index) {
    const def = fighterDef(index);
    return {
      def, index,
      x: 0, y: FIELD.groundY, vx: 0, vy: 0, facing: index === 0 ? 1 : -1,
      health: def.health, maxHealth: def.health, meter: 0, roundsWon: 0,
      state: 'idle', stateTime: 0, attack: null, attackTime: 0, attackHasHit: false,
      hitstun: 0, blockstun: 0, combo: 0, comboTimer: 0,
      onGround: true, dashTime: 0, dashDir: 1, blocking: false, hitsLanded: 0,
    };
  }

  function freeFx() {
    for (let i = 0; i < fx.length; i += 1) if (!fx[i].active) return fx[i];
    return null;
  }

  function addSpark(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const s = freeFx();
      if (s === null) return;
      const a = random() * Math.PI * 2;
      const speed = 120 + random() * 320;
      s.active = true; s.kind = 'spark'; s.x = x; s.y = y;
      s.vx = Math.cos(a) * speed; s.vy = Math.sin(a) * speed - 60;
      s.maxLife = 0.22 + random() * 0.2; s.life = s.maxLife;
      s.color = color; s.size = 3 + random() * 4; s.text = '';
    }
  }

  function addText(x, y, text, color, size) {
    const s = freeFx();
    if (s === null) return;
    s.active = true; s.kind = 'text'; s.x = x; s.y = y;
    s.vx = (random() - 0.5) * 30; s.vy = -90;
    s.maxLife = 0.8; s.life = s.maxLife; s.text = text; s.color = color; s.size = size; 
  }

  function addRing(x, y, color) {
    const s = freeFx();
    if (s === null) return;
    s.active = true; s.kind = 'ring'; s.x = x; s.y = y;
    s.vx = 0; s.vy = 0; s.maxLife = 0.35; s.life = s.maxLife;
    s.color = color; s.size = 10; s.text = '';
  }

  function resetEmbers() {
    for (const e of embers) {
      e.x = random() * FIELD.width;
      e.y = random() * FIELD.height;
      e.speed = 12 + random() * 26;
      e.sway = 0.4 + random() * 0.9;
      e.size = 1.5 + random() * 2.5;
      e.phase = random() * Math.PI * 2;
    }
  }

  function placeFighters() {
    const cx = FIELD.width / 2;
    fighters[0].x = cx - SPAWN_GAP / 2;
    fighters[1].x = cx + SPAWN_GAP / 2;
    for (const f of fighters) {
      f.y = FIELD.groundY; f.vx = 0; f.vy = 0;
      f.facing = f.index === 0 ? 1 : -1;
      f.health = f.def.health; f.maxHealth = f.def.health;
      f.state = 'idle'; f.stateTime = 0; f.attack = null; f.attackTime = 0;
      f.attackHasHit = false; f.hitstun = 0; f.blockstun = 0;
      f.combo = 0; f.comboTimer = 0; f.onGround = true; f.dashTime = 0; f.blocking = false;
    }
    for (const p of projectiles) p.active = false;
    for (const s of fx) s.active = false;
  }

  function reset() {
    state.timer = ROUND_SECONDS;
    state.phase = PHASE_INTRO;
    state.phaseTime = 0;
    state.winner = -1;
    state.matchWinner = -1;
    state.shake = 0;
    placeFighters();
    resetEmbers();
  }

  /** Start a fresh match (rounds won and meter reset) in the given mode. */
  function startMatch(mode) {
    state.mode = mode;
    state.round = 1;
    for (const f of fighters) { f.roundsWon = 0; f.meter = 0; f.hitsLanded = 0; }
    reset();
  }

  function bodyRect(f) {
    return { x: f.x - BODY.width / 2, y: f.y - BODY.height, w: BODY.width, h: BODY.height };
  }

  function startAttack(f, move) {
    const data = moveData(f.def, move);
    f.attack = move;
    f.attackTime = 0;
    f.attackHasHit = false;
    f.state = 'attack';
    f.stateTime = 0;
    f.vx = 0;
    return data;
  }

  function spawnFireball(f, data) {
    const p = projectiles.find((q) => !q.active);
    if (p === undefined) return false;
    p.active = true;
    p.owner = f.index;
    p.dir = f.facing;
    p.move = data;
    p.x = f.x + f.facing * (BODY.width / 2 + 24);
    p.y = f.y - BODY.height * 0.62;
    addRing(p.x, p.y, '#ff9d2e');
    return true;
  }

  /** Resolve one hit landing on `victim` from `attacker` with `data`. */
  function resolveHit(attacker, victim, data, hitX, hitY, isProjectile) {
    let events = 0;
    const blocked = victim.blocking && victim.onGround
      && Math.sign(attacker.x - victim.x) === victim.facing;
    if (blocked) {
      victim.health = Math.max(1, victim.health - CHIP);
      victim.blockstun = data.blockstun;
      victim.state = 'block';
      victim.stateTime = 0;
      victim.vx = Math.sign(victim.x - attacker.x || 1) * BLOCK_KNOCKBACK;
      victim.meter = Math.min(METER_MAX, victim.meter + METER_ON_BLOCK);
      attacker.meter = Math.min(METER_MAX, attacker.meter + METER_ON_BLOCK);
      addSpark(hitX, hitY, '#7fd4ff', 6);
      addText(hitX, hitY - 26, 'BLOCK', '#7fd4ff', 15);
      state.shake = Math.max(state.shake, 2);
      events |= EVENT_BLOCK;
      return events;
    }
    // Uppercut punishes a jumping victim harder: the anti-air bonus.
    const airborne = !victim.onGround;
    let damage = data.damage;
    if (data.launch > 0 && airborne) damage *= 1.25;
    damage += attacker.combo * COMBO_BONUS;
    damage = Math.round(damage * 10) / 10;
    victim.health = Math.max(0, victim.health - damage);
    victim.hitstun = data.hitstun;
    victim.state = 'hit';
    victim.stateTime = 0;
    victim.vx = Math.sign(victim.x - attacker.x || 1) * data.knockback;
    if (data.launch > 0) {
      victim.vy = -data.launch;
      victim.onGround = false;
    }
    victim.attack = null;
    attacker.combo += 1;
    attacker.comboTimer = COMBO_WINDOW;
    attacker.hitsLanded += 1;
    attacker.meter = Math.min(METER_MAX, attacker.meter + data.meter + METER_ON_HIT_DEALT);
    victim.meter = Math.min(METER_MAX, victim.meter + METER_ON_HIT_TAKEN);
    addSpark(hitX, hitY, '#ffd23e', 12);
    addRing(hitX, hitY, '#ffd23e');
    addText(hitX, hitY - 30, String(Math.round(damage)), '#ffffff', 22);
    if (attacker.combo >= 2) {
      addText(attacker.x, attacker.y - BODY.height - 34, `${attacker.combo} HITS!`, '#ffb347', 20);
    }
    state.shake = Math.max(state.shake, Math.min(11, 3 + damage / 2));
    events |= EVENT_HIT;
    if (victim.health <= 0) {
      victim.state = 'ko';
      victim.stateTime = 0;
      victim.vx = Math.sign(victim.x - attacker.x || 1) * 160;
      victim.vy = -260;
      victim.onGround = false;
      attacker.state = 'win';
      attacker.stateTime = 0;
      attacker.attack = null;
      endRound(attacker.index);
      events |= EVENT_KO;
    }
    return events;
  }

  function endRound(winnerIndex) {
    state.winner = winnerIndex;
    state.phase = PHASE_ROUND_END;
    state.phaseTime = 0;
    if (winnerIndex >= 0) {
      const winner = fighters[winnerIndex];
      winner.roundsWon += 1;
      if (winner.roundsWon >= ROUNDS_TO_WIN) state.matchWinner = winnerIndex;
    }
  }

  function nextRound() {
    if (state.matchWinner >= 0) {
      state.phase = PHASE_MATCH_END;
      state.phaseTime = 0;
      return;
    }
    state.round += 1;
    reset();
  }

  function updateFighter(f, foe, input, dt) {
    f.stateTime += dt;
    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) f.combo = 0;
    }
    if (f.state === 'ko' || f.state === 'win') {
      // A downed fighter slides and settles; a winner idles in a victory pose.
      if (!f.onGround) {
        f.vy += GRAVITY * dt;
        f.y += f.vy * dt;
        if (f.y >= FIELD.groundY) { f.y = FIELD.groundY; f.vy = 0; f.onGround = true; }
      }
      f.x += f.vx * dt;
      f.vx *= Math.max(0, 1 - 4 * dt);
      return;
    }

    // Blocking: hold back (away from the foe) or the block key, on the ground.
    const away = (f.facing === 1 && input.left) || (f.facing === -1 && input.right);
    const wantBlock = (input.block || away) && f.onGround && f.state !== 'attack';

    if (f.hitstun > 0) {
      f.hitstun -= dt;
      f.state = 'hit';
      if (f.hitstun <= 0) { f.state = 'idle'; f.stateTime = 0; }
    } else if (f.blockstun > 0) {
      f.blockstun -= dt;
      f.state = 'block';
      if (f.blockstun <= 0) { f.state = 'idle'; f.stateTime = 0; }
    } else if (f.state === 'attack') {
      f.attackTime += dt;
      const data = moveData(f.def, f.attack);
      const total = data.startup + data.active + data.recovery;
      if (f.attack === MOVE_FIREBALL && !f.attackHasHit && f.attackTime >= data.startup) {
        f.attackHasHit = true;
        f.meter = Math.max(0, f.meter - FIREBALL_COST);
        if (spawnFireball(f, data)) return EVENT_FIREBALL;
      }
      if (f.attackTime >= total) {
        f.attack = null;
        f.state = f.onGround ? 'idle' : 'jump';
        f.stateTime = 0;
      }
    } else if (wantBlock) {
      f.state = 'block';
      f.vx = 0;
    } else {
      f.state = f.onGround ? 'idle' : 'jump';
    }
    f.blocking = f.state === 'block';

    const busy = f.state === 'attack' || f.hitstun > 0 || f.blockstun > 0;

    // Face the foe whenever free to move.
    if (!busy && f.onGround) f.facing = foe.x >= f.x ? 1 : -1;

    // Movement, jump and dash.
    if (!busy && f.onGround) {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      if (f.dashTime > 0) {
        f.dashTime -= dt;
        f.vx = f.dashDir * f.def.dashSpeed;
        f.state = 'dash';
      } else if (dir !== 0) {
        f.vx = dir * f.def.walkSpeed;
        f.state = 'walk';
      } else {
        f.vx = 0;
        if (f.state === 'walk' || f.state === 'dash') f.state = 'idle';
      }
      if (input.dashPressed && f.dashTime <= 0) {
        f.dashTime = f.def.dashTime;
        f.dashDir = dir !== 0 ? dir : f.facing;
        return EVENT_DASH;
      }
      if (input.jumpPressed) {
        f.vy = -f.def.jumpSpeed;
        f.onGround = false;
        f.state = 'jump';
        return EVENT_JUMP;
      }
    }

    // Attacks: grounded jab / kick / uppercut / fireball, or an air attack.
    if (!busy) {
      if (!f.onGround && (input.jabPressed || input.kickPressed)) {
        startAttack(f, MOVE_AIR);
        return 0;
      }
      if (f.onGround) {
        if (input.jabPressed) { startAttack(f, MOVE_JAB); return 0; }
        if (input.kickPressed) { startAttack(f, MOVE_KICK); return 0; }
        if (input.uppercutPressed) {
          startAttack(f, MOVE_UPPERCUT);
          return EVENT_UPPERCUT;
        }
        if (input.specialPressed && f.meter >= FIREBALL_COST) {
          startAttack(f, MOVE_FIREBALL);
          return 0;
        }
      }
    }

    // Gravity and landing.
    if (!f.onGround) {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y >= FIELD.groundY) {
        f.y = FIELD.groundY;
        f.vy = 0;
        f.onGround = true;
        if (f.state === 'jump') { f.state = 'idle'; f.stateTime = 0; }
        if (f.attack === MOVE_AIR) { f.attack = null; f.state = 'idle'; f.stateTime = 0; }
      }
    }
    f.x += f.vx * dt;
    f.x = Math.min(WALK_MAX_X, Math.max(WALK_MIN_X, f.x));
    return 0;
  }

  /** Check an attacker's live hitbox against the foe, once per swing. */
  function checkAttackHit(attacker, victim) {
    if (attacker.state !== 'attack' || attacker.attack === null || attacker.attackHasHit) return 0;
    if (attacker.attack === MOVE_FIREBALL) return 0; // the projectile does the hitting
    const data = moveData(attacker.def, attacker.attack);
    if (attacker.attackTime < data.startup || attacker.attackTime > data.startup + data.active) return 0;
    const reach = BODY.width / 2 + data.range;
    const hx = attacker.facing === 1 ? attacker.x + BODY.width / 2 : attacker.x - BODY.width / 2 - data.range;
    const hy = attacker.y - BODY.height + 8;
    const hh = BODY.height - 16;
    const v = bodyRect(victim);
    const uppercutLift = attacker.attack === MOVE_UPPERCUT ? 46 : 0;
    if (!overlaps(hx, hy - uppercutLift, data.range, hh + uppercutLift, v.x, v.y, v.w, v.h)) return 0;
    attacker.attackHasHit = true;
    const hitX = attacker.x + attacker.facing * reach * 0.6;
    const hitY = attacker.y - BODY.height * 0.55;
    return resolveHit(attacker, victim, data, hitX, hitY, false);
  }

  function updateProjectiles(dt) {
    let events = 0;
    for (const p of projectiles) {
      if (!p.active) continue;
      p.x += p.dir * PROJECTILE.speed * dt;
      if (p.x < -60 || p.x > FIELD.width + 60) { p.active = false; continue; }
      const victim = fighters[1 - p.owner];
      if (victim.state === 'ko') continue;
      const v = bodyRect(victim);
      if (overlaps(p.x - PROJECTILE.width / 2, p.y - PROJECTILE.height / 2, PROJECTILE.width, PROJECTILE.height, v.x, v.y, v.w, v.h)) {
        p.active = false;
        events |= resolveHit(fighters[p.owner], victim, p.move, p.x, p.y, true);
        if (state.phase !== PHASE_FIGHT) return events;
      }
    }
    return events;
  }

  function separateFighters() {
    const a = fighters[0];
    const b = fighters[1];
    if (a.state === 'ko' || b.state === 'ko') return;
    const minGap = BODY.width * 0.8;
    const gap = b.x - a.x;
    if (Math.abs(gap) >= minGap) return;
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x = Math.min(WALK_MAX_X, Math.max(WALK_MIN_X, a.x - dir * push));
    b.x = Math.min(WALK_MAX_X, Math.max(WALK_MIN_X, b.x + dir * push));
  }

  function updateFx(dt) {
    for (const s of fx) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) { s.active = false; continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.kind === 'spark') s.vy += 500 * dt;
    }
    for (const e of embers) {
      e.y -= e.speed * dt;
      e.x += Math.sin(state.time * e.sway + e.phase) * 12 * dt;
      if (e.y < -8) { e.y = FIELD.height + 8; e.x = random() * FIELD.width; }
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 26 * dt);
  }

  /**
   * One fixed step. `input1` / `input2` are per-fighter inputs (see
   * emptyInput). Returns bit flags of what happened this step.
   */
  function step(dt, input1, input2) {
    let events = 0;
    state.time += dt;
    updateFx(dt);
    if (state.phase === PHASE_INTRO) {
      state.phaseTime += dt;
      if (state.phaseTime >= INTRO_SECONDS) {
        state.phase = PHASE_FIGHT;
        state.phaseTime = 0;
      }
      return events;
    }
    if (state.phase === PHASE_ROUND_END) {
      state.phaseTime += dt;
      for (const f of fighters) updateFighter(f, fighters[1 - f.index], emptyInput(), dt);
      if (state.phaseTime >= ROUND_END_SECONDS) nextRound();
      return events;
    }
    if (state.phase === PHASE_MATCH_END) {
      state.phaseTime += dt;
      for (const f of fighters) updateFighter(f, fighters[1 - f.index], emptyInput(), dt);
      return events;
    }
    // PHASE_FIGHT
    state.timer -= dt;
    events |= updateFighter(fighters[0], fighters[1], input1, dt) || 0;
    events |= updateFighter(fighters[1], fighters[0], input2, dt) || 0;
    separateFighters();
    if (state.phase === PHASE_FIGHT) {
      events |= checkAttackHit(fighters[0], fighters[1]);
      if (state.phase === PHASE_FIGHT) events |= checkAttackHit(fighters[1], fighters[0]);
    }
    if (state.phase === PHASE_FIGHT) events |= updateProjectiles(dt);
    if (state.phase === PHASE_FIGHT && state.timer <= 0) {
      state.timer = 0;
      const [a, b] = fighters;
      if (a.health === b.health) {
        // A drawn round is replayed, no round awarded.
        endRound(-1);
      } else {
        endRound(a.health > b.health ? 0 : 1);
      }
      events |= EVENT_ROUND_END;
    }
    if (state.phase === PHASE_ROUND_END) events |= EVENT_ROUND_END;
    return events;
  }

  reset();
  return { state, reset, startMatch, step };
}
