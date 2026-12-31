import * as THREE from 'three';

/**
 * Generates and updates a live HTML5 CanvasTexture mounted on the classroom blackboard.
 * Displays the real-time cricket scoreboard written in authentic chalk styling!
 */
export function createBlackboardCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { canvas, ctx, texture };
}

export function drawBlackboardScoreboard(ctx, canvas, texture, { match, theme, bannerText }) {
  const w = canvas.width;
  const h = canvas.height;
  const boardBg = theme?.boardBg || '#1c4230';

  // Base slate fill
  ctx.fillStyle = boardBg;
  ctx.fillRect(0, 0, w, h);

  // Subtle dusty chalk smudge texture
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, w * 0.65);
  grad.addColorStop(0, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Faint chalk smudges
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 18; i++) {
    ctx.fillRect(((i * 97) % w) - 40, (i * 53) % h, 140, 26);
  }

  // Chalk outer double border
  ctx.strokeStyle = 'rgba(244,247,242,0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.strokeStyle = 'rgba(250,204,21,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  // Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 42px "Patrick Hand", "Comic Sans MS", cursive';
  ctx.fillText('CRICKET : CLASSROOM EDITION', w / 2, 82);

  // Underline
  ctx.strokeStyle = 'rgba(253,224,71,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(150, 96);
  ctx.lineTo(w - 150, 96);
  ctx.stroke();

  const sb = match?.scoreboard;

  if (!sb) {
    ctx.fillStyle = '#f4f7f2';
    ctx.font = 'bold 54px "Patrick Hand", cursive';
    ctx.fillText(bannerText || 'MATCH READY!', w / 2, 235);

    ctx.fillStyle = 'rgba(244,247,242,0.78)';
    ctx.font = '32px "Patrick Hand", cursive';
    ctx.fillText('5 OVERS  •  2 INNINGS  •  CLASSROOM CHAMPIONSHIP', w / 2, 305);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '28px "Patrick Hand", cursive';
    ctx.fillText('Period 5: Physics Cancelled → Cricket Match!', w / 2, 385);

    texture.needsUpdate = true;
    return;
  }

  // Team names
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f4f7f2';
  ctx.font = 'bold 38px "Patrick Hand", cursive';
  ctx.fillText(`${sb.battingTeamName.toUpperCase()}  (BAT)`, 56, 152);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#bfdbfe';
  ctx.font = '32px "Patrick Hand", cursive';
  ctx.fillText(`vs ${sb.bowlingTeamName}`, w - 56, 152);

  // Giant chalk score
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 116px "Patrick Hand", cursive';
  ctx.fillText(`${sb.runs}/${sb.wickets}`, 56, 275);

  // Overs & Run Rate block
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 48px "Patrick Hand", cursive';
  ctx.fillText(`OVERS: ${sb.overs} / ${sb.maxOvers}.0`, w - 56, 218);

  ctx.fillStyle = '#86efac';
  ctx.font = '36px "Patrick Hand", cursive';
  ctx.fillText(`CRR: ${sb.currentRunRate}`, w - 56, 266);

  if (sb.target !== null) {
    ctx.fillStyle = '#f9a8d4';
    ctx.font = 'bold 36px "Patrick Hand", cursive';
    ctx.fillText(
      `TARGET: ${sb.target}  •  NEED ${sb.runsNeeded} IN ${sb.ballsRemaining}B`,
      w - 56,
      316
    );
    if (sb.requiredRunRate) {
      ctx.fillStyle = '#fdba74';
      ctx.font = '30px "Patrick Hand", cursive';
      ctx.fillText(`RRR: ${sb.requiredRunRate}`, w - 56, 354);
    }
  } else {
    ctx.fillStyle = 'rgba(244,247,242,0.8)';
    ctx.font = '32px "Patrick Hand", cursive';
    ctx.fillText(`1st INNINGS  •  ${sb.ballsRemaining} BALLS LEFT`, w - 56, 316);
  }

  // Divider
  ctx.strokeStyle = 'rgba(244,247,242,0.35)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(52, 338);
  ctx.lineTo(w - 52, 338);
  ctx.stroke();
  ctx.setLineDash([]);

  // Current Batter & Bowler
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fef08a';
  ctx.font = '30px "Patrick Hand", cursive';
  ctx.fillText(
    `BAT*: ${sb.striker?.name || '-'}  ${sb.strikerStats?.runs ?? 0}(${sb.strikerStats?.balls ?? 0})`,
    56,
    384
  );
  ctx.fillStyle = '#93c5fd';
  ctx.fillText(
    `BOWL: ${sb.bowler?.name || '-'}  ${sb.bowlerStats?.wickets ?? 0}/${sb.bowlerStats?.runsConceded ?? 0}`,
    56,
    426
  );

  // Recent balls chalk circles
  const balls = sb.recentBalls?.slice(-6) || [];
  let bx = w - 66 - (Math.max(0, balls.length - 1) * 62);
  ctx.textAlign = 'center';
  balls.forEach((b) => {
    ctx.beginPath();
    ctx.arc(bx, 412, 23, 0, Math.PI * 2);
    if (b.label === 'W') {
      ctx.fillStyle = 'rgba(239,68,68,0.85)';
    } else if (b.label === '6') {
      ctx.fillStyle = 'rgba(217,70,239,0.9)';
    } else if (b.label === '4') {
      ctx.fillStyle = 'rgba(245,158,11,0.9)';
    } else if (b.isExtra) {
      ctx.fillStyle = 'rgba(56,189,248,0.85)';
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
    }
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Patrick Hand", cursive';
    ctx.fillText(b.label, bx, 421);
    bx += 62;
  });

  // Event flash ribbon
  const liveTag = bannerText || (sb.freeHit ? 'FREE HIT! NEXT BALL' : match?.isSuperOver ? 'SUPER OVER!' : null);
  if (liveTag) {
    ctx.fillStyle = sb.freeHit ? 'rgba(253,224,71,0.98)' : 'rgba(250,204,21,0.95)';
    ctx.font = 'bold 34px "Patrick Hand", cursive';
    ctx.textAlign = 'center';
    ctx.fillText(`★ ${liveTag} ★`, w / 2, 474);
  }

  texture.needsUpdate = true;
}
