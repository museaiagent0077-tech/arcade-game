// Prism Panic — tuning constants. One file, one job: every number the
// game balances on lives here, so a wave can be retuned without touching
// the simulation or the renderer.
export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 640;

export const PADDLE_WIDTH = 132;
export const PADDLE_HEIGHT = 18;
export const PADDLE_Y = VIEW_HEIGHT - 56;
export const PADDLE_SPEED = 560; // pixels per second, keyboard
export const PADDLE_COLORS = ['ember', 'gold', 'cyan'];

export const ORB_COLORS = {
  ember: '#ff4d6d',
  gold: '#ffc53d',
  cyan: '#37e0ff',
};

export const ORB_GLOW = {
  ember: 'rgba(255, 77, 109, 0.55)',
  gold: 'rgba(255, 197, 61, 0.55)',
  cyan: 'rgba(55, 224, 255, 0.55)',
};

export const ORB_RADIUS = 15;
export const ORB_BASE_SPEED = 118; // px/s at wave 1
export const ORB_SPEED_PER_WAVE = 26;
export const ORB_COUNT_BASE = 6; // orbs in wave 1
export const ORB_COUNT_PER_WAVE = 2;
export const ORB_SPAWN_INTERVAL = 0.62; // seconds between spawns

export const START_LIVES = 3;
export const CATCH_POINTS = 10;
export const DODGE_POINTS = 1;
export const WAVE_CLEAR_BONUS = 50;
export const COMBO_MAX = 5; // multiplier cap
export const MATCH_STREAK_FOR_BONUS = 3;

export const SHAKE_MS = 160;
export const FLASH_MS = 120;
