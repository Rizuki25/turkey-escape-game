// Gobble Bolt — original 2D Canvas artwork renderer for parallax stages, turkey, farmer, ovens, knives, and corn.

import {
  GAME_WIDTH,
  GAME_HEIGHT,
  TRACK_TOP,
  TRACK_BOTTOM,
  TRACK_LANES,
  PALETTE,
} from './config.js';

export function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export class WorldRenderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  renderWorld(world, clock, isTitleDiorama = false) {
    const ctx = this.ctx;
    const stage = world.getCurrentStage();

    ctx.save();
    if (!isTitleDiorama && world.shakeTimer > 0) {
      const mag = world.shakeIntensity * (world.shakeTimer / 0.34);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    this._drawStageBackdrop(stage, world.scrollPx, clock);
    this._drawTrack(stage, world.scrollPx);
    if (world.finishGateX !== null) {
      this._drawFreedomGate(world.finishGateX, clock);
    }

    // Depth-sorted entities so 2.5D overlap reads naturally
    const drawList = [];
    for (const c of world.covers) {
      drawList.push({ y: c.y, draw: () => this._drawCover(c) });
    }
    for (const o of world.obstacles) {
      drawList.push({ y: o.y, draw: () => this._drawObstacle(o, clock) });
    }
    for (const p of world.pickups) {
      drawList.push({ y: p.y - 2, draw: () => this._drawPickup(p, clock) });
    }
    drawList.push({ y: world.farmer.y + 2, draw: () => this.drawFarmer(world.farmer, clock) });
    drawList.push({ y: world.turkey.y + 4, draw: () => this.drawTurkey(world.turkey, world.farmer.threat, clock) });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) item.draw();

    // Right-edge warning indicators for fast thrown carving knives
    if (!isTitleDiorama) {
      this._drawIncomingWarnings(world.obstacles, clock);
    }

    this._drawParticles(world.particles);
    this._drawAmbientLeaves(world.leaves);
    if (!isTitleDiorama) {
      this._drawFloatTexts(world.floatTexts);
      this._drawStageBanner(world);
    }

    // Warm autumn atmospheric edge vignette
    const vig = ctx.createRadialGradient(
      GAME_WIDTH * 0.5,
      GAME_HEIGHT * 0.5,
      GAME_HEIGHT * 0.36,
      GAME_WIDTH * 0.5,
      GAME_HEIGHT * 0.5,
      GAME_WIDTH * 0.65,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(24,10,4,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle red edge pulse when Farmer Hank is right behind!
    if (!isTitleDiorama && world.farmer.threat > 0.62) {
      const alpha = ((world.farmer.threat - 0.62) / 0.38) * (0.2 + Math.sin(clock * 11) * 0.08);
      const dangerGrad = ctx.createLinearGradient(0, 0, 220, 0);
      dangerGrad.addColorStop(0, `rgba(218, 42, 26, ${alpha.toFixed(3)})`);
      dangerGrad.addColorStop(1, 'rgba(218, 42, 26, 0)');
      ctx.fillStyle = dangerGrad;
      ctx.fillRect(0, 0, 240, GAME_HEIGHT);
    }

    ctx.restore();
  }

  _drawStageBackdrop(stage, scrollPx, clock) {
    const ctx = this.ctx;
    const horizon = TRACK_TOP - 24;

    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, stage.skyTop);
    sky.addColorStop(0.58, stage.skyMid);
    sky.addColorStop(1, stage.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_WIDTH, horizon + 10);

    if (stage.id === 'farmyard') {
      // Glowing harvest sun
      const sunGrad = ctx.createRadialGradient(970, 165, 16, 970, 165, 150);
      sunGrad.addColorStop(0, '#fff7cc');
      sunGrad.addColorStop(0.35, '#ffd05c');
      sunGrad.addColorStop(1, 'rgba(244, 145, 58, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(970, 165, 150, 0, Math.PI * 2);
      ctx.fill();

      // Drifting golden clouds
      ctx.fillStyle = 'rgba(255, 228, 178, 0.32)';
      for (let i = 0; i < 5; i++) {
        const cx = ((i * 310 - scrollPx * 0.06) % (GAME_WIDTH + 260) + GAME_WIDTH + 260) % (GAME_WIDTH + 260) - 130;
        const cy = 96 + (i % 3) * 32;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 78, 22, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 42, cy - 8, 52, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rolling distant autumn hills
      ctx.fillStyle = '#733122';
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      for (let x = 0; x <= GAME_WIDTH; x += 40) {
        const y = horizon - 78 - Math.sin((x + scrollPx * 0.1) * 0.005) * 30 - Math.cos(x * 0.011) * 14;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(GAME_WIDTH, horizon);
      ctx.closePath();
      ctx.fill();

      // Closer golden-ochre hill with red barns & maple trees
      ctx.fillStyle = '#a54a24';
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      for (let x = 0; x <= GAME_WIDTH; x += 32) {
        const y = horizon - 40 - Math.sin((x + scrollPx * 0.2) * 0.0075 + 1.2) * 20;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(GAME_WIDTH, horizon);
      ctx.closePath();
      ctx.fill();

      // Distant barns and autumn maple trees
      const motifSpan = 520;
      const offset = scrollPx * 0.24;
      for (let i = -1; i < 4; i++) {
        const bx = i * motifSpan - (offset % motifSpan);
        this._drawDistantBarn(bx + 120, horizon - 38);
        this._drawAutumnTree(bx + 320, horizon - 28, 1.0, '#d95322');
        this._drawAutumnTree(bx + 410, horizon - 24, 0.85, '#f0a22e');
      }

      // Scrolling split-rail wooden fence along track shoulder
      const fenceSpan = 120;
      const fxOff = scrollPx * 0.65;
      ctx.fillStyle = '#5c3119';
      ctx.fillRect(0, horizon - 28, GAME_WIDTH, 7);
      ctx.fillRect(0, horizon - 12, GAME_WIDTH, 7);
      for (let x = -(fxOff % fenceSpan); x < GAME_WIDTH + fenceSpan; x += fenceSpan) {
        ctx.fillStyle = '#472310';
        ctx.fillRect(x, horizon - 42, 12, 46);
        // Cute roadside pumpkin every other post
        if (Math.floor((x + fxOff) / fenceSpan) % 2 === 0) {
          this._drawMiniPumpkin(x + 56, horizon - 2);
        }
      }
    } else if (stage.id === 'barn') {
      // Cozy wooden plank barn wall & timber posts
      ctx.fillStyle = '#4e2715';
      ctx.fillRect(0, 0, GAME_WIDTH, horizon);
      ctx.strokeStyle = 'rgba(26, 11, 5, 0.35)';
      ctx.lineWidth = 2;
      for (let y = 36; y < horizon; y += 34) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(GAME_WIDTH, y);
        ctx.stroke();
      }

      // Scrolling timber support beams, warm glowing windows, and hanging lanterns
      const bay = 320;
      const off = scrollPx * 0.55;
      for (let x = -(off % bay); x < GAME_WIDTH + bay; x += bay) {
        // Vertical timber pillar
        ctx.fillStyle = '#33170b';
        ctx.fillRect(x, 0, 28, horizon);
        // Cross braces
        ctx.strokeStyle = '#3c1b0d';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(x + 24, 90);
        ctx.lineTo(x + 95, 20);
        ctx.moveTo(x + 280, 90);
        ctx.lineTo(x + 210, 20);
        ctx.stroke();

        // Warm dusk window
        ctx.fillStyle = '#f29e44';
        ctx.fillRect(x + 104, 124, 110, 88);
        ctx.strokeStyle = '#2c1309';
        ctx.lineWidth = 6;
        ctx.strokeRect(x + 104, 124, 110, 88);
        ctx.beginPath();
        ctx.moveTo(x + 159, 124);
        ctx.lineTo(x + 159, 212);
        ctx.moveTo(x + 104, 168);
        ctx.lineTo(x + 214, 168);
        ctx.stroke();

        // Swaying hanging brass lantern
        const lx = x + 159 + Math.sin(clock * 2.4 + x * 0.01) * 5;
        const glow = ctx.createRadialGradient(lx, 108, 4, lx, 108, 72);
        glow.addColorStop(0, 'rgba(255, 224, 115, 0.85)');
        glow.addColorStop(1, 'rgba(255, 166, 52, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, 108, 72, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#200e06';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 159, 0);
        ctx.lineTo(lx, 94);
        ctx.stroke();
        ctx.fillStyle = '#ffe585';
        ctx.fillRect(lx - 7, 96, 14, 18);
        ctx.strokeRect(lx - 7, 96, 14, 18);

        // Hay loft bales along the lower barn wall
        ctx.fillStyle = '#c88d32';
        ctx.fillRect(x + 48, horizon - 58, 86, 58);
        ctx.strokeStyle = '#754815';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 48, horizon - 58, 86, 58);
      }
    } else {
      // Stage 3: Thanksgiving Kitchen wall tiles, copper cookware rack, counter & moonlit escape windows
      ctx.fillStyle = '#e7cfad';
      ctx.fillRect(0, 0, GAME_WIDTH, horizon);

      // Subtle kitchen backsplash tiles
      const tileSize = 48;
      const off = scrollPx * 0.5;
      ctx.strokeStyle = 'rgba(135, 76, 44, 0.22)';
      ctx.lineWidth = 2;
      for (let y = 120; y < horizon; y += tileSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(GAME_WIDTH, y);
        ctx.stroke();
      }
      for (let x = -(off % tileSize); x < GAME_WIDTH + tileSize; x += tileSize) {
        ctx.beginPath();
        ctx.moveTo(x, 120);
        ctx.lineTo(x, horizon);
        ctx.stroke();
      }

      // Upper wooden cabinet fascia
      ctx.fillStyle = '#5c2b18';
      ctx.fillRect(0, 0, GAME_WIDTH, 114);
      ctx.fillStyle = '#8b4624';
      ctx.fillRect(0, 106, GAME_WIDTH, 10);

      // Scrolling kitchen windows showing moonlit autumn freedom woods + hanging copper pans!
      const bay = 380;
      for (let x = -(off % bay); x < GAME_WIDTH + bay; x += bay) {
        // Moonlit window to outside freedom
        ctx.fillStyle = '#1f2847';
        ctx.fillRect(x + 60, 146, 126, 116);
        ctx.fillStyle = '#f8ebc2';
        ctx.beginPath();
        ctx.arc(x + 150, 178, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2d4732';
        ctx.beginPath();
        ctx.moveTo(x + 60, 262);
        ctx.lineTo(x + 98, 210);
        ctx.lineTo(x + 132, 236);
        ctx.lineTo(x + 166, 204);
        ctx.lineTo(x + 186, 262);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff5e1';
        ctx.lineWidth = 6;
        ctx.strokeRect(x + 60, 146, 126, 116);
        ctx.beginPath();
        ctx.moveTo(x + 123, 146);
        ctx.lineTo(x + 123, 262);
        ctx.moveTo(x + 60, 204);
        ctx.lineTo(x + 186, 204);
        ctx.stroke();

        // Hanging copper skillet & pot
        this._drawCopperPan(x + 258, 128, 26, clock);
        this._drawCopperPan(x + 318, 134, 20, clock + 1.2);

        // Butcher-block counter trim at base of wall
        ctx.fillStyle = '#73371d';
        ctx.fillRect(x, horizon - 56, bay, 56);
        ctx.fillStyle = '#d3a26c';
        ctx.fillRect(x, horizon - 62, bay, 12);
      }
    }
  }

  _drawDistantBarn(x, y) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = '#8b241d';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 42);
    ctx.lineTo(x + 18, y - 66);
    ctx.lineTo(x + 48, y - 78);
    ctx.lineTo(x + 78, y - 66);
    ctx.lineTo(x + 96, y - 42);
    ctx.lineTo(x + 96, y);
    ctx.closePath();
    ctx.fill();
    // White barn X door
    ctx.strokeStyle = '#f5e1c3';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 34, y - 34, 28, 34);
    ctx.beginPath();
    ctx.moveTo(x + 34, y - 34);
    ctx.lineTo(x + 62, y);
    ctx.moveTo(x + 62, y - 34);
    ctx.lineTo(x + 34, y);
    ctx.stroke();
    // Silo beside barn
    ctx.fillStyle = '#c49d7a';
    ctx.fillRect(x + 98, y - 72, 22, 72);
    ctx.beginPath();
    ctx.arc(x + 109, y - 72, 11, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }

  _drawAutumnTree(x, y, scale, color) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#4a2514';
    ctx.fillRect(-5, -24, 10, 26);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, -38, 22, 0, Math.PI * 2);
    ctx.arc(-16, -28, 15, 0, Math.PI * 2);
    ctx.arc(16, -28, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawMiniPumpkin(x, y) {
    const ctx = this.ctx;
    ctx.fillStyle = '#e86f1c';
    ctx.beginPath();
    ctx.ellipse(x, y - 8, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f48e29';
    ctx.beginPath();
    ctx.ellipse(x, y - 8, 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#456b2a';
    ctx.fillRect(x - 2, y - 21, 4, 5);
  }

  _drawCopperPan(x, y, r, clock) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(clock * 2 + x * 0.02) * 0.05);
    ctx.fillStyle = '#3a1a0e';
    ctx.fillRect(-3, -18, 6, 32);
    ctx.fillStyle = '#c96f3b';
    ctx.beginPath();
    ctx.arc(0, 28, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#753418';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 225, 185, 0.45)';
    ctx.beginPath();
    ctx.arc(-r * 0.32, 28 - r * 0.28, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawTrack(stage, scrollPx) {
    const ctx = this.ctx;
    const topY = TRACK_TOP - 24;
    const trackH = GAME_HEIGHT - topY;

    if (stage.id === 'kitchen') {
      // Classic terracotta & cream kitchen checkerboard floor!
      const tileW = 74;
      const tileH = 58;
      const offX = scrollPx % (tileW * 2);
      for (let row = 0; row < 7; row++) {
        const y = topY + row * tileH;
        for (let col = -2; col < Math.ceil(GAME_WIDTH / tileW) + 3; col++) {
          const x = col * tileW - offX;
          ctx.fillStyle = (row + col) % 2 === 0 ? stage.groundA : stage.groundB;
          ctx.fillRect(x, y, tileW + 1, tileH + 1);
        }
      }
    } else {
      // Warm dirt farm road or barn timber floor
      const g = ctx.createLinearGradient(0, topY, 0, GAME_HEIGHT);
      g.addColorStop(0, stage.groundA);
      g.addColorStop(1, stage.groundB);
      ctx.fillStyle = g;
      ctx.fillRect(0, topY, GAME_WIDTH, trackH);

      // Subtle scrolling ground planks / wheel ruts / pebbles
      const stripeSpan = 160;
      const offX = scrollPx % stripeSpan;
      ctx.fillStyle = 'rgba(42, 18, 8, 0.14)';
      for (let x = -offX; x < GAME_WIDTH + stripeSpan; x += stripeSpan) {
        if (stage.id === 'barn') {
          ctx.fillRect(x, topY, 3, trackH);
        } else {
          ctx.beginPath();
          ctx.ellipse(x + 40, TRACK_LANES[0] + 18, 18, 5, 0, 0, Math.PI * 2);
          ctx.ellipse(x + 115, TRACK_LANES[2] - 12, 14, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Crisp lane divider dashes so the 3 depth lanes read clearly
    ctx.save();
    ctx.strokeStyle = stage.laneStripe;
    ctx.lineWidth = 4;
    ctx.setLineDash([28, 22]);
    ctx.lineDashOffset = scrollPx;
    const div1 = (TRACK_LANES[0] + TRACK_LANES[1]) * 0.5;
    const div2 = (TRACK_LANES[1] + TRACK_LANES[2]) * 0.5;
    for (const dy of [div1, div2]) {
      ctx.beginPath();
      ctx.moveTo(0, dy);
      ctx.lineTo(GAME_WIDTH, dy);
      ctx.stroke();
    }
    ctx.restore();

    // Top and bottom curb borders
    ctx.fillStyle = '#472210';
    ctx.fillRect(0, topY, GAME_WIDTH, 6);
    ctx.fillStyle = '#301509';
    ctx.fillRect(0, GAME_HEIGHT - 22, GAME_WIDTH, 22);
  }

  _drawFreedomGate(x, clock) {
    const ctx = this.ctx;
    ctx.save();
    // Glowing golden escape beam
    const glow = ctx.createLinearGradient(x - 40, 0, x + 90, 0);
    glow.addColorStop(0, 'rgba(255, 226, 112, 0)');
    glow.addColorStop(0.5, 'rgba(255, 226, 112, 0.45)');
    glow.addColorStop(1, 'rgba(255, 226, 112, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 40, TRACK_TOP - 80, 130, TRACK_BOTTOM - TRACK_TOP + 110);

    // Timber freedom posts
    ctx.fillStyle = '#572a14';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.fillRect(x - 16, TRACK_TOP - 150, 26, 165);
    ctx.strokeRect(x - 16, TRACK_TOP - 150, 26, 165);
    ctx.fillRect(x - 16, TRACK_BOTTOM - 26, 26, 62);
    ctx.strokeRect(x - 16, TRACK_BOTTOM - 26, 26, 62);

    // Overhead FREEDOM banner
    roundRectPath(ctx, x - 92, TRACK_TOP - 172, 184, 52, 12);
    ctx.fillStyle = '#2f7a38';
    ctx.fill();
    ctx.strokeStyle = '#ffd95e';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#fff9df';
    ctx.font = '900 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FREEDOM!', x, TRACK_TOP - 146 + Math.sin(clock * 6) * 2);

    // Checkered finish ribbon across track
    const seg = 22;
    for (let y = TRACK_TOP - 10; y < TRACK_BOTTOM + 16; y += seg) {
      ctx.fillStyle = Math.floor(y / seg) % 2 === 0 ? '#fff5e1' : '#e87822';
      ctx.fillRect(x - 8, y, 16, seg);
    }
    ctx.restore();
  }

  _drawCover(c) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(c.x, c.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(22, 10, 4, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 42, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    if (c.used) ctx.globalAlpha = 0.55;

    if (c.style === 'haystack') {
      // Cozy golden haystack cover
      ctx.fillStyle = '#dfb043';
      ctx.strokeStyle = '#6b4212';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-40, 12);
      ctx.quadraticCurveTo(-34, -42, 0, -48);
      ctx.quadraticCurveTo(34, -42, 40, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Straw lines
      ctx.strokeStyle = '#a8741e';
      ctx.lineWidth = 2;
      for (let i = -20; i <= 20; i += 10) {
        ctx.beginPath();
        ctx.moveTo(i, -34);
        ctx.lineTo(i + 5, 8);
        ctx.stroke();
      }
    } else if (c.style === 'barrel') {
      // Cider barrel
      ctx.fillStyle = '#8b4c24';
      ctx.strokeStyle = '#2b1308';
      ctx.lineWidth = 3.5;
      roundRectPath(ctx, -30, -46, 60, 58, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4e5964';
      ctx.fillRect(-30, -34, 60, 7);
      ctx.fillRect(-30, -8, 60, 7);
    } else {
      // Kitchen flour crate
      ctx.fillStyle = '#c89558';
      ctx.strokeStyle = '#4a2812';
      ctx.lineWidth = 3.5;
      roundRectPath(ctx, -34, -44, 68, 56, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-30, -40);
      ctx.lineTo(30, 8);
      ctx.moveTo(30, -40);
      ctx.lineTo(-30, 8);
      ctx.stroke();
    }

    if (!c.used) {
      // Friendly floating "HIDE" badge above unused cover
      const by = -58 + Math.sin(c.bob) * 3;
      roundRectPath(ctx, -26, by - 11, 52, 20, 8);
      ctx.fillStyle = 'rgba(54, 118, 48, 0.9)';
      ctx.fill();
      ctx.fillStyle = '#fff8df';
      ctx.font = '800 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HIDE', 0, by - 1);
    }

    ctx.restore();
  }

  _drawObstacle(o, clock) {
    if (o.kind === 'oven') this._drawOven(o, clock);
    else if (o.kind === 'knife') this._drawKnife(o, clock);
    else if (o.kind === 'pin') this._drawRollingPin(o);
  }

  _drawOven(o, clock) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(o.x, o.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(20, 8, 4, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 52, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heat shimmer waves rising from oven top
    ctx.strokeStyle = 'rgba(255, 168, 68, 0.55)';
    ctx.lineWidth = 2.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      const hx = i * 22;
      ctx.moveTo(hx, -66);
      ctx.quadraticCurveTo(hx + Math.sin(clock * 8 + i) * 7, -80, hx, -94);
      ctx.stroke();
    }

    // Cast-iron oven body
    const rattle = Math.sin(o.heatPhase * 2) * o.doorPulse * 1.4;
    ctx.translate(rattle, 0);

    // Legs
    ctx.fillStyle = '#25282e';
    ctx.fillRect(-38, 4, 12, 12);
    ctx.fillRect(26, 4, 12, 12);

    // Main enamel/iron chassis
    roundRectPath(ctx, -46, -64, 92, 72, 9);
    const bodyGrad = ctx.createLinearGradient(-46, -64, 46, 8);
    bodyGrad.addColorStop(0, '#5a3228');
    bodyGrad.addColorStop(0.5, '#3b2421');
    bodyGrad.addColorStop(1, '#221514');
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Copper stovetop trim & burners
    ctx.fillStyle = '#b9693b';
    ctx.fillRect(-44, -64, 88, 12);
    ctx.fillStyle = '#ff6d24';
    ctx.fillRect(-32, -62, 22, 5);
    ctx.fillRect(10, -62, 22, 5);

    // Control knobs & 450°F dial
    ctx.fillStyle = '#f2d9b3';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-28 + i * 16, -45, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffdf7e';
    ctx.font = '900 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('450°F', 38, -45);

    // Glowing firebox door window with animated flames!
    roundRectPath(ctx, -34, -34, 68, 34, 5);
    const fireGrad = ctx.createLinearGradient(0, -34, 0, 0);
    fireGrad.addColorStop(0, '#7a190c');
    fireGrad.addColorStop(0.45, '#e84a18');
    fireGrad.addColorStop(1, '#ffd942');
    ctx.fillStyle = fireGrad;
    ctx.fill();
    ctx.strokeStyle = '#d4a163';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Dancing flames inside the oven window
    ctx.fillStyle = '#fff199';
    for (let i = -2; i <= 2; i++) {
      const fx = i * 12;
      const fh = 12 + Math.sin(o.heatPhase + i * 1.4) * 5;
      ctx.beginPath();
      ctx.moveTo(fx - 6, -2);
      ctx.quadraticCurveTo(fx, -2 - fh * 1.4, fx + 6, -2);
      ctx.fill();
    }

    // Oven grate bars & chrome door handle
    ctx.strokeStyle = 'rgba(34, 15, 10, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-32, -16);
    ctx.lineTo(32, -16);
    ctx.stroke();

    ctx.fillStyle = '#e8eff5';
    roundRectPath(ctx, -28, -39, 56, 5, 2.5);
    ctx.fill();

    ctx.restore();
  }

  _drawKnife(o, clock) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(o.x, o.y);

    // Shadow on track
    ctx.fillStyle = 'rgba(20, 8, 4, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 42, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const bob = o.variant === 'chopper' ? Math.abs(Math.sin(o.phase)) * 22 : Math.sin(o.phase * 1.5) * 4;
    const liftY = -(o.z + 18 + bob);
    ctx.translate(0, liftY);

    if (o.variant === 'thrown') {
      // Speed streaks trailing behind flying carving knife
      ctx.strokeStyle = 'rgba(255, 244, 224, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(36, -6);
      ctx.lineTo(84, -6);
      ctx.moveTo(40, 4);
      ctx.lineTo(74, 4);
      ctx.stroke();
    } else {
      ctx.rotate(Math.sin(o.phase) * 0.28 - 0.12);
    }

    // Gleaming curved steel carving blade pointing LEFT toward Barnaby!
    const bladeGrad = ctx.createLinearGradient(-52, -14, 16, 14);
    bladeGrad.addColorStop(0, '#ffffff');
    bladeGrad.addColorStop(0.45, '#d5e0ea');
    bladeGrad.addColorStop(1, '#7c8d9e');

    ctx.beginPath();
    ctx.moveTo(-54, 2); // Razor tip pointing left
    ctx.quadraticCurveTo(-24, -17, 18, -12);
    ctx.lineTo(18, 12);
    ctx.quadraticCurveTo(-22, 13, -54, 2);
    ctx.closePath();
    ctx.fillStyle = bladeGrad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Shiny white blade edge highlight
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-46, 2);
    ctx.quadraticCurveTo(-18, 9, 14, 8);
    ctx.stroke();

    // Dark walnut handle with brass rivets
    roundRectPath(ctx, 16, -9, 34, 18, 6);
    ctx.fillStyle = '#5c2c16';
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(26, 0, 2.8, 0, Math.PI * 2);
    ctx.arc(38, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Sparkle glint on the knife tip
    const glint = 0.5 + 0.5 * Math.sin(clock * 14 + o.phase);
    if (glint > 0.65) {
      ctx.strokeStyle = '#fff9d6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-42, -9);
      ctx.lineTo(-42, 3);
      ctx.moveTo(-48, -3);
      ctx.lineTo(-36, -3);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawRollingPin(o) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(o.x, o.y);

    ctx.fillStyle = 'rgba(20, 8, 4, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 38, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -14);
    // Wooden handles
    ctx.fillStyle = '#a36434';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    roundRectPath(ctx, -46, -6, 92, 12, 5);
    ctx.fill();
    ctx.stroke();

    // Rolling barrel
    const barrelGrad = ctx.createLinearGradient(0, -15, 0, 15);
    barrelGrad.addColorStop(0, '#f3ce92');
    barrelGrad.addColorStop(0.5, '#d59e58');
    barrelGrad.addColorStop(1, '#9b642c');
    roundRectPath(ctx, -28, -15, 56, 30, 8);
    ctx.fillStyle = barrelGrad;
    ctx.fill();
    ctx.stroke();

    // Flour dust stripe rolling around barrel
    const stripeY = Math.sin(o.spin) * 10;
    ctx.fillStyle = 'rgba(255, 252, 240, 0.72)';
    ctx.fillRect(-22, stripeY - 2, 44, 4);

    ctx.restore();
  }

  _drawPickup(p, clock) {
    const ctx = this.ctx;
    ctx.save();
    const hover = Math.sin(p.bobPhase) * 5;
    ctx.translate(p.x, p.y);

    // Shadow shrinks with height
    const sScale = Math.max(0.35, 1 - p.z / 220);
    ctx.fillStyle = 'rgba(20, 10, 4, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 18 * sScale, 6 * sScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -24 - p.z + hover);

    // Soft golden collect aura
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
    aura.addColorStop(0, p.kind === 'acorn' ? 'rgba(255, 224, 96, 0.65)' : 'rgba(255, 214, 72, 0.45)');
    aura.addColorStop(1, 'rgba(255, 214, 72, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    if (p.kind === 'acorn') {
      // Golden Acorn powerup
      ctx.rotate(Math.sin(clock * 4 + p.bobPhase) * 0.14);
      ctx.fillStyle = '#ffcf40';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 4, 14, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8b4a1b';
      ctx.beginPath();
      ctx.ellipse(0, -7, 16, 8, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(16, -4);
      ctx.lineTo(-16, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-2, -19, 4, 6);

      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.ellipse(-4, 2, 3, 6, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Plump Golden Corn Cob with crisp green husks
      ctx.rotate(-0.35 + Math.sin(p.bobPhase) * 0.08);
      ctx.fillStyle = '#ffd43b';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, -2, 10, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Kernel texture rows
      ctx.strokeStyle = '#d48d18';
      ctx.lineWidth = 1.6;
      for (let ky = -12; ky <= 8; ky += 6) {
        ctx.beginPath();
        ctx.moveTo(-7, ky);
        ctx.lineTo(7, ky);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.lineTo(0, 12);
      ctx.stroke();

      // Green autumn husks wrapping the base
      ctx.fillStyle = '#53943c';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-11, 2);
      ctx.quadraticCurveTo(-15, 16, 0, 19);
      ctx.quadraticCurveTo(-4, 10, -4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(11, 2);
      ctx.quadraticCurveTo(15, 16, 0, 19);
      ctx.quadraticCurveTo(4, 10, 4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  drawTurkey(t, farmerThreat, clock) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(t.x, t.y);

    // Ground shadow
    const shadowScale = Math.max(0.32, 1 - t.z / 210);
    ctx.fillStyle = 'rgba(20, 8, 4, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 34 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Blink on invulnerability after damage
    if (t.invulnTimer > 0 && t.dashTimer <= 0 && Math.floor(clock * 16) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }
    if (t.hiddenTimer > 0) {
      ctx.globalAlpha = 0.65;
    }

    const runBob = t.z > 2 ? 0 : Math.abs(Math.sin(t.runCycle)) * 6;
    const crouchScaleY = t.crouching || t.hiddenTimer > 0 ? 0.78 : 1;
    ctx.translate(0, -t.z - runBob);
    ctx.rotate(t.facingTilt + (t.dashTimer > 0 ? 0.14 : 0));
    ctx.scale(2 - t.squash, t.squash * crouchScaleY);

    // Dash golden aura
    if (t.dashTimer > 0 || t.speedBoostTimer > 0) {
      ctx.fillStyle = 'rgba(255, 214, 72, 0.3)';
      ctx.beginPath();
      ctx.ellipse(-6, -24, 48, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layered autumn tail fan feathers (spreads wide when jumping/dashing!)
    const tailSpread = t.z > 4 || t.dashTimer > 0 ? 1.18 : 1.0;
    const featherColors = ['#7c2d12', '#c94c1c', '#e88b23', '#f2bd42', '#a83c18', '#d96b1f'];
    for (let i = 0; i < 6; i++) {
      const ang = (-2.45 + i * 0.29) * tailSpread;
      ctx.save();
      ctx.translate(-16, -26);
      ctx.rotate(ang);
      ctx.fillStyle = featherColors[i];
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(24, 0, 24, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cream feather tip band
      ctx.fillStyle = '#fff0cc';
      ctx.beginPath();
      ctx.ellipse(40, 0, 6, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Pumping cartoon orange legs
    const legA = Math.sin(t.runCycle) * 14;
    const legB = Math.sin(t.runCycle + Math.PI) * 14;
    ctx.strokeStyle = '#e8821c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const stride of [legA, legB]) {
      ctx.beginPath();
      ctx.moveTo(-2, -6);
      ctx.lineTo(stride * 0.6, 10);
      ctx.lineTo(stride * 0.6 + 9, 12);
      ctx.stroke();
    }

    // Plump shaded turkey body
    const bodyGrad = ctx.createRadialGradient(4, -30, 4, 0, -24, 34);
    bodyGrad.addColorStop(0, '#b85c27');
    bodyGrad.addColorStop(0.6, '#7a3517');
    bodyGrad.addColorStop(1, '#4c1e0c');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(-2, -24, 28, 22, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Expressive flapping wing
    const wingAngle = t.z > 2 || t.dashTimer > 0
      ? Math.sin(t.flapCycle) * 0.95 - 0.35
      : Math.sin(t.runCycle * 0.9) * 0.32;
    ctx.save();
    ctx.translate(-4, -26);
    ctx.rotate(wingAngle);
    ctx.fillStyle = '#99431d';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(-2, 4, 18, 10, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Curved neck & head
    ctx.fillStyle = '#8a3c19';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -30);
    ctx.quadraticCurveTo(25, -42, 22, -55);
    ctx.arc(24, -56, 12, Math.PI * 0.85, Math.PI * 2.15);
    ctx.quadraticCurveTo(32, -34, 18, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright red wattle & dangling snood
    const wattleSwing = Math.sin(t.runCycle * 1.4) * 3;
    ctx.fillStyle = '#e02d24';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(29 + wattleSwing * 0.4, -43, 5.5, 8.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sharp golden beak (open in mid-gobble when dashing or hurt!)
    ctx.fillStyle = '#ffb82e';
    ctx.beginPath();
    ctx.moveTo(34, -58);
    ctx.lineTo(48, -53);
    ctx.lineTo(34, -49);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Red snood drooping over beak
    ctx.fillStyle = '#e02d24';
    ctx.beginPath();
    ctx.ellipse(36, -54, 3.6, 6.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Expressive cartoon eye (glances back in worry when farmer is close!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(27, -59, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const lookBack = farmerThreat > 0.5 ? -2 : 1.5;
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(27 + lookBack, -59, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(28 + lookBack, -60.5, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Determined/panicked eyebrow
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (t.dashTimer > 0) {
      ctx.moveTo(21, -66);
      ctx.lineTo(33, -63);
    } else if (farmerThreat > 0.55) {
      ctx.moveTo(21, -64);
      ctx.lineTo(32, -67);
    } else {
      ctx.moveTo(22, -66);
      ctx.lineTo(32, -65);
    }
    ctx.stroke();

    ctx.restore();
  }

  drawFarmer(f, clock) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(f.x, f.y);

    // Ground shadow
    ctx.fillStyle = 'rgba(20, 8, 4, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const bob = f.state === 'searching' ? Math.sin(clock * 4) * 2 : Math.abs(Math.sin(f.runCycle)) * 7;
    const lean = f.state === 'lunging' ? 0.24 : f.state === 'searching' ? -0.05 : 0.12;
    ctx.translate(0, -bob);
    ctx.rotate(lean);

    // Heavy muddy farm boots striding
    const stride = f.state === 'searching' ? 0 : Math.sin(f.runCycle) * 16;
    ctx.fillStyle = '#3b2113';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    roundRectPath(ctx, -12 + stride, -4, 24, 16, 6);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, -12 - stride, -2, 24, 16, 6);
    ctx.fill();
    ctx.stroke();

    // Red plaid flannel torso + indigo denim overalls
    roundRectPath(ctx, -24, -64, 48, 62, 14);
    ctx.fillStyle = '#c43427';
    ctx.fill();
    ctx.stroke();

    // Plaid cross stripes
    ctx.strokeStyle = 'rgba(40, 10, 8, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-22, -48);
    ctx.lineTo(22, -48);
    ctx.moveTo(-6, -62);
    ctx.lineTo(-6, -24);
    ctx.moveTo(8, -62);
    ctx.lineTo(8, -24);
    ctx.stroke();

    // Denim overalls bib & straps
    ctx.fillStyle = '#2d4f7c';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    roundRectPath(ctx, -21, -38, 42, 38, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-16, -62, 9, 28);
    ctx.strokeRect(-16, -62, 9, 28);
    ctx.fillRect(7, -62, 9, 28);
    ctx.strokeRect(7, -62, 9, 28);

    // Brass overall buttons
    ctx.fillStyle = '#f5c749';
    ctx.beginPath();
    ctx.arc(-11, -36, 3.2, 0, Math.PI * 2);
    ctx.arc(11, -36, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Expressive head
    ctx.fillStyle = '#f5c29b';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(4, -78, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy cheek & stern eye
    ctx.fillStyle = 'rgba(220, 80, 62, 0.4)';
    ctx.beginPath();
    ctx.arc(12, -73, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(13, -81, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(15, -81, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Furrowed angry eyebrow
    ctx.strokeStyle = '#5c2d16';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(7, -88);
    ctx.lineTo(20, -84);
    ctx.stroke();

    // Big bushy handlebar mustache
    ctx.fillStyle = '#6e3819';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(4, -71);
    ctx.quadraticCurveTo(16, -77, 26, -69);
    ctx.quadraticCurveTo(16, -63, 4, -67);
    ctx.quadraticCurveTo(-6, -63, -10, -70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wide-brimmed woven straw hat
    ctx.fillStyle = '#e5b857';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(2, -93, 34, 8.5, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -95, 18, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red hat ribbon
    ctx.fillStyle = '#c43427';
    ctx.fillRect(-15, -99, 34, 6);

    // Reaching arm wielding a gleaming 2-prong carving/roasting fork!
    ctx.save();
    ctx.translate(16, -50);
    const armSwing = f.state === 'lunging' ? -0.18 : Math.sin(f.runCycle) * 0.25 - 0.1;
    ctx.rotate(armSwing);
    ctx.fillStyle = '#c43427';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    roundRectPath(ctx, -4, -6, 30, 13, 6);
    ctx.fill();
    ctx.stroke();

    // Hand
    ctx.fillStyle = '#f5c29b';
    ctx.beginPath();
    ctx.arc(28, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Roasting fork shaft & twin prongs
    ctx.strokeStyle = '#693418';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(44, -2);
    ctx.stroke();

    ctx.strokeStyle = '#dce6f0';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(42, -2);
    ctx.lineTo(68, -4);
    ctx.moveTo(58, -4);
    ctx.lineTo(74, -11);
    ctx.moveTo(58, -3);
    ctx.lineTo(74, 4);
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Comic speech bubble / state icon above Farmer Hank!
    if (f.state === 'searching') {
      this._drawBubble(f.x + 12, f.y - 128, '?  WHERE?', '#ffd857', PALETTE.ink);
    } else if (f.state === 'lunging') {
      this._drawBubble(f.x + 16, f.y - 128, '!  GOTCHA!', '#e6392c', '#fff7e5');
    } else if (f.calloutTimer > 0 && f.callout) {
      this._drawBubble(f.x + 28, f.y - 124, f.callout, '#fff5e1', PALETTE.ink);
    }
  }

  _drawBubble(x, y, text, bg, fg) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '900 13px "Trebuchet MS", sans-serif';
    const w = Math.max(76, ctx.measureText(text).width + 22);
    const clampedX = Math.max(w * 0.5 + 10, x);
    roundRectPath(ctx, clampedX - w * 0.5, y - 16, w, 28, 12);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, clampedX, y - 2);
    ctx.restore();
  }

  _drawIncomingWarnings(obstacles, clock) {
    const ctx = this.ctx;
    for (const o of obstacles) {
      if (o.kind === 'knife' && o.variant === 'thrown' && o.x > GAME_WIDTH - 20 && o.x < GAME_WIDTH + 340) {
        const pulse = 0.72 + Math.sin(clock * 18) * 0.28;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.translate(GAME_WIDTH - 48, o.y - 24);
        ctx.fillStyle = '#e03124';
        ctx.strokeStyle = '#fff5e1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.lineTo(22, 16);
        ctx.lineTo(-22, 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fff5e1';
        ctx.font = '900 20px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', 0, 2);
        ctx.restore();
      }
    }
  }

  _drawParticles(particles) {
    const ctx = this.ctx;
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y - p.z);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.kind === 'feather') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'dust') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (1.2 - alpha * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
      }
      ctx.restore();
    }
  }

  _drawAmbientLeaves(leaves) {
    const ctx = this.ctx;
    for (const l of leaves) {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.rot);
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, l.size, l.size * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawFloatTexts(floatTexts) {
    const ctx = this.ctx;
    for (const ft of floatTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 2.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(22 * ft.scale)}px "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = PALETTE.ink;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  _drawStageBanner(world) {
    if (world.stageBannerTimer <= 0) return;
    const ctx = this.ctx;
    const alpha = Math.min(1, world.stageBannerTimer * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    roundRectPath(ctx, GAME_WIDTH * 0.5 - 230, 108, 460, 50, 16);
    ctx.fillStyle = 'rgba(46, 22, 12, 0.88)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#ffe588';
    ctx.font = '900 22px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(world.stageBanner.toUpperCase(), GAME_WIDTH * 0.5, 133);
    ctx.restore();
  }
}
