// Gobble's Great Escape — boot and the one loop.
// One job: read input every frame, advance the world in fixed 1/60 s steps, paint
// what is there, and move between the screens: title, play, paused, caught, escaped.
// Sounds fire on the world's events; the status line announces screen changes.
//
// ?seed=N fixes the run's randomness. ?shot=title|play|caught|escaped (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { LIVES } from './config.js';
import { mulberry32 } from './random.js';
import {
  EVENT_CAUGHT, EVENT_CORN, EVENT_ESCAPED, EVENT_FARMER_CLOSE, EVENT_FEATHER,
  EVENT_FLAP_USED, EVENT_HIT, EVENT_STAGE, createWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_FLAP, ACTION_PAUSE, createInput } from './input.js';
import {
  SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { createSoundBank } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(mulberry32(seed));
const renderer = createRenderer(canvas);
const sounds = createSoundBank();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = 0;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    sounds.unlock();
    announce(`Running! ${LIVES} lives. Reach 1200 metres to escape.`);
  }

  function endRun(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
    if (world.state.score > best) best = world.state.score;
    if (escaped) sounds.escapeFanfare();
    else sounds.caughtGroan();
    announce(
      escaped
        ? `Escaped! Score ${world.state.score}. Best ${best}.`
        : `Caught! Score ${world.state.score}. Best ${best}.`,
    );
  }

  function handleEvents(events) {
    if (events & EVENT_FLAP_USED) sounds.flap();
    if (events & EVENT_CORN) sounds.pickup(false);
    if (events & EVENT_FEATHER) sounds.pickup(true);
    if (events & EVENT_HIT) {
      sounds.hit();
      announce(
        world.state.lives === 1
          ? 'Hit! 1 life left — the farmer is closing in.'
          : `Hit! ${world.state.lives} lives left.`,
      );
    }
    if (events & EVENT_FARMER_CLOSE) {
      sounds.farmerClose();
      announce('The farmer is right behind you — sprint!');
    }
    if (events & EVENT_STAGE) announce(`Now in ${world.state.stageIndex === 3 ? 'the Forest Edge' : 'a new stage'}.`);
    if (events & EVENT_CAUGHT) endRun(false);
    else if (events & EVENT_ESCAPED) endRun(true);
  }

  function handleActions(actions) {
    const onMenu = screen === SCREEN_TITLE || screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED;
    if ((actions & (ACTION_CONFIRM | ACTION_FLAP)) && onMenu) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Running.');
    }
  }

  function step(flap) {
    const pointerClientY = input.pointerHeight();
    const controls = {
      steer: input.steer(),
      ducking: input.ducking(),
      flap,
      pointerY: pointerClientY === null ? null : renderer.toViewY(pointerClientY),
    };
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { steer: 0, ducking: false, flap: false, pointerY: null }, true);
      return;
    }
    const events = world.step(STEP, controls, false);
    handleEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Actions are taken once per frame: the flap applies to the first step only,
    // so a press between frames is never lost and never counted twice.
    const actions = input.takeActions();
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      let flap = Boolean(actions & ACTION_FLAP);
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(flap);
        flap = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // M mutes the synthesised sounds; it is a plain key, not an action flag.
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') announce(sounds.toggleMute() ? 'Sound muted.' : 'Sound on.');
  });

  // A read-only handle for play-testing in a browser (and for the ?shot= scenes):
  // the world state and the current screen, nothing that changes the game.
  window.__gobble = { world, screen: () => screen, best: () => best };

  announce("Gobble's Great Escape. Press Enter or click to run from the farmer.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
