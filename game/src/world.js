// Gobble Bolt — world simulation, procedural stage waves, farmer chase AI, collisions, and scoring.

import {
  GAME_WIDTH,
  GOAL_DISTANCE,
  TRACK_TOP,
  TRACK_BOTTOM,
  TRACK_LANES,
  TURKEY_MIN_X,
  TURKEY_MAX_X,
  PHYSICS,
  SCORING,
  STAGES,
  getStageForDistance,
} from './config.js';
import {
  createTurkey,
  createFarmer,
  createOven,
  createKnife,
  createRollingPin,
  createCover,
  createCorn,
  createParticle,
  createFloatText,
  createAmbientLeaf,
  turkeyCanDash,
} from './entities.js';

const FARMER_SHOUTS = [
  'GET BACK HERE!',
  'DINNER TIME!',
  'PREHEAT TO 450!',
  'NICE TRY, BIRD!',
  'INTO THE PAN!',
];

export class EscapeWorld {
  constructor(sound) {
    this.sound = sound;
    this.reset();
  }

  reset() {
    this.turkey = createTurkey();
    this.farmer = createFarmer();
    this.obstacles = [];
    this.pickups = [];
    this.covers = [];
    this.particles = [];
    this.floatTexts = [];
    this.leaves = Array.from({ length: 18 }, () => createAmbientLeaf(true));

    this.distance = 0;
    this.score = 0;
    this.cornCollected = 0;
    this.acornsCollected = 0;
    this.nearMisses = 0;
    this.hidesPulled = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.scrollPx = 0;
    this.elapsed = 0;
    this.stageIndex = 0;
    this.stageBanner = STAGES[0].name;
    this.stageBannerTimer = 2.4;

    this.spawnTimer = 0.85;
    this.coverTimer = 4.2;
    this.patternCounter = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.hitstopTimer = 0;
    this.caughtReason = '';
    this.finishGateX = null;

    // Seed an inviting opening row of golden corn and a visible first obstacle
    this._seedOpeningScene();
  }

  _seedOpeningScene() {
    for (let i = 0; i < 4; i++) {
      this.pickups.push(createCorn(700 + i * 68, TRACK_LANES[1], 0, false));
    }
    this.obstacles.push(createOven(1080, 0, 0));
    this.obstacles.push(createKnife(1210, 2, 'thrown', 0));
    this.covers.push(createCover(940, 2, 'farmyard'));
  }

  getCurrentStage() {
    return getStageForDistance(this.distance);
  }

  getProgress() {
    return Math.min(1, this.distance / GOAL_DISTANCE);
  }

  getSpeed() {
    const prog = this.getProgress();
    const base = PHYSICS.baseSpeed + (PHYSICS.maxSpeed - PHYSICS.baseSpeed) * Math.pow(prog, 0.92);
    const dashAdd = this.turkey.dashTimer > 0 ? PHYSICS.dashSpeedBonus : 0;
    const boostAdd = this.turkey.speedBoostTimer > 0 ? 115 : 0;
    const hurtMul = this.turkey.hurtTimer > 0 ? 0.68 : 1;
    return (base + dashAdd + boostAdd) * hurtMul;
  }

  updateIdleDiorama(dt) {
    this.elapsed += dt;
    this.scrollPx += 135 * dt;
    this.turkey.x = 415 + Math.sin(this.elapsed * 2.1) * 24;
    this.turkey.y = TRACK_LANES[1] + Math.sin(this.elapsed * 1.4) * 24;
    this.turkey.z = Math.max(0, Math.sin(this.elapsed * 3.4) * 26);
    this.turkey.runCycle += dt * 13;
    this.turkey.flapCycle += dt * 16;

    this.farmer.x = 165 + Math.sin(this.elapsed * 2.1 - 0.6) * 16;
    this.farmer.y = this.turkey.y + Math.sin(this.elapsed * 1.7) * 8;
    this.farmer.runCycle += dt * 12;
    this.farmer.threat = 0.42;

    // Keep diorama showcase props neatly framed in the open left/lower area (never behind the rules card)
    if (this.obstacles.length >= 2) {
      this.obstacles[0].x = 655;
      this.obstacles[0].y = TRACK_LANES[0] + 10;
      this.obstacles[0].heatPhase += dt * 7;
      this.obstacles[1].x = 660 + Math.sin(this.elapsed * 2.4) * 24;
      this.obstacles[1].y = TRACK_LANES[2] - 8;
      this.obstacles[1].phase += dt * 8;
    }
    this.covers.length = 0;
    for (let i = 0; i < this.pickups.length; i++) {
      this.pickups[i].x = 520 + i * 54;
      this.pickups[i].y = TRACK_LANES[1] + 6;
      this.pickups[i].bobPhase += dt * 5;
    }

    this._updateAmbientLeaves(dt);
  }

  updateEndBackdrop(dt) {
    this.elapsed += dt;
    this._updateAmbientLeaves(dt);
  }

  update(dt, input) {
    this.elapsed += dt;
    this._updateAmbientLeaves(dt);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this._updateParticles(dt * 0.35);
      return null;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.stageBannerTimer > 0) {
      this.stageBannerTimer = Math.max(0, this.stageBannerTimer - dt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    const speed = this.getSpeed();
    this.scrollPx += speed * dt;
    this.distance += speed * PHYSICS.metersPerPixel * dt;

    // Stage transition check
    const stage = this.getCurrentStage();
    if (stage.index > this.stageIndex) {
      this.stageIndex = stage.index;
      this.stageBanner = stage.name;
      this.stageBannerTimer = 2.8;
      this.score += SCORING.stageClearBonus;
      this.sound.playStageClear();
      this.floatTexts.push(
        createFloatText(this.turkey.x, this.turkey.y - 95, `${stage.shortName}! +${SCORING.stageClearBonus}`, '#ffd452', 1.25),
      );
      // Slight breather when entering a new stage
      this.farmer.threat = Math.max(0.18, this.farmer.threat - 0.12);
    }

    // Spawn Freedom Gate when nearing 1200m
    const metersLeft = GOAL_DISTANCE - this.distance;
    if (metersLeft <= 38 && this.finishGateX === null) {
      this.finishGateX = GAME_WIDTH + 160;
    }
    if (this.finishGateX !== null) {
      this.finishGateX -= speed * dt;
    }

    this._updateTurkey(dt, input, speed);
    this._updateFarmer(dt, speed);
    this._updateSpawning(dt, stage, metersLeft);
    this._updateCovers(dt, speed, input);
    this._updateObstacles(dt, speed);
    this._updatePickups(dt, speed);
    this._updateParticles(dt);

    // Chase music heartbeat
    const speedRatio = Math.min(1, (speed - PHYSICS.baseSpeed) / (PHYSICS.maxSpeed - PHYSICS.baseSpeed));
    this.sound.updateMusic(dt, speedRatio, this.farmer.threat);

    // Check win condition: reached 1200m Freedom Gate!
    if (this.distance >= GOAL_DISTANCE) {
      this.distance = GOAL_DISTANCE;
      this.score += this.turkey.lives * SCORING.lifeRemainingBonus;
      return 'escaped';
    }

    // Check lose condition: out of lives or caught by Farmer Hank
    if (this.turkey.lives <= 0) {
      this.caughtReason = 'Ran out of feathers!';
      return 'caught';
    }
    if (this.farmer.threat >= 1.0) {
      this.caughtReason = 'Farmer Hank nabbed Barnaby!';
      return 'caught';
    }

    return null;
  }

  _updateTurkey(dt, input, speed) {
    const t = this.turkey;
    const move = input.getMoveVector();

    t.crouching = input.isCrouchHeld() && t.z <= 2;

    // Smooth steering in both depth (Y) and horizontal surge (X)
    const targetVy = move.y * PHYSICS.steerSpeedY;
    const targetVx = move.x * PHYSICS.steerSpeedX;
    t.vy += (targetVy - t.vy) * Math.min(1, dt * 18);
    t.vx += (targetVx - t.vx) * Math.min(1, dt * 14);

    t.x = Math.max(TURKEY_MIN_X, Math.min(TURKEY_MAX_X, t.x + t.vx * dt));
    t.y = Math.max(TRACK_TOP, Math.min(TRACK_BOTTOM, t.y + t.vy * dt));
    t.facingTilt = t.vy * 0.00055;

    // Timers
    if (t.dashTimer > 0) t.dashTimer = Math.max(0, t.dashTimer - dt);
    if (t.dashCooldown > 0) t.dashCooldown = Math.max(0, t.dashCooldown - dt);
    if (t.invulnTimer > 0) t.invulnTimer = Math.max(0, t.invulnTimer - dt);
    if (t.hurtTimer > 0) t.hurtTimer = Math.max(0, t.hurtTimer - dt);
    if (t.hiddenTimer > 0) t.hiddenTimer = Math.max(0, t.hiddenTimer - dt);
    if (t.hideCooldown > 0) t.hideCooldown = Math.max(0, t.hideCooldown - dt);
    if (t.speedBoostTimer > 0) t.speedBoostTimer = Math.max(0, t.speedBoostTimer - dt);

    t.stamina = Math.min(100, t.stamina + PHYSICS.staminaRegenPerSec * dt);

    // Jump with Space
    if (input.consumeJump() && t.z <= 4) {
      t.vz = PHYSICS.jumpVelocity;
      t.z = 5;
      t.squash = 1.24;
      t.hiddenTimer = 0;
      this.sound.playJump();
      this._burstFeathers(t.x - 10, t.y, 12, 6);
    }

    // Feather Dash with Shift or double-tap Space
    if (input.consumeDash() && turkeyCanDash(t)) {
      t.dashTimer = PHYSICS.dashDuration;
      t.dashCooldown = PHYSICS.dashCooldown;
      t.stamina = Math.max(0, t.stamina - 65);
      t.invulnTimer = Math.max(t.invulnTimer, PHYSICS.dashDuration + 0.14);
      t.squash = 0.82;
      t.hiddenTimer = 0;
      // Surge forward & push farmer back slightly
      t.x = Math.min(TURKEY_MAX_X, t.x + 56);
      this.farmer.threat = Math.max(0.14, this.farmer.threat - 0.11);
      this.sound.playDash();
      this._burstFeathers(t.x - 18, t.y, t.z + 18, 10);
      this.floatTexts.push(createFloatText(t.x, t.y - t.z - 68, 'FEATHER DASH!', '#ffe066', 0.95));
    }

    // Vertical jump & wing-flutter physics
    if (t.z > 0 || t.vz > 0) {
      const fluttering = input.isJumpHeld() && t.vz < 80;
      const g = fluttering ? PHYSICS.flutterGravity : PHYSICS.gravity;
      t.vz -= g * dt;
      t.z += t.vz * dt;
      if (t.z <= 0) {
        t.z = 0;
        t.vz = 0;
        t.squash = 0.8;
        this._burstDust(t.x, t.y, 5);
      }
    }

    t.squash += (1 - t.squash) * Math.min(1, dt * 12);
    t.runCycle += dt * (speed * 0.038);
    t.flapCycle += dt * (t.z > 4 || t.dashTimer > 0 ? 28 : 11);

    // Running dust & dash feather trail
    if (t.z <= 2 && Math.random() < dt * 14) {
      this.particles.push(
        createParticle(t.x - 24, t.y + 6, 2, {
          vx: -speed * 0.35,
          vy: (Math.random() - 0.5) * 18,
          vz: 15 + Math.random() * 35,
          size: 5 + Math.random() * 4,
          color: '#e6c99b',
          kind: 'dust',
          life: 0.36,
        }),
      );
    }
    if (t.dashTimer > 0 && Math.random() < dt * 36) {
      this._burstFeathers(t.x - 18, t.y, t.z + 20, 1);
    }
  }

  _updateFarmer(dt, speed) {
    const f = this.farmer;
    const t = this.turkey;

    if (f.calloutTimer > 0) f.calloutTimer = Math.max(0, f.calloutTimer - dt);
    if (f.lungeCooldown > 0) f.lungeCooldown = Math.max(0, f.lungeCooldown - dt);

    // Farmer threat naturally rises if turkey hangs back on the left, or drops when sprinting forward/boosting
    const leftPressure = Math.max(0, (TURKEY_MIN_X + 125 - t.x) / 140);
    const forwardRelief = Math.max(0, (t.x - 490) / 260);
    const stageAggression = 0.014 + this.stageIndex * 0.008;

    if (f.state === 'searching') {
      f.stateTimer -= dt;
      f.threat = Math.max(0.12, f.threat - 0.14 * dt);
      f.runCycle += dt * 4;
      if (f.stateTimer <= 0) {
        f.state = 'chasing';
        f.callout = 'THERE YOU ARE!';
        f.calloutTimer = 1.4;
      }
    } else if (f.state === 'lunging') {
      f.stateTimer -= dt;
      f.y += (f.lungeTargetY - f.y) * Math.min(1, dt * 10);
      f.runCycle += dt * 20;
      if (f.stateTimer <= 0) {
        f.state = 'chasing';
        f.lungeCooldown = Math.max(3.0, 5.2 - this.stageIndex * 0.7);
      }
    } else {
      // Standard chase & cornering pressure
      const deltaThreat =
        (stageAggression + leftPressure * 0.085 - forwardRelief * 0.042 - (t.speedBoostTimer > 0 ? 0.09 : 0)) * dt;
      f.threat = Math.max(0.14, Math.min(1.0, f.threat + deltaThreat));

      // Smoothly track Barnaby's lane
      const trackRate = 3.2 + this.stageIndex * 0.65;
      f.y += (t.y - f.y) * Math.min(1, dt * trackRate);
      f.runCycle += dt * (speed * 0.035);

      // Occasional comic farmer shout
      if (f.calloutTimer <= 0 && Math.random() < dt * 0.24) {
        f.callout = FARMER_SHOUTS[Math.floor(Math.random() * FARMER_SHOUTS.length)];
        f.calloutTimer = 1.65;
      }

      // Cornering lunge when farmer gets close!
      if (f.threat > 0.56 && f.lungeCooldown <= 0 && t.hiddenTimer <= 0) {
        f.state = 'lunging';
        f.stateTimer = 0.85;
        f.lungeTargetY = t.y;
        f.callout = 'GOTCHA!';
        f.calloutTimer = 1.1;
        this.sound.playFarmerLunge();
      }
    }

    // Visual horizontal position of Farmer Hank relative to threat & lunge state
    const lungeOffset = f.state === 'lunging' ? Math.sin((1 - f.stateTimer / 0.85) * Math.PI) * 86 : 0;
    const minFarmerX = 62;
    const catchX = t.x - 42;
    const baseX = minFarmerX + (catchX - minFarmerX) * Math.min(1, f.threat * 0.94);
    f.x = Math.min(t.x - 32, baseX + lungeOffset);

    // Direct contact during a cornering lunge hurts Barnaby if not airborne/dashing/invulnerable
    if (
      f.state === 'lunging' &&
      t.invulnTimer <= 0 &&
      t.hiddenTimer <= 0 &&
      t.z < 36 &&
      Math.abs(f.x + 56 - t.x) < 40 &&
      Math.abs(f.y - t.y) < 34
    ) {
      this._damageTurkey('FARMER LUNGE!');
    }
  }

  _updateSpawning(dt, stage, metersLeft) {
    if (metersLeft < 28) return; // Clear runway into the Freedom Gate

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.patternCounter++;
      this._spawnWave(stage);
      const jitter = 0.85 + Math.random() * 0.32;
      this.spawnTimer = stage.spawnInterval * jitter;
    }

    this.coverTimer -= dt;
    if (this.coverTimer <= 0) {
      const lane = Math.floor(Math.random() * 3);
      this.covers.push(createCover(GAME_WIDTH + 120, lane, stage.id));
      this.coverTimer = 5.4 + Math.random() * 2.6;
    }
  }

  _spawnWave(stage) {
    const xBase = GAME_WIDTH + 110;
    const lanes = [0, 1, 2];
    const primaryLane = lanes[Math.floor(Math.random() * lanes.length)];
    const otherLanes = lanes.filter((l) => l !== primaryLane);
    const secondLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
    const safeLane = otherLanes.find((l) => l !== secondLane);

    const roll = Math.random();

    if (roll < 0.34) {
      // Oven in one lane with a high jump-arc of golden corn directly above it!
      this.obstacles.push(createOven(xBase, primaryLane, stage.index));
      for (let i = -1; i <= 1; i++) {
        const arcZ = i === 0 ? 108 : 74;
        this.pickups.push(createCorn(xBase + i * 54, TRACK_LANES[primaryLane], arcZ, false));
      }
      // Optional second threat in stage 2+ while keeping one full lane clear
      if (stage.index >= 1 && Math.random() < 0.65) {
        const isThrown = Math.random() < stage.thrownKnifeChance;
        this.obstacles.push(createKnife(xBase + 160, secondLane, isThrown ? 'thrown' : 'chopper', stage.index));
      }
    } else if (roll < 0.66) {
      // Gleaming carving knife (thrown or chopping) + corn trail in a safe weaving lane
      const variant = Math.random() < stage.thrownKnifeChance + 0.15 ? 'thrown' : 'chopper';
      this.obstacles.push(createKnife(xBase + 60, primaryLane, variant, stage.index));
      for (let i = 0; i < 3; i++) {
        this.pickups.push(createCorn(xBase - 20 + i * 64, TRACK_LANES[safeLane], 0, false));
      }
      if (stage.index >= 2) {
        this.obstacles.push(createOven(xBase + 20, secondLane, stage.index));
      }
    } else if (roll < 0.86) {
      // Double-lane pinch (Oven + Knife or Rolling Pin) forcing a jump or smart lane choice!
      this.obstacles.push(createOven(xBase, primaryLane, stage.index));
      if (stage.index === 2 && Math.random() < 0.5) {
        this.obstacles.push(createRollingPin(xBase + 90, secondLane));
      } else {
        this.obstacles.push(createKnife(xBase + 130, secondLane, 'chopper', stage.index));
      }
      // Rewarding corn line along the open lane
      for (let i = 0; i < 3; i++) {
        this.pickups.push(createCorn(xBase + i * 58, TRACK_LANES[safeLane], 0, false));
      }
    } else {
      // Bonus Golden Acorn sprint guarded by a thrown carving knife!
      this.obstacles.push(createKnife(xBase + 150, primaryLane, 'thrown', stage.index));
      this.pickups.push(createCorn(xBase + 40, TRACK_LANES[primaryLane], 88, true));
      this.pickups.push(createCorn(xBase - 30, TRACK_LANES[secondLane], 0, false));
      this.pickups.push(createCorn(xBase + 110, TRACK_LANES[secondLane], 0, false));
    }
  }

  _updateCovers(dt, speed, input) {
    const t = this.turkey;
    for (let i = this.covers.length - 1; i >= 0; i--) {
      const c = this.covers[i];
      c.x -= speed * dt;
      c.bob += dt * 4;

      if (
        !c.used &&
        t.hideCooldown <= 0 &&
        t.z < 18 &&
        Math.abs(c.x - t.x) < 48 &&
        Math.abs(c.y - t.y) < 34
      ) {
        // Ducking into cover (automatic on passing through or crouching) throws off Farmer Hank!
        const deliberate = input.isCrouchHeld() || this.farmer.threat > 0.34;
        if (deliberate) {
          c.used = true;
          t.hiddenTimer = 1.05;
          t.hideCooldown = PHYSICS.hideCooldown;
          t.invulnTimer = Math.max(t.invulnTimer, 0.75);
          this.hidesPulled++;
          this.score += 60;
          this.farmer.state = 'searching';
          this.farmer.stateTimer = 1.7;
          this.farmer.callout = "WHERE'D HE GO?!";
          this.farmer.calloutTimer = 1.7;
          this.sound.playHide();
          this.floatTexts.push(createFloatText(t.x, t.y - 68, 'HIDDEN! +60', '#9ef07a', 1.05));
          this._burstDust(c.x, c.y, 7);
        }
      }

      if (c.x < -140) {
        this.covers.splice(i, 1);
      }
    }
  }

  _updateObstacles(dt, speed) {
    const t = this.turkey;
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      const extra = o.extraSpeed ?? 0;
      o.x -= (speed + extra) * dt;

      if (o.kind === 'oven') {
        o.heatPhase += dt * 7;
        if (!o.roared && o.x < GAME_WIDTH - 40) {
          o.roared = true;
          this.sound.playOvenRoar();
        }
        if (Math.random() < dt * 10) {
          this.particles.push(
            createParticle(o.x + (Math.random() - 0.5) * 34, o.y - 12, 48, {
              vx: -speed * 0.25,
              vy: 0,
              vz: 70 + Math.random() * 50,
              size: 4 + Math.random() * 4,
              color: Math.random() < 0.5 ? '#ff7b24' : '#ffd24c',
              kind: 'spark',
              life: 0.45,
            }),
          );
        }
      } else if (o.kind === 'knife') {
        o.phase += dt * 9;
        if (!o.whooshed && o.x < GAME_WIDTH - 10) {
          o.whooshed = true;
          this.sound.playKnifeWhoosh();
        }
      } else if (o.kind === 'pin') {
        o.spin += dt * 12;
      }

      // Fair, generous hitbox checks
      const dx = Math.abs(o.x - t.x);
      const dy = Math.abs(o.y - t.y);
      const hitW = o.w * 0.41 + 16;
      const hitY = 26;
      const clearedByJump = t.z >= o.jumpClearZ;

      if (!o.hit && dx < hitW && dy < hitY) {
        if (clearedByJump) {
          if (!o.nearMissed) {
            o.nearMissed = true;
            this.nearMisses++;
            this.score += SCORING.nearMissBonus;
            this.sound.playNearMiss();
            this.floatTexts.push(createFloatText(t.x, t.y - t.z - 64, `VAULT! +${SCORING.nearMissBonus}`, '#8ce8ff', 0.95));
          }
        } else if (t.invulnTimer <= 0 && t.hiddenTimer <= 0) {
          o.hit = true;
          const label = o.kind === 'oven' ? 'HOT OVEN!' : o.kind === 'knife' ? 'SHARP BLADE!' : 'BONK!';
          this._damageTurkey(label);
        }
      } else if (!o.hit && !o.nearMissed && o.x < t.x - hitW && dx < hitW + 26 && dy < 54 && t.invulnTimer <= 0) {
        // Close lateral dodge bonus
        o.nearMissed = true;
        this.nearMisses++;
        this.score += 35;
        this.sound.playNearMiss();
        this.floatTexts.push(createFloatText(t.x, t.y - t.z - 54, 'CLOSE CALL! +35', '#ffd76b', 0.85));
      }

      if (o.x < -180) {
        this.obstacles.splice(i, 1);
      }
    }
  }

  _damageTurkey(reasonLabel) {
    const t = this.turkey;
    t.lives = Math.max(0, t.lives - 1);
    t.invulnTimer = PHYSICS.invulnDuration;
    t.hurtTimer = 0.45;
    t.squash = 0.72;
    this.combo = 0;
    this.comboTimer = 0;

    // Farmer Hank surges closer whenever Barnaby gets bumped!
    this.farmer.threat = Math.min(0.96, this.farmer.threat + 0.24);
    this.farmer.callout = 'ALMOST GOT YOU!';
    this.farmer.calloutTimer = 1.5;

    this.shakeTimer = 0.34;
    this.shakeIntensity = 12;
    this.hitstopTimer = 0.065;
    this.sound.playHit();
    this._burstFeathers(t.x, t.y, t.z + 24, 16);
    this.floatTexts.push(createFloatText(t.x, t.y - t.z - 76, `${reasonLabel} -1 LIFE`, '#ff5d47', 1.15));
  }

  _updatePickups(dt, speed) {
    const t = this.turkey;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.x -= speed * dt;
      p.bobPhase += dt * 6;

      if (!p.collected) {
        const dx = Math.abs(p.x - t.x);
        const dy = Math.abs(p.y - t.y);
        const dz = Math.abs(p.z - (t.z + 18));
        if (dx < 46 && dy < 40 && dz < 60) {
          p.collected = true;
          if (p.kind === 'acorn') {
            this.acornsCollected++;
            this.score += SCORING.acornBonus;
            t.stamina = 100;
            t.speedBoostTimer = 2.4;
            this.farmer.threat = Math.max(0.14, this.farmer.threat - 0.14);
            this.sound.playAcorn();
            this.floatTexts.push(createFloatText(p.x, p.y - p.z - 42, `GOLDEN ACORN! +${SCORING.acornBonus}`, '#ffdf5e', 1.15));
            this._burstSparks(p.x, p.y, p.z + 14, '#ffe169', 12);
          } else {
            this.cornCollected++;
            this.combo = Math.min(SCORING.maxCombo, this.combo + 1);
            this.comboTimer = SCORING.comboWindow;
            const mult = 1 + Math.floor((this.combo - 1) / 2);
            const gained = SCORING.cornBase * mult;
            this.score += gained;
            t.stamina = Math.min(100, t.stamina + PHYSICS.cornStaminaGain);
            this.sound.playCorn(this.combo);
            const tag = mult > 1 ? `+${gained} x${mult}` : `+${gained}`;
            this.floatTexts.push(createFloatText(p.x, p.y - p.z - 36, tag, '#ffe56b', mult > 1 ? 1.05 : 0.9));
            this._burstSparks(p.x, p.y, p.z + 12, '#ffd942', 7);
          }
        }
      }

      if (p.collected || p.x < -80) {
        this.pickups.splice(i, 1);
      }
    }
  }

  _burstFeathers(x, y, z, count) {
    const colors = ['#9b4319', '#d97324', '#f2b749', '#6b2c12', '#fff1d0'];
    for (let i = 0; i < count; i++) {
      this.particles.push(
        createParticle(x, y, z, {
          vx: -120 + (Math.random() - 0.5) * 210,
          vy: (Math.random() - 0.5) * 70,
          vz: 90 + Math.random() * 190,
          size: 7 + Math.random() * 6,
          color: colors[i % colors.length],
          kind: 'feather',
          life: 0.65 + Math.random() * 0.4,
        }),
      );
    }
  }

  _burstSparks(x, y, z, color, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push(
        createParticle(x, y, z, {
          vx: (Math.random() - 0.5) * 200,
          vy: (Math.random() - 0.5) * 60,
          vz: 80 + Math.random() * 160,
          size: 4 + Math.random() * 4,
          color,
          kind: 'spark',
          life: 0.4 + Math.random() * 0.25,
        }),
      );
    }
  }

  _burstDust(x, y, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push(
        createParticle(x + (Math.random() - 0.5) * 28, y + 6, 4, {
          vx: -90 + (Math.random() - 0.5) * 110,
          vy: (Math.random() - 0.5) * 30,
          vz: 30 + Math.random() * 65,
          size: 6 + Math.random() * 6,
          color: '#e0c093',
          kind: 'dust',
          life: 0.42,
        }),
      );
    }
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      p.vz -= (p.kind === 'feather' ? 320 : 540) * dt;
      p.rot += p.vrot * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.life -= dt;
      ft.y -= 52 * dt;
      if (ft.life <= 0) this.floatTexts.splice(i, 1);
    }
  }

  _updateAmbientLeaves(dt) {
    for (let i = 0; i < this.leaves.length; i++) {
      const l = this.leaves[i];
      l.sway += dt * 3.1;
      l.x += l.vx * dt;
      l.y += (l.vy + Math.sin(l.sway) * 18) * dt;
      l.rot += l.vrot * dt;
      if (l.x < -30 || l.y > 460) {
        this.leaves[i] = createAmbientLeaf(false);
      }
    }
  }
}
