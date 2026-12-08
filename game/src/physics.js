// Kampung Kickoff — ball + player physics.
// The ball has a fake height (z): shots rise, the ball falls back with
// gravity, and a high ball cannot be dribbled or score under the bar.
import { PITCH, GOAL, GOAL_Y0, GOAL_Y1, PLAYER_R, BALL_R, TUNING } from './config.js';

export function makeBall() {
  return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, lastTouch: null };
}

export function makePlayer(team, role, x, y) {
  return {
    team, role, x, y, vx: 0, vy: 0,
    face: team === 'home' ? 1 : -1,
    stamina: 100,
    kickTimer: 0,
    homeX: x, homeY: y,
  };
}

export function clampToPitch(p, margin = PLAYER_R) {
  p.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, p.y));
}

export function movePlayer(p, dx, dy, dt, speed) {
  p.vx = dx * speed;
  p.vy = dy * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (dx !== 0 || dy !== 0) p.face = dx !== 0 ? Math.sign(dx) : p.face;
  clampToPitch(p);
}

// Ball vs player: dribble push. Returns true if the player touched the ball.
export function touchBall(p, ball, dt) {
  if (ball.z > 30) return false; // a high ball flies over everyone's head
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const dist = Math.hypot(dx, dy);
  const minDist = PLAYER_R + BALL_R;
  if (dist >= minDist || dist === 0) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  // Push the ball out of the player and give it the player's motion.
  ball.x = p.x + nx * minDist;
  ball.y = p.y + ny * minDist;
  const push = Math.hypot(p.vx, p.vy) * TUNING.dribblePush + 40;
  ball.vx = nx * push + p.vx * 0.6;
  ball.vy = ny * push + p.vy * 0.6;
  ball.lastTouch = p.team;
  return true;
}

export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= TUNING.gravity * dt;
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  const damp = Math.exp(-TUNING.ballFriction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > TUNING.ballMaxSpeed) {
    ball.vx = (ball.vx / speed) * TUNING.ballMaxSpeed;
    ball.vy = (ball.vy / speed) * TUNING.ballMaxSpeed;
  }
  // Walls: bounce everywhere except the two goal mouths.
  const top = PITCH.y + BALL_R;
  const bottom = PITCH.y + PITCH.h - BALL_R;
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
  const left = PITCH.x + BALL_R;
  const right = PITCH.x + PITCH.w - BALL_R;
  const inMouth = ball.y > GOAL_Y0 && ball.y < GOAL_Y1;
  if (ball.x < left && !inMouth) {
    ball.x = left;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }
  if (ball.x > right && !inMouth) {
    ball.x = right;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  }
}

// Goal check: the ball's centre fully crossed a goal line inside the
// mouth and below the crossbar. Returns the team that scored:
// the left goal belongs to home (they defend it), the right to away.
export function goalScorer(ball) {
  if (ball.z > TUNING.crossbarZ) return null;
  if (ball.y <= GOAL_Y0 || ball.y >= GOAL_Y1) return null;
  if (ball.x < PITCH.x - GOAL.depth) return 'away';
  if (ball.x > PITCH.x + PITCH.w + GOAL.depth) return 'home';
  return null;
}

export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER_R * 2;
      if (dist > 0 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        clampToPitch(a);
        clampToPitch(b);
      }
    }
  }
}
