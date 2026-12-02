// Prism Panic — the renderer. One job: turn the world's numbers into
// pictures on the canvas. It never changes the simulation; it only reads
// it. Every sprite is drawn from primitives, so the game ships no images.
import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  PADDLE_WIDTH,
  PADDLE_HEIGHT,
  PADDLE_Y,
  ORB_COLORS,
  ORB_GLOW,
  PADDLE_COLORS,
} from './config.js';
import { currentColor, shakeOffset } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, '#0b1026');
  grad.addColorStop(0.55, '#141a38');
  grad.addColorStop(1, '#1d1440');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  for (const star of world.stars) {
    const alpha = 0.35 + 0.55 * Math.abs(Math.sin(star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOrb(ctx, orb) {
  const color = ORB_COLORS[orb.color];
  ctx.save();
  ctx.translate(orb.x, orb.y);
  ctx.shadowColor = ORB_GLOW[orb.color];
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, orb.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // A spinning inner facet makes the orb read as a prism shard, not a ball.
  ctx.rotate(orb.spin);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-orb.radius * 0.55, 0);
  ctx.lineTo(orb.radius * 0.55, 0);
  ctx.moveTo(0, -orb.radius * 0.55);
  ctx.lineTo(0, orb.radius * 0.55);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(-orb.radius * 0.32, -orb.radius * 0.32, orb.radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPaddle(ctx, world) {
  const color = ORB_COLORS[currentColor(world)];
  const x = world.paddle.x - PADDLE_WIDTH / 2;
  const y = PADDLE_Y - PADDLE_HEIGHT / 2;
  ctx.save();
  ctx.shadowColor = ORB_GLOW[currentColor(world)];
  ctx.shadowBlur = 22;
  ctx.fillStyle = color;
  roundRect(ctx, x, y, PADDLE_WIDTH, PADDLE_HEIGHT, 9);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Facet lines across the prism face.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + PADDLE_WIDTH * 0.33, y + 3);
  ctx.lineTo(x + PADDLE_WIDTH * 0.33, y + PADDLE_HEIGHT - 3);
  ctx.moveTo(x + PADDLE_WIDTH * 0.66, y + 3);
  ctx.lineTo(x + PADDLE_WIDTH * 0.66, y + PADDLE_HEIGHT - 3);
  ctx.stroke();
  // The colour the prism currently wears, as a small gem on its face.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(world.paddle.x, PADDLE_Y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Top bar: lives in the left corner, score centred, wave on the right.
  ctx.fillStyle = 'rgba(6, 8, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, 52);
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ff5c7a';
  let hearts = '';
  for (let i = 0; i < 3; i++) hearts += i < world.lives ? '♥ ' : '♡ ';
  ctx.fillText(hearts.trim(), 18, 27);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`SCORE ${world.score}`, VIEW_WIDTH / 2, 27);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, VIEW_WIDTH - 18, 27);

  // Combo badge under the score while a streak is alive.
  if (world.combo > 1 && world.screen === 'playing') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`COMBO x${world.combo}  ·  STREAK ${world.streak}`, VIEW_WIDTH / 2, 72);
  }

  // The next colour in the cycle, as a hint strip under the bar.
  const next = PADDLE_COLORS[(world.paddle.colorIndex + 1) % PADDLE_COLORS.length];
  ctx.textAlign = 'left';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8b93b8';
  ctx.fillText('SPACE / CLICK: change prism colour', 18, 70);
  ctx.fillStyle = ORB_COLORS[next];
  ctx.beginPath();
  ctx.arc(268, 70, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawTitle(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRISM PANIC', VIEW_WIDTH / 2, 168);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Catch the colour you wear. Dodge the rest.', VIEW_WIDTH / 2, 222);

  ctx.fillStyle = '#cfe4ff';
  ctx.font = '19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('← → or mouse to slide the prism', VIEW_WIDTH / 2, 300);
  ctx.fillText('SPACE or click to change its colour', VIEW_WIDTH / 2, 332);
  ctx.fillText('Catch a matching orb: points. Catch a wrong one: a life.', VIEW_WIDTH / 2, 364);
  ctx.fillText('Let a matching orb slip past: a life. Streaks multiply points.', VIEW_WIDTH / 2, 396);

  // Three sample orbs above the paddle, showing the colour set.
  const sampleY = 470;
  PADDLE_COLORS.forEach((color, i) => {
    const x = VIEW_WIDTH / 2 + (i - 1) * 90;
    ctx.save();
    ctx.shadowColor = ORB_GLOW[color];
    ctx.shadowBlur = 16;
    ctx.fillStyle = ORB_COLORS[color];
    ctx.beginPath();
    ctx.arc(x, sampleY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS ENTER OR CLICK TO START', VIEW_WIDTH / 2, 560);
  ctx.globalAlpha = 1;
}

function drawWaveClear(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7cffb2';
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave} CLEAR!`, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Bonus +${50 * world.wave}   ·   Next wave incoming…`, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 24);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff5c7a';
  ctx.font = 'bold 56px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW_WIDTH / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.score}`, VIEW_WIDTH / 2, 292);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Wave reached: ${world.wave}   ·   Orbs caught: ${world.caught}   ·   Best streak: ${world.bestStreak}`, VIEW_WIDTH / 2, 340);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS R TO PLAY AGAIN', VIEW_WIDTH / 2, 420);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 6, 16, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press P to resume', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 52);
}

export function render(ctx, world) {
  const shake = shakeOffset(world);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawBackground(ctx, world);

  if (world.screen === 'title') {
    drawTitle(ctx, world);
  } else {
    for (const orb of world.orbs) drawOrb(ctx, orb);
    drawPaddle(ctx, world);
    drawParticles(ctx, world);
    drawFloaters(ctx, world);
    drawHud(ctx, world);
    if (world.screen === 'waveclear') drawWaveClear(ctx, world);
    if (world.screen === 'gameover') drawGameOver(ctx, world);
    if (world.screen === 'paused') drawPaused(ctx);
  }

  // A red edge flash while the player just lost a life.
  if (world.time < world.flashUntil) {
    ctx.fillStyle = world.flashColor;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(-shake.x, -shake.y, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
