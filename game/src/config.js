// Gobble Bolt — core configuration, stage definitions, palette, and balance constants.

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const GOAL_DISTANCE = 900; // meters to burst through the Freedom Gate
export const MAX_LIVES = 3;

// Playable 2.5D track depth boundaries (vertical y-coordinates on canvas)
export const TRACK_TOP = 398;
export const TRACK_BOTTOM = 656;
export const TRACK_LANES = [436, 526, 616];

// Player horizontal freedom range on screen
export const TURKEY_MIN_X = 250;
export const TURKEY_HOME_X = 410;
export const TURKEY_MAX_X = 720;

// Physics and movement tuning
export const PHYSICS = {
  baseSpeed: 345,        // px/s world scroll speed at distance 0
  maxSpeed: 585,         // px/s world scroll speed near finish
  metersPerPixel: 0.042, // ~14.5-24.5 m/s -> ~44-50s full exhilarating run
  steerSpeedY: 450,      // responsive vertical lane steering
  steerSpeedX: 325,      // responsive forward/back sprint adjustment
  jumpVelocity: 745,     // crisp high arc to clear ovens & knives cleanly
  gravity: 1740,
  flutterGravity: 620,   // holding Space near apex gives gentle turkey wing-flutter
  dashDuration: 0.36,
  dashSpeedBonus: 265,
  dashCooldown: 2.0,
  dashStaminaCost: 100,
  staminaRegenPerSec: 40,
  cornStaminaGain: 24,
  invulnDuration: 1.65,
  hideCooldown: 1.5,
};

// Scoring constants
export const SCORING = {
  cornBase: 50,
  acornBonus: 200,
  nearMissBonus: 75,
  stageClearBonus: 300,
  lifeRemainingBonus: 250,
  comboWindow: 3.0,
  maxCombo: 6,
};

// Stage progression from Autumn Farmyard -> Harvest Barn -> Thanksgiving Kitchen
export const STAGES = [
  {
    id: 'farmyard',
    index: 0,
    name: 'Stage 1: Autumn Farmyard',
    shortName: 'FARMYARD',
    startDist: 0,
    endDist: 300,
    skyTop: '#311a34',
    skyMid: '#a43b2a',
    skyLow: '#f4a247',
    groundA: '#9f6a3c',
    groundB: '#8a5930',
    laneStripe: 'rgba(255, 224, 165, 0.22)',
    accent: '#f08a24',
    spawnInterval: 1.46,
    thrownKnifeChance: 0.24,
  },
  {
    id: 'barn',
    index: 1,
    name: 'Stage 2: Harvest Barn',
    shortName: 'HARVEST BARN',
    startDist: 300,
    endDist: 600,
    skyTop: '#2a160f',
    skyMid: '#5c2c16',
    skyLow: '#9c5222',
    groundA: '#7d502e',
    groundB: '#6a4224',
    laneStripe: 'rgba(255, 210, 140, 0.18)',
    accent: '#e6b13c',
    spawnInterval: 1.16,
    thrownKnifeChance: 0.38,
  },
  {
    id: 'kitchen',
    index: 2,
    name: 'Stage 3: Thanksgiving Kitchen',
    shortName: 'THE KITCHEN',
    startDist: 600,
    endDist: GOAL_DISTANCE,
    skyTop: '#3d1d17',
    skyMid: '#723221',
    skyLow: '#c26939',
    groundA: '#e4cfb4',
    groundB: '#b96945',
    laneStripe: 'rgba(65, 28, 16, 0.16)',
    accent: '#ff6e3a',
    spawnInterval: 0.94,
    thrownKnifeChance: 0.48,
  },
];

// Coherent autumn & Thanksgiving UI palette
export const PALETTE = {
  ink: '#221109',
  cream: '#fff5e1',
  parchment: '#f8e6c6',
  woodDark: '#3b1e10',
  woodMid: '#63341b',
  woodLight: '#8e4f28',
  gold: '#f7be38',
  amber: '#e87822',
  crimson: '#c93326',
  crimsonBright: '#f14b3c',
  sage: '#538a45',
  sageLight: '#76b95b',
  steel: '#dce5ed',
  steelDark: '#748494',
  ember: '#ff7b24',
};

export function getStageForDistance(distance) {
  for (let i = STAGES.length - 1; i >= 0; i--) {
    if (distance >= STAGES[i].startDist) return STAGES[i];
  }
  return STAGES[0];
}
