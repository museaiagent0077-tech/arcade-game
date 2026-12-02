// Prism Panic — the simulation. One job: own the whole game state and
// advance it one fixed tick at a time. It knows nothing about pixels or
// sound; it only changes numbers, and the renderer reads those numbers.
//
// The rule, learned in ten seconds: orbs rain down in three colours.
// Your prism wears one colour. Catch the orbs that match it, dodge the
// rest. Catching a wrong colour costs a life. Letting a matching orb slip
// past costs a life. Streaks of clean catches multiply the points.
import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  PADDLE_WIDTH,
  PADDLE_HEIGHT,
  PADDLE_Y,
  PADDLE_SPEED,
  PADDLE_COLORS,
  ORB_RADIUS,
  ORB_BASE_SPEED,
  ORB_SPEED_PER_WAVE,
  ORB_COUNT_BASE,
  ORB_COUNT_PER_WAVE,
  ORB_SPAWN_INTERVAL,
  START_LIVES,
  CATCH_POINTS,
  DODGE_POINTS,
  WAVE_CLEAR_BONUS,
  COMBO_MAX,
  MATCH_STREAK_FOR_BONUS,
  SHAKE_MS,
  FLASH_MS,
} from './config.js';
import { mulberry32, pick, range } from './random.js';

export const SCREENS = ['title', 'playing', 'waveclear', 'gameover', 'paused'];

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = Array.from({ length: 90 }, () => ({
    x: rng() * VIEW_WIDTH,
    y: rng() * VIEW_HEIGHT,
    r: 0.6 + rng() * 1.7,
    twinkle: rng() * Math.PI * 2,
  }));

  const world = {
    screen: 'title',
    score: 0,
    lives: START_LIVES,
    wave: 1,
    combo: 1,
    streak: 0,
    bestStreak: 0,
    caught: 0,
    dodged: 0,
    paddle: { x: VIEW_WIDTH / 2, colorIndex: 0, targetX: VIEW_WIDTH / 2 },
    orbs: [],
    particles: [],
    floaters: [],
    spawnTimer: 0,
    toSpawn: 0,
    waveTimer: 0,
    shakeUntil: 0,
    flashUntil: 0,
    flashColor: '#ffffff',
    time: 0,
    stars,
    rng,
  };
  return world;
}

export function startGame(world) {
  world.screen = 'playing';
  world.score = 0;
  world.lives = START_LIVES;
  world.wave = 1;
  world.combo = 1;
  world.streak = 0;
  world.bestStreak = 0;
  world.caught = 0;
  world.dodged = 0;
  world.orbs = [];
  world.particles = [];
  world.floaters = [];
  world.paddle.x = VIEW_WIDTH / 2;
  world.paddle.targetX = VIEW_WIDTH / 2;
  world.paddle.colorIndex = 0;
  beginWave(world);
}

function beginWave(world) {
  world.toSpawn = ORB_COUNT_BASE + (world.wave - 1) * ORB_COUNT_PER_WAVE;
  world.spawnTimer = 0.4;
  world.waveTimer = 0;
}

export function cyclePrism(world) {
  world.paddle.colorIndex = (world.paddle.colorIndex + 1) % PADDLE_COLORS.length;
  burst(world, world.paddle.x, PADDLE_Y - 6, currentColor(world), 6);
}

export function currentColor(world) {
  return PADDLE_COLORS[world.paddle.colorIndex];
}

function spawnOrb(world) {
  const speed = ORB_BASE_SPEED + (world.wave - 1) * ORB_SPEED_PER_WAVE;
  const color = pick(world.rng, PADDLE_COLORS);
  // Spawn lanes stay inside the playfield with a margin for the orb radius.
  const x = range(world.rng, ORB_RADIUS + 8, VIEW_WIDTH - ORB_RADIUS - 8);
  world.orbs.push({
    x,
    y: -ORB_RADIUS,
    vy: speed * range(world.rng, 0.9, 1.25),
    vx: range(world.rng, -18, 18),
    color,
    radius: ORB_RADIUS,
    spin: range(world.rng, 0, Math.PI * 2),
    spinSpeed: range(world.rng, -2.4, 2.4),
    wobble: range(world.rng, 0, Math.PI * 2),
  });
  world.toSpawn -= 1;
}

function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const speed = 60 + world.rng() * 180;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: 0.45 + world.rng() * 0.35,
      maxLife: 0.8,
      color,
      size: 2 + world.rng() * 3.5,
    });
  }
}

function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

function loseLife(world, reason) {
  world.lives -= 1;
  world.combo = 1;
  world.streak = 0;
  world.shakeUntil = world.time + SHAKE_MS / 1000;
  world.flashUntil = world.time + FLASH_MS / 1000;
  world.flashColor = '#ff2e4d';
  burst(world, world.paddle.x, PADDLE_Y, '#ff2e4d', 18);
  floater(world, world.paddle.x, PADDLE_Y - 44, reason, '#ff8fa3');
  if (world.lives <= 0) {
    world.lives = 0;
    world.screen = 'gameover';
    world.orbs = [];
  }
}

function onCatch(world, orb) {
  const color = currentColor(world);
  if (orb.color === color) {
    world.streak += 1;
    world.bestStreak = Math.max(world.bestStreak, world.streak);
    world.combo = Math.min(COMBO_MAX, 1 + Math.floor(world.streak / MATCH_STREAK_FOR_BONUS));
    const gained = CATCH_POINTS * world.combo * world.wave;
    world.score += gained;
    world.caught += 1;
    burst(world, orb.x, orb.y, orb.color, 10);
    floater(world, orb.x, orb.y - 18, `+${gained}`, '#ffffff');
  } else {
    loseLife(world, 'WRONG COLOUR!');
  }
}

function onFloor(world, orb) {
  if (orb.color === currentColor(world)) {
    loseLife(world, 'MISSED A MATCH!');
  } else {
    world.dodged += 1;
    world.score += DODGE_POINTS;
  }
}

export function updateWorld(world, dt, input) {
  world.time += dt;
  const now = world.time;

  // Particles and floaters always animate, even on the title screen.
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const s of world.stars) s.twinkle += dt * 2;

  if (world.screen !== 'playing') return;

  // --- paddle movement: mouse steers, keys nudge, both clamp to the walls.
  const axis = input.axis();
  if (axis !== 0) {
    world.paddle.x += axis * PADDLE_SPEED * dt;
    world.paddle.targetX = world.paddle.x;
  } else if (input.pointerX() !== null) {
    world.paddle.targetX = input.pointerX();
    const diff = world.paddle.targetX - world.paddle.x;
    world.paddle.x += diff * Math.min(1, dt * 18);
  }
  const half = PADDLE_WIDTH / 2;
  world.paddle.x = Math.max(half, Math.min(VIEW_WIDTH - half, world.paddle.x));
  world.paddle.targetX = world.paddle.x;

  if (input.takeCycleRequest()) cyclePrism(world);

  // --- spawning
  world.waveTimer += dt;
  if (world.toSpawn > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnOrb(world);
      world.spawnTimer = ORB_SPAWN_INTERVAL;
    }
  }

  // --- orbs: fall, wobble, catch or floor.
  const paddleTop = PADDLE_Y - PADDLE_HEIGHT / 2;
  const paddleBottom = PADDLE_Y + PADDLE_HEIGHT / 2;
  const kept = [];
  for (const orb of world.orbs) {
    orb.wobble += dt * 3;
    orb.spin += orb.spinSpeed * dt;
    orb.y += orb.vy * dt;
    orb.x += (orb.vx + Math.sin(orb.wobble) * 22) * dt;
    if (orb.x < orb.radius) orb.x = orb.radius;
    if (orb.x > VIEW_WIDTH - orb.radius) orb.x = VIEW_WIDTH - orb.radius;

    const hitsPaddle =
      orb.y + orb.radius >= paddleTop &&
      orb.y - orb.radius <= paddleBottom &&
      Math.abs(orb.x - world.paddle.x) <= half + orb.radius * 0.6;
    if (hitsPaddle) {
      onCatch(world, orb);
      if (world.screen !== 'playing') return;
      continue;
    }
    if (orb.y - orb.radius > VIEW_HEIGHT) {
      onFloor(world, orb);
      if (world.screen !== 'playing') return;
      continue;
    }
    kept.push(orb);
  }
  world.orbs = kept;

  // --- wave cleared: every orb spawned has been resolved.
  if (world.toSpawn === 0 && world.orbs.length === 0) {
    const bonus = WAVE_CLEAR_BONUS * world.wave;
    world.score += bonus;
    floater(world, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 40, `WAVE ${world.wave} CLEAR  +${bonus}`, '#7CFFB2');
    world.screen = 'waveclear';
    world.waveTimer = 0;
  }
}

export function updateWaveClear(world, dt) {
  world.time += dt;
  world.waveTimer += dt;
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  if (world.waveTimer > 1.6) {
    world.wave += 1;
    world.screen = 'playing';
    beginWave(world);
  }
}

export function shakeOffset(world) {
  if (world.time > world.shakeUntil) return { x: 0, y: 0 };
  const mag = 7;
  return {
    x: (world.rng() - 0.5) * 2 * mag,
    y: (world.rng() - 0.5) * 2 * mag,
  };
}
