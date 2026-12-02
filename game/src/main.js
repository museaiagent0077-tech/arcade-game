// Prism Panic — bootstrap and game loop. One job: own the canvas, run the
// clock, and move the world between its screens. The simulation lives in
// world.js, the drawing in render.js; this file only wires them together.
import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';
import { createWorld, startGame, updateWorld, updateWaveClear, cyclePrism } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;
const shot = params.get('shot');

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();

if (shot) {
  applyShot(world, shot);
  // A shot is a still frame: draw once and stop, so the screenshot is stable.
  render(ctx, world);
} else {
  let last = performance.now();
  let prevLives = world.lives;
  let prevScore = world.score;
  let prevScreen = world.screen;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    // Screen transitions from keys and clicks.
    if (world.screen === 'title') {
      if (input.takeAnyKey() || input.takeClick()) {
        audio.unlock();
        startGame(world);
      }
    } else if (world.screen === 'gameover') {
      if (input.takeCode('KeyR') || input.takeClick()) {
        audio.unlock();
        startGame(world);
      }
    } else if (world.screen === 'playing') {
      if (input.takeCode('KeyP')) {
        world.screen = 'paused';
      }
    } else if (world.screen === 'paused') {
      if (input.takeCode('KeyP')) {
        world.screen = 'playing';
      }
    }

    if (world.screen === 'playing') {
      updateWorld(world, dt, input);
    } else if (world.screen === 'waveclear') {
      updateWaveClear(world, dt);
    } else {
      // Title, game-over and pause screens still age particles, stars and
      // the clock; the simulation itself only runs while playing.
      updateWorld(world, dt, input);
    }

    // Sound cues from what changed this frame.
    if (world.lives < prevLives) audio.wrong();
    else if (world.score > prevScore && world.screen === 'playing') audio.catch(world.combo);
    if (world.screen === 'waveclear' && prevScreen === 'playing') audio.waveClear();
    if (world.screen === 'gameover' && prevScreen !== 'gameover') audio.gameOver();
    prevLives = world.lives;
    prevScore = world.score;
    prevScreen = world.screen;

    render(ctx, world);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

// Keep the page honest about the game for screen readers.
const status = document.getElementById('status');
if (status) {
  status.textContent =
    'Prism Panic: slide the prism with the arrow keys or mouse, press Space to change its colour. ' +
    'Catch orbs that match the prism colour, dodge the rest.';
}
