// Gobble's Great Escape — the screenshot scenes behind ?shot=title|play|caught|escaped.
// One job: stage one fixed, repeatable frame of the real game for a screenshot.
// Each scene sets the world's real state (distance, lives, heat, obstacles, pickups,
// the turkey's pose) and the renderer paints it exactly as it paints live play,
// so the shot is a true render of the game's own code. ?seed=N is accepted for
// symmetry with the starter and ignored: the scenes are hand-staged, not random.

import { GROUND_Y } from './config.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function stageRun(state, { distanceM, score, corn, feathers, lives, heat, time }) {
  state.time = time;
  state.distanceM = distanceM;
  state.score = score;
  state.corn = corn;
  state.feathers = feathers;
  state.lives = lives;
  state.heat = heat;
  state.over = null;
  state.obstacles.length = 0;
  state.pickups.length = 0;
}

export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'title') {
    state.time = 1.2;
    return { screen: SCREEN_TITLE, best: 1240 };
  }
  if (name === 'play') {
    // Mid-run in the kitchen: the turkey mid-jump over a hay bale, the oven ahead,
    // the carving knife swinging, the farmer closing in behind.
    stageRun(state, { distanceM: 648, score: 948, corn: 6, feathers: 1, lives: 3, heat: 0.62, time: 3.4 });
    state.turkey.y = GROUND_Y - 92;
    state.turkey.vy = -320;
    state.turkey.grounded = false;
    state.turkey.flaps = 1;
    state.obstacles.push(
      { type: 'hay', x: 520, w: 72, h: 54, kind: 'block', hit: false, phase: 0, swing: 1.2 },
      { type: 'knife', x: 660, w: 34, h: 96, kind: 'block', hit: false, phase: 0, swing: 0.6 },
      { type: 'oven', x: 800, w: 112, h: 102, kind: 'block', hit: false, phase: 0, swing: 2.1 },
    );
    state.pickups.push(
      { type: 'corn', x: 520, y: GROUND_Y - 150, taken: false },
      { type: 'corn', x: 564, y: GROUND_Y - 190, taken: false },
      { type: 'corn', x: 608, y: GROUND_Y - 150, taken: false },
      { type: 'feather', x: 880, y: GROUND_Y - 200, taken: false },
    );
    return { screen: SCREEN_PLAY, best: 1240 };
  }
  if (name === 'caught') {
    stageRun(state, { distanceM: 812, score: 1012, corn: 4, feathers: 0, lives: 0, heat: 1, time: 1.0 });
    state.over = 'caught';
    state.turkey.y = GROUND_Y;
    state.turkey.grounded = true;
    return { screen: SCREEN_CAUGHT, best: 1240 };
  }
  if (name === 'escaped') {
    stageRun(state, { distanceM: 1200, score: 1980, corn: 14, feathers: 2, lives: 2, heat: 0.12, time: 1.0 });
    state.over = 'escaped';
    state.turkey.y = GROUND_Y;
    state.turkey.grounded = true;
    return { screen: SCREEN_ESCAPED, best: 1980 };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
