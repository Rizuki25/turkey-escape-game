// Gobble Bolt — Title Screen, Gameplay HUD, Pause Overlay, Caught End Screen, and Escaped End Screen.
// All interactive buttons are drawn crisp on canvas and support full mouse hover/click + keyboard shortcuts.

import {
  GAME_WIDTH,
  GAME_HEIGHT,
  GOAL_DISTANCE,
  MAX_LIVES,
  PALETTE,
  STAGES,
} from './config.js';
import { roundRectPath } from './renderer.js';

export class ScreenOverlay {
  constructor(ctx) {
    this.ctx = ctx;
  }

  getButtons(mode, muted) {
    const muteBtn = { id: 'mute', x: GAME_WIDTH - 62, y: 16, w: 46, h: 42, label: muted ? '🔇' : '🔊' };

    if (mode === 'title') {
      return [
        muteBtn,
        { id: 'start', x: GAME_WIDTH * 0.5 - 155, y: 548, w: 310, h: 66, label: 'START ESCAPE' },
      ];
    }
    if (mode === 'playing') {
      return [
        { id: 'pause', x: GAME_WIDTH - 116, y: 16, w: 46, h: 42, label: '❚❚' },
        muteBtn,
      ];
    }
    if (mode === 'paused') {
      return [
        muteBtn,
        { id: 'resume', x: GAME_WIDTH * 0.5 - 140, y: 310, w: 280, h: 58, label: 'RESUME RUN' },
        { id: 'restart', x: GAME_WIDTH * 0.5 - 140, y: 384, w: 280, h: 56, label: 'RESTART' },
        { id: 'title', x: GAME_WIDTH * 0.5 - 140, y: 456, w: 280, h: 52, label: 'TITLE SCREEN' },
      ];
    }
    // 'caught' or 'escaped'
    return [
      muteBtn,
      {
        id: 'restart',
        x: GAME_WIDTH * 0.5 - 236,
        y: 598,
        w: 248,
        h: 62,
        label: mode === 'escaped' ? 'RUN AGAIN' : 'TRY AGAIN',
      },
      {
        id: 'title',
        x: GAME_WIDTH * 0.5 + 26,
        y: 598,
        w: 210,
        h: 62,
        label: 'TITLE SCREEN',
      },
    ];
  }

  _drawButton(btn, hovered, style = 'primary') {
    const ctx = this.ctx;
    ctx.save();
    const lift = hovered ? -2 : 0;

    // Button shadow
    roundRectPath(ctx, btn.x, btn.y + 5, btn.w, btn.h, 14);
    ctx.fillStyle = 'rgba(18, 7, 3, 0.55)';
    ctx.fill();

    // Button fill
    roundRectPath(ctx, btn.x, btn.y + lift, btn.w, btn.h, 14);
    const grad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
    if (style === 'primary') {
      grad.addColorStop(0, hovered ? '#ffcb47' : '#f7ad2b');
      grad.addColorStop(1, hovered ? '#e66c1a' : '#cc5714');
    } else if (style === 'green') {
      grad.addColorStop(0, hovered ? '#7ed45d' : '#63b448');
      grad.addColorStop(1, hovered ? '#3f8a32' : '#327027');
    } else if (style === 'icon') {
      grad.addColorStop(0, hovered ? '#7c4324' : '#572c16');
      grad.addColorStop(1, hovered ? '#572c16' : '#381a0c');
    } else {
      grad.addColorStop(0, hovered ? '#8e512c' : '#6e3c1f');
      grad.addColorStop(1, hovered ? '#592e15' : '#44210f');
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = hovered ? '#fff7d4' : '#f4cf88';
    ctx.lineWidth = style === 'icon' ? 2.5 : 3.5;
    ctx.stroke();

    // Label
    ctx.fillStyle = '#fff9eb';
    ctx.font =
      style === 'icon'
        ? '900 18px "Trebuchet MS", sans-serif'
        : '900 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = PALETTE.ink;
    if (style !== 'icon') ctx.strokeText(btn.label, btn.x + btn.w * 0.5, btn.y + btn.h * 0.5 + lift + 1);
    ctx.fillText(btn.label, btn.x + btn.w * 0.5, btn.y + btn.h * 0.5 + lift + 1);

    ctx.restore();
  }

  _drawHeart(x, y, filled) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-16, -2, -16, -15, -7, -15);
    ctx.bezierCurveTo(-2, -15, 0, -10, 0, -8);
    ctx.bezierCurveTo(0, -10, 2, -15, 7, -15);
    ctx.bezierCurveTo(16, -15, 16, -2, 0, 10);
    ctx.closePath();
    ctx.fillStyle = filled ? '#ef3b2d' : 'rgba(65, 32, 22, 0.72)';
    ctx.fill();
    ctx.strokeStyle = filled ? '#fff3d6' : 'rgba(220, 175, 130, 0.35)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    if (filled) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(-5, -8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderTitleScreen(clock, bestScore, muted, hoveredId) {
    const ctx = this.ctx;
    ctx.save();

    // Soft warm gradient veil over top & bottom so the live farmyard diorama shines through the middle!
    const topVeil = ctx.createLinearGradient(0, 0, 0, 310);
    topVeil.addColorStop(0, 'rgba(30, 13, 6, 0.84)');
    topVeil.addColorStop(1, 'rgba(30, 13, 6, 0)');
    ctx.fillStyle = topVeil;
    ctx.fillRect(0, 0, GAME_WIDTH, 310);

    const botVeil = ctx.createLinearGradient(0, 460, 0, GAME_HEIGHT);
    botVeil.addColorStop(0, 'rgba(26, 11, 5, 0)');
    botVeil.addColorStop(0.45, 'rgba(26, 11, 5, 0.78)');
    botVeil.addColorStop(1, 'rgba(20, 8, 3, 0.92)');
    ctx.fillStyle = botVeil;
    ctx.fillRect(0, 460, GAME_WIDTH, GAME_HEIGHT - 460);

    // Original emblem & title logo
    const bounce = Math.sin(clock * 2.6) * 4;
    ctx.save();
    ctx.translate(GAME_WIDTH * 0.5, 116 + bounce);

    // Decorative autumn ribbon dynamically fitted around subtitle
    const subtitle = 'THE NOVEMBER BREAKOUT  •  ESCAPE THANKSGIVING DINNER!';
    ctx.font = '800 19px "Trebuchet MS", sans-serif';
    const subW = Math.ceil(ctx.measureText(subtitle).width) + 56;
    roundRectPath(ctx, -subW * 0.5, 34, subW, 38, 19);
    ctx.fillStyle = '#9c2d1f';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = '900 84px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 12;
    ctx.strokeStyle = PALETTE.ink;
    ctx.strokeText('GOBBLE BOLT', 0, -14);

    const titleGrad = ctx.createLinearGradient(0, -56, 0, 26);
    titleGrad.addColorStop(0, '#fff7cc');
    titleGrad.addColorStop(0.45, '#ffc83d');
    titleGrad.addColorStop(1, '#e66a19');
    ctx.fillStyle = titleGrad;
    ctx.fillText('GOBBLE BOLT', 0, -14);

    ctx.font = '800 19px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff5db';
    ctx.fillText(subtitle, 0, 53);
    ctx.restore();

    // Right-side parchment instructions card (keeps live animated turkey, farmer, oven & knife visible on the left!)
    const cardX = 768;
    const cardY = 224;
    const cardW = 468;
    const cardH = 292;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 18);
    ctx.fillStyle = 'rgba(34, 15, 7, 0.96)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#ffd966';
    ctx.font = '900 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOW TO ESCAPE', cardX + 26, cardY + 34);

    const lines = [
      ['ARROWS / WASD', 'Steer across lanes & surge ahead'],
      ['SPACE', 'Jump & flutter over ovens & knives'],
      ['SHIFT / E', 'Feather Dash burst (pushes farmer!)'],
      ['HAY / BARRELS', 'Duck into cover to confuse Farmer Hank'],
      ['CORN & ACORNS', 'Score combos & recharge Dash'],
      ['GOAL: 900 m', 'Farmyard → Barn → Kitchen → Freedom!'],
    ];

    lines.forEach(([key, desc], idx) => {
      const ly = cardY + 74 + idx * 36;
      roundRectPath(ctx, cardX + 22, ly - 13, 152, 26, 7);
      ctx.fillStyle = '#6b361a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 212, 110, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#ffe585';
      ctx.font = '900 13px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(key, cardX + 98, ly);

      ctx.fillStyle = '#fff3de';
      ctx.font = '700 14px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(desc, cardX + 186, ly);
    });

    if (bestScore > 0) {
      roundRectPath(ctx, 44, 24, 224, 40, 12);
      ctx.fillStyle = 'rgba(44, 20, 10, 0.85)';
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#ffe173';
      ctx.font = '900 17px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`BEST SCORE: ${bestScore.toLocaleString()}`, 62, 45);
    }

    // Buttons
    const buttons = this.getButtons('title', muted);
    for (const b of buttons) {
      const style = b.id === 'start' ? 'green' : 'icon';
      this._drawButton(b, hoveredId === b.id, style);
    }

    ctx.fillStyle = '#f8e0b8';
    ctx.font = '700 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click START ESCAPE or press ENTER / SPACE to run  •  M to Mute', GAME_WIDTH * 0.5, 646);

    ctx.restore();
  }

  renderHud(world, bestScore, muted, hoveredId) {
    const ctx = this.ctx;
    ctx.save();

    // Top wood-trimmed HUD strip
    ctx.fillStyle = 'rgba(34, 16, 8, 0.86)';
    ctx.fillRect(0, 0, GAME_WIDTH, 76);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(0, 74, GAME_WIDTH, 3);

    // Left block: 3 Lives + Farmer Danger Meter
    ctx.fillStyle = '#f8dfba';
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVES', 22, 18);

    for (let i = 0; i < MAX_LIVES; i++) {
      this._drawHeart(34 + i * 36, 46, i < world.turkey.lives);
    }

    // Farmer Threat bar
    const threatX = 158;
    ctx.fillStyle = world.farmer.threat > 0.62 ? '#ff6954' : '#f8dfba';
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillText(world.farmer.state === 'searching' ? 'FARMER CONFUSED!' : 'FARMER DISTANCE', threatX, 18);

    roundRectPath(ctx, threatX, 31, 152, 22, 9);
    ctx.fillStyle = '#241108';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 212, 128, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const fillW = Math.max(8, Math.min(1, world.farmer.threat) * 146);
    roundRectPath(ctx, threatX + 3, 34, fillW, 16, 7);
    ctx.fillStyle =
      world.farmer.state === 'searching'
        ? '#68ba4c'
        : world.farmer.threat > 0.65
          ? '#eb3b2d'
          : '#f09424';
    ctx.fill();

    // Center block: Escape Progress Bar (0m -> 1200m) + Stage Tag
    const barX = 342;
    const barW = 418;
    const prog = world.getProgress();
    const stage = world.getCurrentStage();

    ctx.fillStyle = '#ffe58a';
    ctx.font = '900 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(stage.shortName, barX, 18);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff5e1';
    ctx.font = '900 17px "Trebuchet MS", sans-serif';
    ctx.fillText(`${Math.floor(world.distance)}m / ${GOAL_DISTANCE}m`, barX + barW, 18);

    roundRectPath(ctx, barX, 32, barW, 24, 11);
    ctx.fillStyle = '#241108';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Progress fill
    if (prog > 0.01) {
      roundRectPath(ctx, barX + 3, 35, Math.max(12, (barW - 6) * prog), 18, 8);
      const pg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      pg.addColorStop(0, '#e87822');
      pg.addColorStop(0.55, '#f7be38');
      pg.addColorStop(1, '#6ec44d');
      ctx.fillStyle = pg;
      ctx.fill();
    }

    // Stage milestone ticks on bar
    for (let i = 1; i < STAGES.length; i++) {
      const tx = barX + (STAGES[i].startDist / GOAL_DISTANCE) * barW;
      ctx.fillStyle = 'rgba(255, 245, 225, 0.7)';
      ctx.fillRect(tx - 1, 32, 2, 24);
    }

    // Mini turkey progress marker dot
    const markerX = barX + 10 + (barW - 20) * prog;
    ctx.fillStyle = '#fff7d4';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(markerX, 44, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Right block: Score, Corn, Dash Stamina
    const scoreX = 794;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8dfba';
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillText('SCORE', scoreX, 18);

    ctx.fillStyle = '#ffe56b';
    ctx.font = '900 28px "Trebuchet MS", sans-serif';
    ctx.fillText(Math.floor(world.score).toLocaleString(), scoreX, 46);

    // Corn & Combo badge
    const cornX = 954;
    ctx.fillStyle = '#f8dfba';
    ctx.font = '800 12px "Trebuchet MS", sans-serif';
    ctx.fillText(`CORN: ${world.cornCollected}`, cornX, 18);

    // Dash Stamina pill
    roundRectPath(ctx, cornX, 31, 182, 22, 9);
    ctx.fillStyle = '#241108';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 128, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const stamFrac = Math.min(1, world.turkey.stamina / 100);
    roundRectPath(ctx, cornX + 3, 34, Math.max(8, 176 * stamFrac), 16, 7);
    ctx.fillStyle = stamFrac >= 0.65 && world.turkey.dashCooldown <= 0 ? '#68cf4f' : '#d68829';
    ctx.fill();

    ctx.fillStyle = '#fff9e6';
    ctx.font = '900 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      stamFrac >= 0.65 && world.turkey.dashCooldown <= 0 ? 'DASH READY [SHIFT]' : 'RECHARGING DASH',
      cornX + 91,
      43,
    );

    if (world.combo >= 2) {
      const mult = 1 + Math.floor((world.combo - 1) / 2);
      roundRectPath(ctx, 794, 86, 146, 30, 12);
      ctx.fillStyle = 'rgba(224, 92, 26, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#ffe570';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#fff9df';
      ctx.font = '900 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CORN COMBO x${mult}!`, 867, 102);
    }

    // Subtle bottom control hint strip
    ctx.fillStyle = 'rgba(255, 240, 210, 0.72)';
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `WASD / ARROWS: Steer   •   SPACE: Jump / Flutter   •   SHIFT: Feather Dash   •   BEST: ${Math.max(bestScore, Math.floor(world.score)).toLocaleString()}`,
      GAME_WIDTH * 0.5,
      GAME_HEIGHT - 11,
    );

    // Pause & Mute buttons
    for (const b of this.getButtons('playing', muted)) {
      this._drawButton(b, hoveredId === b.id, 'icon');
    }

    ctx.restore();
  }

  renderPauseOverlay(hoveredId) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(20, 9, 4, 0.72)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    roundRectPath(ctx, GAME_WIDTH * 0.5 - 210, 195, 420, 355, 22);
    ctx.fillStyle = '#381b0d';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#ffe173';
    ctx.font = '900 42px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', GAME_WIDTH * 0.5, 252);

    for (const b of this.getButtons('paused', false)) {
      if (b.id === 'mute') continue;
      this._drawButton(b, hoveredId === b.id, b.id === 'resume' ? 'green' : 'secondary');
    }
    ctx.restore();
  }

  renderCaughtScreen(world, bestScore, clock, muted, hoveredId) {
    const ctx = this.ctx;
    ctx.save();

    // Warm kitchen glow backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    bg.addColorStop(0, '#3a140f');
    bg.addColorStop(0.55, '#6e2518');
    bg.addColorStop(1, '#260d08');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Checkerboard kitchen tablecloth extending cleanly down to a wooden table apron
    ctx.fillStyle = '#b93628';
    ctx.fillRect(0, 448, GAME_WIDTH, 114);
    ctx.fillStyle = '#f7e5c8';
    for (let x = 0; x < GAME_WIDTH; x += 64) {
      ctx.fillRect(x, 448, 32, 57);
      ctx.fillRect(x + 32, 505, 32, 57);
    }
    ctx.fillStyle = '#472110';
    ctx.fillRect(0, 560, GAME_WIDTH, 8);
    const apronGrad = ctx.createLinearGradient(0, 568, 0, GAME_HEIGHT);
    apronGrad.addColorStop(0, '#2e1209');
    apronGrad.addColorStop(1, '#180804');
    ctx.fillStyle = apronGrad;
    ctx.fillRect(0, 568, GAME_WIDTH, GAME_HEIGHT - 568);

    // Comic Cartoon Illustration on the left: Barnaby peeking out of a silver roasting pan + victorious Farmer Hank!
    this._drawCaughtIllustration(332, 434, clock);

    // Headline
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 66px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = PALETTE.ink;
    ctx.strokeText('CAUGHT FOR DINNER!', GAME_WIDTH * 0.5, 84);
    ctx.fillStyle = '#ff6b4a';
    ctx.fillText('CAUGHT FOR DINNER!', GAME_WIDTH * 0.5, 84);

    ctx.font = '800 21px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffe5bc';
    ctx.fillText(
      `${world.caughtReason || 'Farmer Hank caught Barnaby!'}  •  Almost made it to the Freedom Gate!`,
      GAME_WIDTH * 0.5,
      138,
    );

    // Stats card on the right
    this._drawEndStatsCard(664, 198, 520, 342, world, bestScore, false);

    // Restart & Title buttons
    for (const b of this.getButtons('caught', muted)) {
      const style = b.id === 'restart' ? 'primary' : b.id === 'mute' ? 'icon' : 'secondary';
      this._drawButton(b, hoveredId === b.id, style);
    }

    ctx.fillStyle = '#f5d9b0';
    ctx.font = '700 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click TRY AGAIN or press ENTER / R to bolt again!', GAME_WIDTH * 0.5, 684);

    ctx.restore();
  }

  _drawCaughtIllustration(cx, cy, clock) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);

    // Warm oven halo behind
    const glow = ctx.createRadialGradient(0, -60, 20, 0, -60, 210);
    glow.addColorStop(0, 'rgba(255, 168, 66, 0.45)');
    glow.addColorStop(1, 'rgba(255, 100, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -60, 210, 0, Math.PI * 2);
    ctx.fill();

    // Floating curly steam ribbons
    ctx.strokeStyle = 'rgba(255, 245, 230, 0.52)';
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      const sx = i * 52;
      ctx.moveTo(sx, -110);
      ctx.bezierCurveTo(
        sx + Math.sin(clock * 3 + i) * 18,
        -150,
        sx - Math.sin(clock * 3 + i) * 18,
        -190,
        sx,
        -225,
      );
      ctx.stroke();
    }

    // Barnaby peeking out of the giant roasting pan holding a tiny white surrender flag!
    const peek = Math.sin(clock * 4) * 4;
    // Tail feathers sticking up behind pan
    const fc = ['#993d18', '#d96e20', '#f0b840', '#7a2c12'];
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(-56, -54 + peek);
      ctx.rotate(-2.1 + i * 0.25);
      ctx.fillStyle = fc[i];
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(26, 0, 28, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Turkey head & wide comic eyes
    ctx.fillStyle = '#8b3d1a';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, -64 + peek, 34, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big wide cartoon eyes
    for (const ex of [-11, 12]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, -78 + peek, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(ex + 1, -78 + peek, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Beak & red wattle
    ctx.fillStyle = '#ffbc32';
    ctx.beginPath();
    ctx.moveTo(-7, -64 + peek);
    ctx.lineTo(7, -64 + peek);
    ctx.lineTo(0, -50 + peek);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e02d24';
    ctx.beginPath();
    ctx.ellipse(9, -54 + peek, 6, 9, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny white surrender flag waved by wing!
    ctx.save();
    ctx.translate(64, -44 + peek);
    ctx.rotate(Math.sin(clock * 6) * 0.18 + 0.12);
    ctx.strokeStyle = '#6b3b1e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -64);
    ctx.stroke();
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.quadraticCurveTo(28, -68 + Math.sin(clock * 8) * 5, 52, -56);
    ctx.lineTo(48, -32);
    ctx.quadraticCurveTo(24, -42, 0, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Giant gleaming silver roasting pan in front!
    const panGrad = ctx.createLinearGradient(-136, -34, 136, 48);
    panGrad.addColorStop(0, '#f2f7fb');
    panGrad.addColorStop(0.5, '#b6c4d1');
    panGrad.addColorStop(1, '#718191');
    ctx.fillStyle = panGrad;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-128, -34);
    ctx.lineTo(128, -34);
    ctx.lineTo(104, 34);
    ctx.lineTo(-104, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pan handles
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#dce5ed';
    ctx.beginPath();
    ctx.arc(-132, -16, 16, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(132, -16, 16, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    // Festive carrots & green parsley garnish peeking over rim
    ctx.fillStyle = '#569c3e';
    for (const gx of [-86, -64, 68, 90]) {
      ctx.beginPath();
      ctx.arc(gx, -36, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f27d24';
    ctx.beginPath();
    ctx.ellipse(-74, -32, 16, 7, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Speech bubble from Barnaby
    roundRectPath(ctx, -158, -164, 134, 36, 14);
    ctx.fillStyle = '#fff7e5';
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '900 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOBBLE?!', -91, -146);

    // Triumphant Farmer Hank peeking in from the right holding his roasting fork!
    ctx.save();
    ctx.translate(182, -16);
    ctx.fillStyle = '#c43427';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    roundRectPath(ctx, -22, -46, 44, 52, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2d4f7c';
    roundRectPath(ctx, -18, -22, 36, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5c29b';
    ctx.beginPath();
    ctx.arc(0, -64, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Grinning eyes & big mustache
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-7, -68, 4, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, -68, 4, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#6e3819';
    ctx.beginPath();
    ctx.ellipse(0, -56, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Straw hat
    ctx.fillStyle = '#e5b857';
    ctx.beginPath();
    ctx.ellipse(0, -80, 32, 8, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -82, 17, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c43427';
    ctx.fillRect(-16, -86, 32, 5);
    // Raised roasting fork
    ctx.strokeStyle = '#dce6f0';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.lineTo(-34, -78);
    ctx.moveTo(-34, -78);
    ctx.lineTo(-42, -96);
    ctx.moveTo(-34, -78);
    ctx.lineTo(-24, -96);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  renderEscapedScreen(world, bestScore, clock, muted, hoveredId) {
    const ctx = this.ctx;
    ctx.save();

    // Glorious golden autumn freedom sunset sky
    const bg = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    bg.addColorStop(0, '#1e2c4a');
    bg.addColorStop(0.45, '#b8502c');
    bg.addColorStop(0.78, '#f5b042');
    bg.addColorStop(1, '#3b592c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Radiant setting sun behind the freedom meadow
    const sun = ctx.createRadialGradient(340, 380, 24, 340, 380, 240);
    sun.addColorStop(0, '#fffce0');
    sun.addColorStop(0.4, 'rgba(255, 214, 92, 0.72)');
    sun.addColorStop(1, 'rgba(255, 180, 62, 0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(340, 380, 240, 0, Math.PI * 2);
    ctx.fill();

    // Rolling freedom meadow hills
    ctx.fillStyle = '#477032';
    ctx.beginPath();
    ctx.moveTo(0, 480);
    ctx.quadraticCurveTo(320, 415, 680, 475);
    ctx.quadraticCurveTo(1000, 520, GAME_WIDTH, 455);
    ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
    ctx.lineTo(0, GAME_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(24, 36, 16, 0.58)';
    ctx.fillRect(0, 560, GAME_WIDTH, GAME_HEIGHT - 560);

    // Festive swirling confetti & autumn leaves
    const confColors = ['#ffd942', '#ff6e3a', '#7ce05c', '#fff5e1', '#f08a24'];
    for (let i = 0; i < 28; i++) {
      const cx = (i * 51 + clock * (24 + (i % 5) * 8)) % GAME_WIDTH;
      const cy = (i * 37 + clock * (42 + (i % 4) * 14)) % 560;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(clock * 3 + i);
      ctx.fillStyle = confColors[i % confColors.length];
      ctx.fillRect(-6, -3, 12, 6);
      ctx.restore();
    }

    // Celebratory Barnaby illustration on the left
    this._drawEscapedIllustration(336, 424, clock);

    // Headline
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 64px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = PALETTE.ink;
    ctx.strokeText('ESCAPED TO FREEDOM!', GAME_WIDTH * 0.5, 82);
    const titleGrad = ctx.createLinearGradient(0, 46, 0, 118);
    titleGrad.addColorStop(0, '#fffce0');
    titleGrad.addColorStop(0.5, '#ffe052');
    titleGrad.addColorStop(1, '#79d957');
    ctx.fillStyle = titleGrad;
    ctx.fillText('ESCAPED TO FREEDOM!', GAME_WIDTH * 0.5, 82);

    ctx.font = '800 21px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff6dc';
    ctx.fillText(
      'Barnaby outsmarted Farmer Hank and dodged Thanksgiving dinner!',
      GAME_WIDTH * 0.5,
      136,
    );

    // Victory Stats Card on the right
    this._drawEndStatsCard(664, 198, 520, 342, world, bestScore, true);

    // Run Again & Title buttons
    for (const b of this.getButtons('escaped', muted)) {
      const style = b.id === 'restart' ? 'green' : b.id === 'mute' ? 'icon' : 'secondary';
      this._drawButton(b, hoveredId === b.id, style);
    }

    ctx.fillStyle = '#f5e7c2';
    ctx.font = '700 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click RUN AGAIN or press ENTER / R to beat your high score!', GAME_WIDTH * 0.5, 684);

    ctx.restore();
  }

  _drawEscapedIllustration(cx, cy, clock) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);

    // Open wooden farm fence behind Barnaby
    ctx.fillStyle = '#5c3118';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.fillRect(-170, -18, 16, 78);
    ctx.strokeRect(-170, -18, 16, 78);
    ctx.fillRect(148, -18, 16, 78);
    ctx.strokeRect(148, -18, 16, 78);

    // Swung-open gate door
    ctx.save();
    ctx.translate(-160, 0);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#874a24';
    ctx.fillRect(0, 0, 96, 12);
    ctx.fillRect(0, 26, 96, 12);
    ctx.restore();

    // Triumphant Barnaby hopping with joy & wearing a tiny golden corn crown!
    const hop = Math.abs(Math.sin(clock * 4.5)) * 22;
    ctx.translate(0, -hop);

    // Big proud fanned tail feathers
    const fc = ['#873114', '#cf501d', '#eb8d23', '#f7c542', '#d6661c', '#9e3816', '#f2aa2e'];
    for (let i = 0; i < 7; i++) {
      ctx.save();
      ctx.translate(0, -48);
      ctx.rotate(-2.45 + i * 0.3);
      ctx.fillStyle = fc[i];
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(54, 0, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff2d0';
      ctx.beginPath();
      ctx.ellipse(84, 0, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Happy kicked feet
    ctx.strokeStyle = '#f08b1d';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.lineTo(-28, 22);
    ctx.moveTo(16, -6);
    ctx.lineTo(28, 22);
    ctx.stroke();

    // Plump proud body
    ctx.fillStyle = '#8b3e1a';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -34, 46, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Raised celebratory wings!
    const flap = Math.sin(clock * 9) * 0.25;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 38, -42);
      ctx.rotate(dir * (-0.65 + flap));
      ctx.fillStyle = '#a84e22';
      ctx.beginPath();
      ctx.ellipse(dir * 22, 0, 28, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Joyful head
    ctx.fillStyle = '#99451d';
    ctx.beginPath();
    ctx.arc(0, -86, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Happy arched eyes
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-8, -90, 5.5, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, -90, 5.5, Math.PI, 0);
    ctx.stroke();

    // Grinning beak & wattle
    ctx.fillStyle = '#ffbe33';
    ctx.beginPath();
    ctx.moveTo(-9, -81);
    ctx.lineTo(9, -81);
    ctx.lineTo(0, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e02d24';
    ctx.beginPath();
    ctx.ellipse(8, -70, 5.5, 8.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny golden victory crown!
    ctx.fillStyle = '#ffd942';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, -106);
    ctx.lineTo(-14, -124);
    ctx.lineTo(-4, -114);
    ctx.lineTo(0, -128);
    ctx.lineTo(4, -114);
    ctx.lineTo(14, -124);
    ctx.lineTo(16, -106);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Celebratory shout bubble
    roundRectPath(ctx, 56, -158, 134, 36, 14);
    ctx.fillStyle = '#fff9e1';
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#2d7a31';
    ctx.font = '900 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FREE BIRD!!', 123, -140);

    ctx.restore();
  }

  _drawEndStatsCard(x, y, w, h, world, bestScore, escaped) {
    const ctx = this.ctx;
    roundRectPath(ctx, x, y, w, h, 20);
    ctx.fillStyle = 'rgba(38, 17, 8, 0.9)';
    ctx.fill();
    ctx.strokeStyle = escaped ? '#7de05a' : PALETTE.gold;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = escaped ? '#a4f27c' : '#ffd866';
    ctx.font = '900 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(escaped ? 'BREAKOUT SUMMARY' : 'RUN SUMMARY', x + 28, y + 38);

    // Rank medal on victory
    const rank =
      escaped && world.turkey.lives === MAX_LIVES
        ? 'GOLDEN GOBBLER ★'
        : escaped
          ? 'FREE RANGE HERO'
          : world.distance >= 780
            ? 'KITCHEN DAREDEVIL'
            : world.distance >= 380
              ? 'BARN SPRINTER'
              : 'FARMYARD FUGITIVE';

    roundRectPath(ctx, x + w - 216, y + 20, 190, 34, 12);
    ctx.fillStyle = escaped ? '#2f7a38' : '#7a3319';
    ctx.fill();
    ctx.fillStyle = '#fff8dd';
    ctx.font = '900 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(rank, x + w - 121, y + 38);

    const rows = [
      ['FINAL SCORE', Math.floor(world.score).toLocaleString(), '#ffe56b'],
      ['DISTANCE', `${Math.floor(world.distance)}m / ${GOAL_DISTANCE}m`, '#fff5e1'],
      ['STAGE REACHED', world.getCurrentStage().shortName, '#f7b259'],
      ['GOLDEN CORN', `${world.cornCollected} collected`, '#ffd43b'],
      ['CLOSE CALLS & HIDES', `${world.nearMisses} vaults  •  ${world.hidesPulled} hides`, '#9ee8ff'],
      ['BEST SCORE', Math.max(bestScore, Math.floor(world.score)).toLocaleString(), '#9af07a'],
    ];

    rows.forEach(([label, val, color], idx) => {
      const ry = y + 86 + idx * 41;
      if (idx > 0) {
        ctx.strokeStyle = 'rgba(255, 224, 165, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 26, ry - 20);
        ctx.lineTo(x + w - 26, ry - 20);
        ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#e8cba2';
      ctx.font = '800 15px "Trebuchet MS", sans-serif';
      ctx.fillText(label, x + 28, ry);

      ctx.textAlign = 'right';
      ctx.fillStyle = color;
      ctx.font = '900 20px "Trebuchet MS", sans-serif';
      ctx.fillText(val, x + w - 28, ry);
    });
  }
}
