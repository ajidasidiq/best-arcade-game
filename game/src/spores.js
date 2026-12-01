// Spores and moonpetals: what the moth eats, and what it is worth.
// Spores drift and bob where they bloom; a moonpetal blooms rarely, always
// within a spider's reach, and is worth five spores — the risk the scoring
// system pays for.
import { FIELD, PETAL, SPORE } from './config.js';
import { pick, range } from './random.js';

export const KIND_SPORE = 'spore';
export const KIND_PETAL = 'petal';

/** A random point in the garden, clear of the HUD strip at the top. */
function bloomSpot(random) {
  return { x: range(random, 50, FIELD.width - 50), y: range(random, 90, FIELD.height - 60) };
}

/** A fresh spore, bobbing where it bloomed. */
function makeSpore(random, id) {
  const spot = bloomSpot(random);
  return {
    id,
    kind: KIND_SPORE,
    x: spot.x,
    y: spot.y,
    baseY: spot.y,
    age: 0,
    lifetime: SPORE.lifetime,
    phase: random() * Math.PI * 2,
    active: true,
  };
}

/** A fresh moonpetal, blooming at `spot`. */
function makePetal(random, id, spot) {
  return {
    id,
    kind: KIND_PETAL,
    x: spot.x,
    y: spot.y,
    baseY: spot.y,
    age: 0,
    lifetime: PETAL.lifetime,
    phase: random() * Math.PI * 2,
    active: true,
  };
}

/** The garden's whole pantry: spores, the petal timer, and the next id. */
export function createPantry(random, wave) {
  const pantry = { items: [], nextId: 1, petalTimer: PETAL.interval * 0.6 };
  const count = Math.min(SPORE.baseCount + (wave - 1) * SPORE.perWave, SPORE.maxCount);
  for (let i = 0; i < count; i += 1) pantry.items.push(makeSpore(random, pantry.nextId++));
  return pantry;
}

/** How many spores the garden should hold on this wave. */
export function sporeTarget(wave) {
  return Math.min(SPORE.baseCount + (wave - 1) * SPORE.perWave, SPORE.maxCount);
}

/** A moonpetal blooms near a hunting spider: the risk is the point. */
export function bloomPetal(pantry, random, near) {
  const spot = near
    ? {
        x: Math.min(FIELD.width - 50, Math.max(50, near.x + range(random, -130, 130))),
        y: Math.min(FIELD.height - 60, Math.max(100, near.y + range(random, -110, 110))),
      }
    : bloomSpot(random);
  pantry.items.push(makePetal(random, pantry.nextId++, spot));
}

/**
 * Age every spore and petal one step; old ones fade and bloom again elsewhere,
 * and the petal timer counts down to the next bloom. Returns true when a petal
 * is due and no petal is alive yet.
 */
export function agePantry(pantry, random, wave, dt) {
  for (const item of pantry.items) {
    if (!item.active) continue;
    item.age += dt;
    if (item.age >= item.lifetime) {
      item.active = false;
    }
  }
  pantry.items = pantry.items.filter((item) => item.active);
  const spores = pantry.items.filter((item) => item.kind === KIND_SPORE).length;
  for (let i = spores; i < sporeTarget(wave); i += 1) {
    pantry.items.push(makeSpore(random, pantry.nextId++));
  }
  pantry.petalTimer -= dt;
  const petalAlive = pantry.items.some((item) => item.kind === KIND_PETAL);
  if (pantry.petalTimer <= 0 && !petalAlive) {
    pantry.petalTimer = PETAL.interval;
    return true;
  }
  return false;
}

/**
 * Scatter a fresh pattern of spores for a new wave: a ring, an arc, a stream
 * or a loose drift, so each wave reads differently at a glance.
 */
export function scatterWavePattern(pantry, random, wave) {
  const pattern = pick(random, ['ring', 'arc', 'stream', 'drift']);
  const centre = { x: range(random, 320, FIELD.width - 320), y: range(random, 220, FIELD.height - 200) };
  const count = Math.min(4 + wave, 9);
  for (let i = 0; i < count; i += 1) {
    let x = centre.x;
    let y = centre.y;
    if (pattern === 'ring') {
      const angle = (i / count) * Math.PI * 2;
      x = centre.x + Math.cos(angle) * 150;
      y = centre.y + Math.sin(angle) * 110;
    } else if (pattern === 'arc') {
      const angle = Math.PI * (0.15 + (0.7 * i) / Math.max(1, count - 1));
      x = centre.x + Math.cos(angle) * 190;
      y = centre.y - Math.sin(angle) * 130;
    } else if (pattern === 'stream') {
      x = centre.x + (i - count / 2) * 64;
      y = centre.y + Math.sin(i * 1.1) * 46;
    } else {
      x = range(random, 60, FIELD.width - 60);
      y = range(random, 100, FIELD.height - 70);
    }
    const fresh = makeSpore(random, pantry.nextId++);
    fresh.x = Math.min(FIELD.width - 40, Math.max(40, x));
    fresh.y = Math.min(FIELD.height - 40, Math.max(90, y));
    fresh.baseY = fresh.y;
    pantry.items.push(fresh);
  }
  return pattern;
}

/** The vertical bob of a spore or petal at this moment. */
export function bobOffset(item, time) {
  return Math.sin(time * 1.7 + item.phase) * 5;
}

/** Points for eating `item` at this combo multiplier. */
export function itemPoints(item, combo) {
  if (item.kind === KIND_PETAL) return PETAL.points;
  return SPORE.points * combo;
}

/** How many spores the moth still has to eat to finish this wave. */
export function waveQuota(wave) {
  return 12 + (wave - 1) * 3;
}
