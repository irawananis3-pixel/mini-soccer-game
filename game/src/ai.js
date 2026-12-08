// Kampung Kickoff — team AI.
// One controlled player (home team); everyone else plays by roles:
// goalkeeper guards the line, the nearest outfielders press the ball,
// the rest hold a formation that slides toward the ball.
import { PITCH, GOAL_Y0, GOAL_Y1, TUNING } from './config.js';
import { movePlayer, touchBall } from './physics.js';

function nearestTo(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function moveToward(p, tx, ty, dt, speed) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    movePlayer(p, 0, 0, dt, 0);
    return;
  }
  movePlayer(p, dx / d, dy / d, dt, speed);
}

// Opponent goal x for a team: home attacks right, away attacks left.
export function attackGoalX(team) {
  return team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}

export function stepAI(game, dt) {
  const { ball, players } = game;
  const home = players.filter((p) => p.team === 'home');
  const away = players.filter((p) => p.team === 'away');

  for (const team of ['home', 'away']) {
    const mates = team === 'home' ? home : away;
    const controlled = team === 'home' ? game.controlled : null;
    const goalX = attackGoalX(team);
    const ownGoalX = team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
    const chaser = nearestTo(mates.filter((p) => p.role !== 'GK'), ball.x, ball.y);

    for (const p of mates) {
      if (p === controlled) continue;
      p.kickTimer = Math.max(0, p.kickTimer - dt);

      if (p.role === 'GK') {
        // Guard the line: track the ball's y, rush out when it is close.
        const guardX = ownGoalX + (team === 'home' ? 26 : -26);
        const ballClose = Math.abs(ball.x - ownGoalX) < 190 && Math.abs(ball.y - p.y) < 130;
        if (ballClose && ball.z < 30) {
          moveToward(p, ball.x, ball.y, dt, TUNING.gkSpeed);
        } else {
          const targetY = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.35;
          moveToward(p, guardX, targetY, dt, TUNING.gkSpeed * 0.7);
        }
        // Clear the ball when it is at the keeper's feet.
        if (touchBall(p, ball, dt) && p.kickTimer <= 0) {
          clearBall(p, ball, team);
          p.kickTimer = TUNING.kickCooldown + 0.4;
        }
        continue;
      }

      const isChaser = p === chaser;
      const ballLoose = ball.lastTouch !== team || isChaser;
      if (isChaser && ballLoose) {
        // Press the ball; shoot when close to the opponent goal.
        moveToward(p, ball.x, ball.y, dt, TUNING.aiSpeed);
        const distGoal = Math.hypot(goalX - ball.x, PITCH.y + PITCH.h / 2 - ball.y);
        if (touchBall(p, ball, dt) && p.kickTimer <= 0) {
          if (distGoal < 300) {
            shootBall(p, ball, team);
          } else {
            // Dribble forward: a small nudge toward the goal.
            ball.vx += (goalX - ball.x) * 0.4;
            ball.vy += (PITCH.y + PITCH.h / 2 - ball.y) * 0.2;
          }
          p.kickTimer = TUNING.kickCooldown;
        }
      } else {
        // Hold formation, shifted toward the ball.
        const shift = (ball.x - (PITCH.x + PITCH.w / 2)) * 0.25;
        const tx = p.homeX + shift * (team === 'home' ? 1 : -1) * 0.4;
        const ty = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.18;
        moveToward(p, tx, ty, dt, TUNING.aiSpeed * 0.75);
        touchBall(p, ball, dt);
      }
    }
  }
}

export function shootBall(p, ball, team) {
  const goalX = attackGoalX(team);
  const goalY = PITCH.y + PITCH.h / 2 + (p.y < PITCH.y + PITCH.h / 2 ? -38 : 38);
  const dx = goalX - ball.x;
  const dy = goalY - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * TUNING.shootSpeed;
  ball.vy = (dy / d) * TUNING.shootSpeed;
  ball.vz = TUNING.shootRise;
  ball.lastTouch = team;
}

export function clearBall(p, ball, team) {
  const goalX = attackGoalX(team);
  const dx = goalX - ball.x;
  const dy = (PITCH.y + PITCH.h / 2) - ball.y + (ball.y < PITCH.y + PITCH.h / 2 ? -90 : 90);
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * 480;
  ball.vy = (dy / d) * 480;
  ball.vz = 120;
  ball.lastTouch = team;
}

// Best pass target: the teammate most in the direction the passer faces,
// preferring one up the pitch.
export function pickPassTarget(passer, mates) {
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === passer) continue;
    const dx = m.x - passer.x;
    const dy = m.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    const forward = (dx * passer.face) / d; // -1..1, how much up-pitch
    const score = forward * 1.4 + (d < 320 ? 0.6 : 0) - d / 900;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function passBall(passer, target, ball) {
  const dx = target.x - ball.x;
  const dy = target.y - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  // Lead the target slightly along its motion.
  const lead = 0.25;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const ldx = tx - ball.x;
  const ldy = ty - ball.y;
  const ld = Math.hypot(ldx, ldy) || 1;
  ball.vx = (ldx / ld) * TUNING.passSpeed;
  ball.vy = (ldy / ld) * TUNING.passSpeed;
  ball.vz = 0;
  ball.lastTouch = passer.team;
}
