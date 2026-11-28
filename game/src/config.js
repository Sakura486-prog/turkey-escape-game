// Gobble's Great Escape — tuning and stage data.
// One job: every number that shapes how the game feels, in one place.

export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 468; // y of the ground line in view space
export const ESCAPE_DISTANCE_M = 1200; // metres to run before the turkey is free
export const PX_PER_M = 4.2; // world pixels per metre of distance

export const TURKEY = {
  x: 210, // the turkey stays near the left third; the world scrolls past
  width: 58,
  height: 52,
  hitWidth: 40, // forgiving hitbox, smaller than the drawn bird
  hitHeight: 36,
  gravity: 2100,
  jumpVelocity: -760,
  doubleFlapVelocity: -640,
  maxFall: 900,
};

export const RUN = {
  baseSpeed: 250, // px/s of world scroll at the start
  maxSpeed: 430,
  speedPerMetre: 0.14, // difficulty ramp: faster the further the run goes
  slowSpeed: 150, // holding Left: safer, but the farmer closes in
  fastSpeed: 470, // holding Right: riskier, but pulls away and scores faster
  minSpawnGap: 210,
  maxSpawnGap: 430,
  spawnGapShrinkPerMetre: 0.09,
};

export const FARMER = {
  heatOnHit: 0.34, // how much the farmer closes in when the turkey is hit
  heatOnSlowPerSec: 0.1, // creeping closer while the turkey dawdles
  heatReliefOnFastPerSec: 0.08, // pulling away while sprinting
  heatReliefOnCorn: 0.03, // a snack buys a little breathing room
  catchHeat: 1.0,
};

export const LIVES = 3;
export const INVULN_SECONDS = 1.4;
export const CORN_POINTS = 50;
export const FEATHER_POINTS = 150;

// The run crosses four places on the way out: farmyard, barn, kitchen, forest edge.
// Each stage re-skins the scenery and swaps which dangers show up.
export const STAGES = [
  {
    name: 'The Farmyard',
    fromM: 0,
    sky: ['#ffd98e', '#ffbe6e'],
    ground: '#c98f4e',
    grass: '#7fae4c',
    obstacles: ['fence', 'hay', 'puddle', 'pumpkin'],
    knifeChance: 0,
  },
  {
    name: 'The Barn',
    fromM: 300,
    sky: ['#f7c873', '#e89b52'],
    ground: '#a97a3f',
    grass: '#8a9a44',
    obstacles: ['hay', 'fence', 'pitchfork', 'barrel'],
    knifeChance: 0.06,
  },
  {
    name: 'The Kitchen',
    fromM: 600,
    sky: ['#f2b25c', '#d97b3f'],
    ground: '#8a5a34',
    grass: '#6f7f3a',
    obstacles: ['oven', 'knife', 'pot', 'rollingpin'],
    knifeChance: 0.22,
  },
  {
    name: 'The Forest Edge',
    fromM: 900,
    sky: ['#ffd27a', '#e08a4e'],
    ground: '#7d6b35',
    grass: '#5d8a3e',
    obstacles: ['log', 'bush', 'fence', 'stump'],
    knifeChance: 0.1,
  },
];

export function stageFor(distanceM) {
  let stage = STAGES[0];
  for (const s of STAGES) if (distanceM >= s.fromM) stage = s;
  return stage;
}
