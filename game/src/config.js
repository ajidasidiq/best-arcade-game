// Every tuning number and colour for Mothlight in one place. The garden is a fixed
// 1280x720 logical field; the renderer scales it to the window, so no rule below
// depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const LIVES = 3;

/** The moth: fast, light, and it steers toward where you point. */
export const MOTH = {
  radius: 16,
  accel: 2600,
  maxSpeed: 430,
  drag: 3.2,
  /** Seconds of flashing invulnerability after a spider hit. */
  invulnerable: 2.0,
  /** Seconds a web holds the moth at half speed. */
  webSlow: 1.2,
};

/** Glowing spores: the moth's food, and the whole scoring engine. */
export const SPORE = {
  radius: 9,
  /** Base points for one spore, before the combo multiplier. */
  points: 10,
  /** Seconds between one collect and the next before the combo chain breaks. */
  comboWindow: 2.5,
  /** The combo multiplier caps here (x8). */
  comboMax: 8,
  /** Spores alive at once, per wave, grows with the wave number. */
  baseCount: 7,
  perWave: 2,
  maxCount: 16,
  /** A spore fades out after this long if nobody eats it, then respawns elsewhere. */
  lifetime: 14,
};

/** A moonpetal: rare, golden, worth five spores, and it always blooms beside a spider. */
export const PETAL = {
  radius: 13,
  points: 50,
  /** Seconds between moonpetal blooms. */
  interval: 18,
  lifetime: 9,
};

/** Spiders: they drop in on silk threads, then crawl the garden floor and walls. */
export const SPIDER = {
  radius: 18,
  /** How many spiders hunt at once on wave 1, and how many each wave adds. */
  baseCount: 2,
  perWave: 1,
  maxCount: 9,
  dropSpeed: 150,
  crawlSpeed: 55,
  crawlPerWave: 9,
  maxCrawlSpeed: 165,
  /** A spider that close to the moth glows red: the eye stays on the nearest threat. */
  warnRadius: 170,
};

/** Sticky webs: patches that slow the moth and break its combo. */
export const WEB = {
  radius: 46,
  maxCount: 3,
};

/** One wave ends when the moth has eaten this many spores (plus 2 per wave). */
export const WAVE = {
  quotaBase: 12,
  quotaPerWave: 3,
  /** Seconds of calm between waves, with the wave banner on screen. */
  breather: 3,
  max: 99,
};

export const PALETTE = {
  night: '#0b1026',
  nightDeep: '#070a1a',
  moon: '#f5eeda',
  moonGlow: '#e8d98a',
  grass: '#122b1e',
  grassEdge: '#1d4a2c',
  star: '#cdd8ff',
  mothBody: '#2b2118',
  mothWing: '#ffd97a',
  mothWingEdge: '#ff9d45',
  mothGlow: '#ffe9a8',
  spore: '#7dffb0',
  sporeCore: '#eafff1',
  petal: '#ffd23e',
  petalCore: '#fff6c8',
  spider: '#c93b4e',
  spiderDark: '#7d1f2e',
  silk: '#9aa7c7',
  web: '#8fa3d9',
  danger: '#ff4d5e',
  panel: '#131a33',
  text: '#f2f4ff',
  muted: '#9aa3c7',
  gold: '#ffd23e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'mothlight.best';
