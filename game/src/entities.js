// Gobble Bolt — entity factories and physics/AI helpers for the turkey, farmer, hazards, and pickups.

import {
  GAME_WIDTH,
  TRACK_LANES,
  TURKEY_HOME_X,
  MAX_LIVES,
  PHYSICS,
} from './config.js';

export function createTurkey() {
  return {
    x: TURKEY_HOME_X,
    y: TRACK_LANES[1],
    z: 0,
    vz: 0,
    vx: 0,
    vy: 0,
    lives: MAX_LIVES,
    stamina: 100,
    dashTimer: 0,
    dashCooldown: 0,
    invulnTimer: 0,
    hurtTimer: 0,
    hiddenTimer: 0,
    hideCooldown: 0,
    speedBoostTimer: 0,
    runCycle: 0,
    flapCycle: 0,
    squash: 1,
    facingTilt: 0,
    crouching: false,
  };
}

export function createFarmer() {
  return {
    x: 108,
    y: TRACK_LANES[1],
    threat: 0.24,      // 0 = far behind, 1 = catches Barnaby!
    state: 'chasing',  // 'chasing' | 'searching' | 'lunging' | 'stunned'
    stateTimer: 0,
    lungeCooldown: 4.5,
    lungeTargetY: TRACK_LANES[1],
    runCycle: 0,
    callout: '',
    calloutTimer: 0,
  };
}

export function createOven(x, laneIndex, stageIndex) {
  const y = TRACK_LANES[laneIndex];
  return {
    kind: 'oven',
    x,
    y,
    lane: laneIndex,
    w: 94,
    h: 78,
    jumpClearZ: 64,
    heatPhase: Math.random() * Math.PI * 2,
    doorPulse: stageIndex >= 1 ? 1 : 0.45,
    roared: false,
    nearMissed: false,
    hit: false,
  };
}

export function createKnife(x, laneIndex, variant = 'thrown', stageIndex = 0) {
  const y = TRACK_LANES[laneIndex];
  const isThrown = variant === 'thrown';
  return {
    kind: 'knife',
    variant, // 'thrown' (fast gliding blade) | 'chopper' (bobbing cleaver block)
    x,
    y,
    lane: laneIndex,
    w: isThrown ? 92 : 76,
    h: 34,
    z: isThrown ? 22 : 12,
    jumpClearZ: isThrown ? 54 : 66,
    extraSpeed: isThrown ? 170 + stageIndex * 45 : 0,
    phase: Math.random() * Math.PI * 2,
    whooshed: false,
    nearMissed: false,
    hit: false,
    warningX: GAME_WIDTH - 48,
  };
}

export function createRollingPin(x, laneIndex) {
  const y = TRACK_LANES[laneIndex];
  return {
    kind: 'pin',
    x,
    y,
    lane: laneIndex,
    w: 74,
    h: 32,
    z: 0,
    jumpClearZ: 48,
    extraSpeed: 95,
    spin: 0,
    nearMissed: false,
    hit: false,
  };
}

export function createCover(x, laneIndex, stageId) {
  const y = TRACK_LANES[laneIndex];
  return {
    kind: 'cover',
    style: stageId === 'kitchen' ? 'crate' : stageId === 'barn' ? 'barrel' : 'haystack',
    x,
    y,
    lane: laneIndex,
    w: 78,
    h: 64,
    used: false,
    bob: Math.random() * Math.PI * 2,
  };
}

export function createCorn(x, y, z = 0, isAcorn = false) {
  return {
    kind: isAcorn ? 'acorn' : 'corn',
    x,
    y,
    z,
    collected: false,
    bobPhase: Math.random() * Math.PI * 2,
  };
}

export function createParticle(x, y, z, opts = {}) {
  return {
    x,
    y,
    z,
    vx: opts.vx ?? (Math.random() - 0.5) * 140,
    vy: opts.vy ?? (Math.random() - 0.5) * 40,
    vz: opts.vz ?? 80 + Math.random() * 140,
    size: opts.size ?? 7,
    color: opts.color ?? '#e87822',
    kind: opts.kind ?? 'feather', // 'feather' | 'spark' | 'dust' | 'smoke' | 'leaf' | 'confetti'
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 10,
    life: opts.life ?? 0.7,
    maxLife: opts.life ?? 0.7,
  };
}

export function createFloatText(x, y, text, color = '#fff5e1', scale = 1) {
  return {
    x,
    y,
    text,
    color,
    scale,
    life: 0.95,
    maxLife: 0.95,
  };
}

export function createAmbientLeaf(randomX = true) {
  const colors = ['#d94e28', '#f08a24', '#e8b532', '#a83324', '#c96b27'];
  return {
    x: randomX ? Math.random() * GAME_WIDTH : GAME_WIDTH + 30 + Math.random() * 120,
    y: 70 + Math.random() * 340,
    size: 7 + Math.random() * 7,
    vx: -45 - Math.random() * 75,
    vy: 14 + Math.random() * 26,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 3.5,
    sway: Math.random() * Math.PI * 2,
    color: colors[Math.floor(Math.random() * colors.length)],
  };
}

export function isTurkeyAirborne(turkey) {
  return turkey.z > 2;
}

export function turkeyCanDash(turkey) {
  return (
    turkey.dashTimer <= 0 &&
    turkey.dashCooldown <= 0 &&
    turkey.stamina >= PHYSICS.dashStaminaCost * 0.65
  );
}
