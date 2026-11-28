// Gobble's Great Escape — the rules and the state, no drawing, no browser in it.
// One job: the turkey, the farmer's chase, obstacles, pickups, spawning, collisions,
// score, lives, distance and the four stages. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react without the world
// knowing about screens or sound.

import {
  CORN_POINTS, ESCAPE_DISTANCE_M, FARMER, FEATHER_POINTS, GROUND_Y, INVULN_SECONDS,
  LIVES, PX_PER_M, RUN, STAGES, TURKEY, VIEW, stageFor,
} from './config.js';
import { pick, range } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_CAUGHT = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_CORN = 8;
export const EVENT_FEATHER = 16;
export const EVENT_STAGE = 32;
export const EVENT_FARMER_CLOSE = 64;
export const EVENT_FLAP_USED = 128;

// What each obstacle looks like to the collision test: w/h in view pixels, and whether
// touching it costs a life ('block') or only lets the farmer gain ground ('slow').
const OBSTACLE_SHAPES = {
  fence: { w: 26, h: 64, kind: 'block' },
  hay: { w: 72, h: 54, kind: 'block' },
  puddle: { w: 96, h: 14, kind: 'slow' },
  pumpkin: { w: 48, h: 42, kind: 'block' },
  pitchfork: { w: 30, h: 92, kind: 'block' },
  barrel: { w: 54, h: 58, kind: 'block' },
  oven: { w: 112, h: 102, kind: 'block' },
  knife: { w: 34, h: 96, kind: 'block' },
  pot: { w: 62, h: 46, kind: 'block' },
  rollingpin: { w: 66, h: 22, kind: 'block' },
  log: { w: 84, h: 42, kind: 'block' },
  bush: { w: 62, h: 48, kind: 'block' },
  stump: { w: 42, h: 38, kind: 'block' },
};

function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function createWorld(random) {
  const state = {
    time: 0,
    distanceM: 0,
    score: 0,
    corn: 0,
    feathers: 0,
    lives: LIVES,
    heat: 0, // 0 = farmer far behind, 1 = the farmer has the turkey
    speed: RUN.baseSpeed,
    stageIndex: 0,
    over: null, // null | 'caught' | 'escaped'
    turkey: { y: GROUND_Y, vy: 0, grounded: true, flaps: 0, invuln: 0, ducking: false },
    obstacles: [],
    pickups: [],
    nextSpawnIn: 420,
    warnedClose: false,
  };

  function reset() {
    state.time = 0;
    state.distanceM = 0;
    state.score = 0;
    state.corn = 0;
    state.feathers = 0;
    state.lives = LIVES;
    state.heat = 0;
    state.speed = RUN.baseSpeed;
    state.stageIndex = 0;
    state.over = null;
    state.turkey = { y: GROUND_Y, vy: 0, grounded: true, flaps: 0, invuln: 0, ducking: false };
    state.obstacles.length = 0;
    state.pickups.length = 0;
    state.nextSpawnIn = 420;
    state.warnedClose = false;
  }

  function currentStage() {
    return stageFor(state.distanceM);
  }

  function spawnObstacle() {
    const stage = currentStage();
    let type = pick(random, stage.obstacles);
    if (random() < stage.knifeChance) type = 'knife';
    const shape = OBSTACLE_SHAPES[type];
    const obstacle = {
      type,
      x: VIEW.width + 60,
      w: shape.w,
      h: shape.h,
      kind: shape.kind,
      hit: false,
      phase: random() * Math.PI * 2, // swing phase for the hanging knife / pitchfork
      swing: 0,
    };
    state.obstacles.push(obstacle);
    // A trail of corn sometimes arcs over the danger, rewarding the jump.
    if (random() < 0.4) {
      const arcTop = GROUND_Y - 150;
      for (let i = 0; i < 3; i += 1) {
        state.pickups.push({
          type: 'corn',
          x: obstacle.x + 10 + i * 44,
          y: i === 1 ? arcTop : arcTop + 46,
          taken: false,
        });
      }
    }
    if (random() < 0.05) {
      state.pickups.push({ type: 'feather', x: obstacle.x + 120, y: GROUND_Y - 190, taken: false });
    }
  }

  function turkeyBox() {
    const t = state.turkey;
    const h = t.ducking && t.grounded ? 24 : TURKEY.hitHeight;
    return {
      x: TURKEY.x - TURKEY.hitWidth / 2,
      y: t.y - h,
      w: TURKEY.hitWidth,
      h,
    };
  }

  function obstacleBox(o) {
    // The carving knife hangs from above and swings: its blade dips low, then rises.
    if (o.type === 'knife') {
      const dip = 46 + Math.sin(o.swing) * 44;
      return { x: o.x, y: GROUND_Y - o.h - 150 + dip, w: o.w, h: o.h };
    }
    return { x: o.x, y: GROUND_Y - o.h, w: o.w, h: o.h };
  }

  function step(dt, controls, attract) {
    let events = 0;
    const t = state.turkey;
    state.time += dt;
    if (t.invuln > 0) t.invuln -= dt;

    // Speed: the run gets faster with distance; Left dawdles, Right sprints.
    let speed = Math.min(RUN.maxSpeed, RUN.baseSpeed + state.distanceM * RUN.speedPerMetre);
    if (controls.steer < 0) speed = RUN.slowSpeed;
    else if (controls.steer > 0) speed = RUN.fastSpeed;
    if (attract) speed = RUN.baseSpeed * 0.7;
    state.speed = speed;

    // The farmer closes in while the turkey dawdles, falls back while it sprints.
    if (!attract) {
      if (controls.steer < 0) state.heat += FARMER.heatOnSlowPerSec * dt;
      else if (controls.steer > 0) state.heat -= FARMER.heatReliefOnFastPerSec * dt;
      state.heat = Math.max(0, Math.min(FARMER.catchHeat, state.heat));
      if (state.heat > 0.72 && !state.warnedClose) {
        state.warnedClose = true;
        events |= EVENT_FARMER_CLOSE;
      } else if (state.heat < 0.5) {
        state.warnedClose = false;
      }
    }

    // Turkey vertical movement: flap to jump (twice in the air), duck to drop fast,
    // or hold the pointer to glide toward its height.
    t.ducking = Boolean(controls.ducking);
    if (controls.pointerY !== null && controls.pointerY !== undefined) {
      const target = controls.pointerY;
      const centre = t.y - TURKEY.hitHeight / 2;
      t.vy = Math.max(-520, Math.min(520, (target - centre) * 8));
      if (t.vy < 0) t.grounded = false;
    } else {
      if (controls.flap) {
        if (t.grounded) {
          t.vy = TURKEY.jumpVelocity;
          t.grounded = false;
          t.flaps = 1;
          events |= EVENT_FLAP_USED;
        } else if (t.flaps < 2) {
          t.vy = TURKEY.doubleFlapVelocity;
          t.flaps = 2;
          events |= EVENT_FLAP_USED;
        }
      }
      if (!t.grounded) {
        t.vy += TURKEY.gravity * dt;
        if (t.ducking) t.vy += TURKEY.gravity * 0.8 * dt;
        t.vy = Math.min(TURKEY.maxFall, t.vy);
      }
    }
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.grounded = true;
      t.flaps = 0;
    }
    if (t.y < 60) {
      t.y = 60;
      t.vy = Math.max(0, t.vy);
    }

    if (!attract) {
      state.distanceM += (speed * dt) / PX_PER_M;
      const stage = stageFor(state.distanceM);
      const stageIndex = STAGES.indexOf(stage);
      if (stageIndex !== state.stageIndex) {
        state.stageIndex = stageIndex;
        events |= EVENT_STAGE;
      }
      if (state.distanceM >= ESCAPE_DISTANCE_M) {
        state.over = 'escaped';
        state.score = Math.floor(state.distanceM) + state.corn * CORN_POINTS + state.feathers * FEATHER_POINTS;
        return events | EVENT_ESCAPED;
      }
    }

    // Spawn and scroll obstacles and pickups.
    state.nextSpawnIn -= speed * dt;
    if (state.nextSpawnIn <= 0 && !attract) {
      spawnObstacle();
      const gap = Math.max(
        RUN.minSpawnGap,
        range(random, RUN.minSpawnGap, RUN.maxSpawnGap) - state.distanceM * RUN.spawnGapShrinkPerMetre,
      );
      state.nextSpawnIn = gap;
    }
    for (const o of state.obstacles) {
      o.x -= speed * dt;
      o.swing += dt * 2.4;
    }
    for (const p of state.pickups) p.x -= speed * dt;
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -80);
    state.pickups = state.pickups.filter((p) => p.x > -40 && !p.taken);

    // Collisions.
    const box = turkeyBox();
    for (const o of state.obstacles) {
      if (o.hit || t.invuln > 0) continue;
      const ob = obstacleBox(o);
      if (overlaps(box.x, box.y, box.w, box.h, ob.x, ob.y, ob.w, ob.h)) {
        o.hit = true;
        if (o.kind === 'slow') {
          state.heat = Math.min(FARMER.catchHeat, state.heat + 0.15);
          events |= EVENT_HIT;
        } else {
          state.lives -= 1;
          state.heat = Math.min(FARMER.catchHeat, state.heat + FARMER.heatOnHit);
          t.invuln = INVULN_SECONDS;
          events |= EVENT_HIT;
          if (state.lives <= 0) {
            state.over = 'caught';
            state.score = Math.floor(state.distanceM) + state.corn * CORN_POINTS + state.feathers * FEATHER_POINTS;
            return events | EVENT_CAUGHT;
          }
        }
      }
    }
    for (const p of state.pickups) {
      if (p.taken) continue;
      if (overlaps(box.x, box.y, box.w, box.h, p.x - 14, p.y - 14, 28, 28)) {
        p.taken = true;
        if (p.type === 'corn') {
          state.corn += 1;
          state.heat = Math.max(0, state.heat - FARMER.heatReliefOnCorn);
          events |= EVENT_CORN;
        } else {
          state.feathers += 1;
          events |= EVENT_FEATHER;
        }
      }
    }

    if (state.heat >= FARMER.catchHeat) {
      state.over = 'caught';
      state.score = Math.floor(state.distanceM) + state.corn * CORN_POINTS + state.feathers * FEATHER_POINTS;
      return events | EVENT_CAUGHT;
    }

    state.score = Math.floor(state.distanceM) + state.corn * CORN_POINTS + state.feathers * FEATHER_POINTS;
    return events;
  }

  reset();
  return { state, reset, step };
}
