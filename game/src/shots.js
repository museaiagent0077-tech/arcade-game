// Prism Panic — screenshot shots. One job: put the world into a fixed,
// seeded state for each named shot, so the three screenshots are real
// renders of the game's own code and identical on every run.
//
//   ?shot=start — the title screen
//   ?shot=play  — mid-wave 2, score 340, two lives left, orbs in the air
//   ?shot=end   — the game-over screen with a final score
import { VIEW_WIDTH, PADDLE_COLORS } from './config.js';
import { startGame } from './world.js';
import { range, pick } from './random.js';

export function applyShot(world, shot) {
  if (shot === 'start') {
    world.screen = 'title';
    return;
  }
  if (shot === 'play') {
    startGame(world);
    world.screen = 'playing';
    world.wave = 2;
    world.score = 340;
    world.lives = 2;
    world.combo = 3;
    world.streak = 6;
    world.caught = 14;
    world.paddle.colorIndex = 2; // cyan
    world.paddle.x = VIEW_WIDTH * 0.42;
    // Seven orbs scattered mid-flight, deterministic from the seed.
    world.orbs = [];
    world.toSpawn = 3;
    for (let i = 0; i < 7; i++) {
      world.orbs.push({
        x: range(world.rng, 60, VIEW_WIDTH - 60),
        y: 90 + i * 62 + range(world.rng, -14, 14),
        vy: 150 + i * 9,
        vx: range(world.rng, -14, 14),
        color: pick(world.rng, PADDLE_COLORS),
        radius: 15,
        spin: range(world.rng, 0, Math.PI * 2),
        spinSpeed: range(world.rng, -2, 2),
        wobble: range(world.rng, 0, Math.PI * 2),
      });
    }
    return;
  }
  if (shot === 'end') {
    startGame(world);
    world.screen = 'gameover';
    world.score = 1270;
    world.wave = 4;
    world.lives = 0;
    world.caught = 41;
    world.bestStreak = 11;
    world.orbs = [];
    return;
  }
  // Unknown shot: fall back to the title screen.
  world.screen = 'title';
}
