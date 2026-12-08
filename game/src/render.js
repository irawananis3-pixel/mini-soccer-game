// Kampung Kickoff — all drawing: stands + crowd, pitch markings, goals,
// players, ball (with height shadow), scoreboard, banners and menus.
import { W, H, PITCH, GOAL, GOAL_Y0, GOAL_Y1, PLAYER_R, BALL_R, TEAMS, MATCH_SECONDS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function drawCrowd(ctx, time, excitement) {
  // Stands above and below the pitch: dark strips with coloured dots.
  // Excitement (0..1) makes the crowd jump after a goal.
  const strips = [
    { y: 0, h: PITCH.y - 8 },
    { y: PITCH.y + PITCH.h + 8, h: H - (PITCH.y + PITCH.h + 8) },
  ];
  const colours = ['#ffd23b', '#ff7b7b', '#7bd3ff', '#ffffff', '#9dff7b', '#ff9dff'];
  for (const strip of strips) {
    ctx.fillStyle = '#1d2b1d';
    ctx.fillRect(0, strip.y, W, strip.h);
    const cols = 46;
    const rows = 2;
    for (let i = 0; i < cols; i++) {
      for (let r = 0; r < rows; r++) {
        const x = 14 + i * ((W - 28) / cols);
        const y = strip.y + 12 + r * 18;
        const n = (i * 7 + r * 13) % colours.length;
        const jump = excitement > 0 ? Math.abs(Math.sin(time * 9 + i * 0.7)) * 7 * excitement : 0;
        ctx.fillStyle = colours[n];
        ctx.beginPath();
        ctx.arc(x, y - jump, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

export function drawPitch(ctx) {
  // Mowing stripes.
  const stripeW = PITCH.w / 12;
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3da33d' : '#359135';
    ctx.fillRect(PITCH.x + i * stripeW, PITCH.y, stripeW + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  // Boundary.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes + arcs, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? PITCH.x : PITCH.x + PITCH.w - 120;
    ctx.strokeRect(bx, PITCH.y + PITCH.h / 2 - 105, 120, 210);
    const gx = side === 0 ? PITCH.x + 62 : PITCH.x + PITCH.w - 62;
    ctx.strokeRect(side === 0 ? PITCH.x : PITCH.x + PITCH.w - 62, PITCH.y + PITCH.h / 2 - 52, 62, 104);
    ctx.beginPath();
    ctx.arc(gx, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Goals: white frames + net, outside the pitch lines.
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(gx, GOAL_Y0, GOAL.depth, GOAL_Y1 - GOAL_Y0);
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      const y = GOAL_Y0 + ((GOAL_Y1 - GOAL_Y0) / 4) * i;
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + GOAL.depth, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, GOAL_Y0, GOAL.depth, GOAL_Y1 - GOAL_Y0);
  }
}

export function drawPlayer(ctx, p, isControlled, time) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + PLAYER_R - 2, PLAYER_R - 2, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Number = role order.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(p.role, p.x, p.y + 0.5);
  // Controlled-player ring.
  if (isControlled) {
    const pulse = 2 + Math.sin(time * 5) * 1;
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 5 + pulse, 0, Math.PI * 2);
    ctx.stroke();
    // Direction tick.
    ctx.beginPath();
    ctx.moveTo(p.x + p.face * (PLAYER_R + 3), p.y - 8);
    ctx.lineTo(p.x + p.face * (PLAYER_R + 3), p.y + 8);
    ctx.stroke();
  }
  // Stamina bar over the controlled player.
  if (isControlled) {
    const w = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(p.x - w / 2, p.y - PLAYER_R - 12, w, 5);
    ctx.fillStyle = p.stamina > 30 ? '#7dff5e' : '#ff5e5e';
    ctx.fillRect(p.x - w / 2, p.y - PLAYER_R - 12, (w * p.stamina) / 100, 5);
  }
}

export function drawBall(ctx, ball) {
  // Shadow on the ground, shrinking as the ball rises.
  const lift = ball.z / 3;
  const shadowScale = Math.max(0.45, 1 - ball.z / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 5, BALL_R * shadowScale, 3.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball: white with a dark patch, growing slightly with height.
  const r = BALL_R * (1 + ball.z / 420);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x - 1.5, ball.y - lift - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

export function drawScoreboard(ctx, game) {
  const w = 300;
  const h = 40;
  const x = (W - w) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(10,18,10,0.85)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const clock = game.state === 'fulltime' ? 'FT' : fmtClock(game.clock);
  ctx.fillText(
    `${TEAMS.home.short}  ${game.score.home} : ${game.score.away}  ${TEAMS.away.short}    ${clock}`,
    W / 2, y + h / 2 + 1,
  );
  // Team colours at the board's ends.
  ctx.fillStyle = TEAMS.home.kit;
  ctx.fillRect(x + 8, y + 8, 14, h - 16);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.fillRect(x + w - 22, y + 8, 14, h - 16);
}

export function drawBanner(ctx, text, sub, time) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, 0.4 + time * 2);
  ctx.fillStyle = 'rgba(10,18,10,0.82)';
  roundRect(ctx, W / 2 - 260, H / 2 - 64, 520, 128, 16);
  ctx.fill();
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, H / 2 - 16);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px sans-serif';
    ctx.fillText(sub, W / 2, H / 2 + 34);
  }
  ctx.restore();
}

export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(8,20,8,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('KAMPUNG KICKOFF', W / 2, H / 2 - 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText('Kampung FC  vs  Pasar United  —  5 lawan 5, 2 menit', W / 2, H / 2 - 58);
  ctx.font = '19px sans-serif';
  ctx.fillStyle = '#c9f5c9';
  ctx.fillText('Gerak: WASD / panah      Oper: X      Tembak: Spasi / klik', W / 2, H / 2 - 20);
  ctx.fillText('Lari cepat: Shift (pakai stamina)      Klik / Enter untuk mulai', W / 2, H / 2 + 12);
  const blink = 0.7 + Math.sin(time * 4) * 0.3;
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('▶  KLIK ATAU TEKAN ENTER', W / 2, H / 2 + 66);
  ctx.globalAlpha = 1;
}

export function drawFullTime(ctx, game) {
  ctx.fillStyle = 'rgba(8,20,8,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const { home, away } = game.score;
  const result = home > away ? 'KAMPUNG FC MENANG!' : away > home ? 'PASAR UNITED MENANG!' : 'SERI!';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('FULL TIME', W / 2, H / 2 - 96);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`${TEAMS.home.short}  ${home} : ${away}  ${TEAMS.away.short}`, W / 2, H / 2 - 28);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = home === away ? '#ffffff' : '#7dff5e';
  ctx.fillText(result, W / 2, H / 2 + 30);
  ctx.fillStyle = '#c9f5c9';
  ctx.font = '19px sans-serif';
  ctx.fillText('Klik / Enter untuk main lagi', W / 2, H / 2 + 76);
}

export function drawHint(ctx, text) {
  ctx.fillStyle = 'rgba(10,18,10,0.75)';
  roundRect(ctx, W / 2 - 210, H - 44, 420, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, H - 28);
}
