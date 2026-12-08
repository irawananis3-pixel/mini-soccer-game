// Kampung Kickoff — game loop and state machine.
// States: title -> play -> goal (pause) -> play ... -> fulltime.
// The home team is controlled (nearest-to-ball teammate, auto-switch);
// the away team and the other home players run on AI.
import { W, H, PITCH, MATCH_SECONDS, GOAL_PAUSE_SECONDS, TUNING } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { makeBall, makePlayer, stepBall, touchBall, goalScorer, separatePlayers, movePlayer, clampToPitch } from './physics.js';
import { stepAI, pickPassTarget, passBall, shootBall, attackGoalX } from './ai.js';
import { drawCrowd, drawPitch, drawPlayer, drawBall, drawScoreboard, drawBanner, drawTitle, drawFullTime, drawHint } from './render.js';
import { applyShot } from './shots.js';
import { FORMATION } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const audio = createAudio();

const game = {
  state: 'title',
  players: [],
  ball: makeBall(),
  score: { home: 0, away: 0 },
  clock: MATCH_SECONDS,
  goalTimer: 0,
  goalScorer: null,
  controlled: null,
  excitement: 0,
  time: 0,
  hintTimer: 0,
};

// Exposed for live play-testing (read-only inspection from a test driver).
window.__game = game;

function formationPlayers() {
  const players = [];
  for (const team of ['home', 'away']) {
    for (const spot of FORMATION) {
      const fx = team === 'home' ? spot.x : 1 - spot.x;
      const x = PITCH.x + fx * PITCH.w;
      const y = PITCH.y + spot.y * PITCH.h;
      const p = makePlayer(team, spot.role, x, y);
      p.homeX = x;
      p.homeY = y;
      players.push(p);
    }
  }
  return players;
}

function kickoff(scoringTeam) {
  game.players = formationPlayers();
  game.ball = makeBall();
  game.ball.x = PITCH.x + PITCH.w / 2;
  game.ball.y = PITCH.y + PITCH.h / 2;
  game.ball.lastTouch = scoringTeam === 'home' ? 'away' : 'home';
  // The team that conceded kicks off: put a forward on the ball.
  const kickoffTeam = scoringTeam === 'home' ? 'away' : 'home';
  const fw = game.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  fw.x = game.ball.x - (kickoffTeam === 'home' ? 24 : -24);
  fw.y = game.ball.y;
  game.controlled = game.players.find((p) => p.team === 'home' && p.role === 'FW');
  game.state = 'play';
}

function startMatch() {
  game.score = { home: 0, away: 0 };
  game.clock = MATCH_SECONDS;
  game.excitement = 0;
  kickoff(null);
  audio.unlock();
  audio.whistle(true);
  game.hintTimer = 6;
}

function nearestHomeToBall() {
  let best = null;
  let bestD = Infinity;
  for (const p of game.players) {
    if (p.team !== 'home' || p.role === 'GK') continue;
    const d = (p.x - game.ball.x) ** 2 + (p.y - game.ball.y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function stepPlay(dt) {
  game.clock -= dt;
  if (game.clock <= 0) {
    game.clock = 0;
    game.state = 'fulltime';
    audio.whistle(true);
    return;
  }

  // Controlled player: nearest home outfielder to the ball.
  const next = nearestHomeToBall();
  if (next) game.controlled = next;
  const c = game.controlled;

  // Movement + stamina.
  const mv = input.moveVector();
  const wantSprint = input.sprint() && c.stamina > 1;
  const speed = wantSprint ? TUNING.sprintSpeed : TUNING.walkSpeed;
  movePlayer(c, mv.x, mv.y, dt, speed);
  if (wantSprint && (mv.x !== 0 || mv.y !== 0)) {
    c.stamina = Math.max(0, c.stamina - TUNING.staminaDrain * dt);
  } else {
    c.stamina = Math.min(100, c.stamina + TUNING.staminaRegen * dt);
  }
  c.kickTimer = Math.max(0, c.kickTimer - dt);

  // Pass / shoot.
  if (input.consumePass() && c.kickTimer <= 0) {
    const mates = game.players.filter((p) => p.team === 'home');
    const target = pickPassTarget(c, mates);
    if (target) {
      passBall(c, target, game.ball);
      audio.pass();
      c.kickTimer = TUNING.kickCooldown;
    }
  }
  if (input.consumeShoot() && c.kickTimer <= 0) {
    // Aim: toward the mouse when it is on the pitch, else at the goal.
    const goalX = attackGoalX('home');
    let tx = goalX;
    let ty = PITCH.y + PITCH.h / 2 + (c.y < PITCH.y + PITCH.h / 2 ? -38 : 38);
    if (input.mouse.x > PITCH.x && input.mouse.x < PITCH.x + PITCH.w) {
      tx = input.mouse.x;
      ty = input.mouse.y;
    }
    const dx = tx - game.ball.x;
    const dy = ty - game.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    game.ball.vx = (dx / d) * TUNING.shootSpeed;
    game.ball.vy = (dy / d) * TUNING.shootSpeed;
    game.ball.vz = TUNING.shootRise;
    game.ball.lastTouch = 'home';
    audio.kick(1);
    c.kickTimer = TUNING.kickCooldown + 0.15;
  }
  // Click on the pitch also shoots toward the click.
  const click = input.consumeClick();
  if (click && c.kickTimer <= 0 && click.x > PITCH.x && click.x < PITCH.x + PITCH.w) {
    const dx = click.x - game.ball.x;
    const dy = click.y - game.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    game.ball.vx = (dx / d) * TUNING.shootSpeed;
    game.ball.vy = (dy / d) * TUNING.shootSpeed;
    game.ball.vz = TUNING.shootRise;
    game.ball.lastTouch = 'home';
    audio.kick(1);
    c.kickTimer = TUNING.kickCooldown + 0.15;
  }

  // Dribble touch for the controlled player.
  if (touchBall(c, game.ball, dt)) audio.kick(0.4);

  // Everyone else plays by AI.
  stepAI(game, dt);

  // Ball + separation + goal.
  stepBall(game.ball, dt);
  separatePlayers(game.players);
  const scorer = goalScorer(game.ball);
  if (scorer) {
    game.score[scorer] += 1;
    game.goalScorer = scorer;
    game.goalTimer = GOAL_PAUSE_SECONDS;
    game.state = 'goal';
    game.excitement = 1;
    audio.cheer();
    audio.whistle();
  }
  game.excitement = Math.max(0, game.excitement - dt * 0.4);
  game.hintTimer = Math.max(0, game.hintTimer - dt);
}

function step(dt) {
  game.time += dt;
  if (game.state === 'title') {
    if (input.consumeConfirm()) {
      audio.click();
      startMatch();
    }
    return;
  }
  if (game.state === 'play') {
    stepPlay(dt);
    return;
  }
  if (game.state === 'goal') {
    game.goalTimer -= dt;
    game.excitement = Math.max(0.4, game.excitement - dt * 0.25);
    // Let the ball settle in the net while the crowd celebrates.
    stepBall(game.ball, dt);
    if (game.goalTimer <= 0) {
      game.excitement = 0;
      kickoff(game.goalScorer);
    }
    return;
  }
  if (game.state === 'fulltime') {
    if (input.consumeConfirm()) {
      audio.click();
      startMatch();
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawCrowd(ctx, game.time, game.excitement);
  drawPitch(ctx);
  for (const p of game.players) drawPlayer(ctx, p, p === game.controlled && game.state === 'play', game.time);
  drawBall(ctx, game.ball);
  drawScoreboard(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game.time);
  if (game.state === 'goal') {
    const name = game.goalScorer === 'home' ? 'KAMPUNG FC' : 'PASAR UNITED';
    drawBanner(ctx, 'GOOOL!', `${name} mencetak gol — ${game.score.home} : ${game.score.away}`, game.goalTimer);
  }
  if (game.state === 'fulltime') drawFullTime(ctx, game);
  if (game.state === 'play' && game.hintTimer > 0) {
    drawHint(ctx, 'WASD gerak · X oper · Spasi / klik tembak · Shift lari cepat');
  }
}

// Screenshot mode: compose one frozen frame and draw it once.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = parseInt(params.get('seed') || '1', 10);
  applyShot(game, shot, seed);
  // Freeze at a moment the title prompt is fully visible (blink near peak).
  game.time = shot === 'start' ? 0.39 : 1.2;
  draw();
} else {
  game.players = formationPlayers();
  game.ball.x = PITCH.x + PITCH.w / 2;
  game.ball.y = PITCH.y + PITCH.h / 2;
  game.controlled = game.players.find((p) => p.team === 'home' && p.role === 'FW');
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
