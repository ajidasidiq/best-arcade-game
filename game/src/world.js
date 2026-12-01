// The world: the whole game state and the one update step. The moth eats
// spores, chains them into a combo, dodges spiders, and finishes waves; a
// spider hit costs a life and the combo, and the third hit ends the game.
// Nothing here touches the DOM: the same step runs in the browser and in a
// headless playtest.
import { FIELD, LIVES, MOTH, PETAL, SPIDER, STEP, WAVE } from './config.js';
import { createMoth, moveMoth } from './moth.js';
import { agePantry, bloomPetal, createPantry, itemPoints, scatterWavePattern } from './spores.js';
import { addSpider, ageWebs, createHunters, leaveWeb, moveHunters, nearestSpider, spiderTarget } from './spiders.js';
import { quotaFor, waveBonus, waveName } from './waves.js';

export const EVENT_NONE = 0;
export const EVENT_EAT = 1;
export const EVENT_PETAL = 2;
export const EVENT_HIT = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;

/** A fresh world: wave one, three lives, a moth at the garden's centre. */
export function createWorld(random) {
  const world = {
    random,
    moth: createMoth(),
    pantry: createPantry(random, 1),
    hunters: createHunters(random, 1),
    wave: 1,
    score: 0,
    lives: LIVES,
    combo: 0,
    /** The best combo chain this game, shown on the game-over screen. */
    bestCombo: 0,
    comboTimer: 0,
    eatenThisWave: 0,
    /** Seconds until the next wave starts (0 while a wave is running). */
    breather: 0,
    /** Seconds since the game began, for bobs and glows. */
    time: 0,
    invulnerable: 0,
    /** Why the moth last lost a life, in plain words. */
    lastDeath: '',
    /** The wave banner's text, while it is on screen. */
    banner: '',
    bannerTimer: 0,
    /** Floating score popups: {x, y, text, age, colour}. */
    popups: [],
    /** Petals eaten this game. */
    petals: 0,
    /** Spiders dodged past the warning line: near misses pay a point each. */
    nearMisses: 0,
    /** Seconds until another near miss can pay. */
    nearMissTimer: 0,
  };
  world.banner = `Wave 1 — ${waveName(1)}`;
  world.bannerTimer = 2.5;
  return world;
}

/** Put the world back at the start of wave one, keeping nothing but the RNG. */
export function resetWorld(world) {
  const fresh = createWorld(world.random);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

function addPopup(world, x, y, text, colour) {
  world.popups.push({ x, y, text, colour, age: 0 });
  if (world.popups.length > 12) world.popups.shift();
}

/** Begin the next wave: new spiders, a fresh spore pattern, a banner. */
function startWave(world) {
  world.wave += 1;
  world.eatenThisWave = 0;
  world.breather = 0;
  while (world.hunters.spiders.length < spiderTarget(world.wave)) {
    addSpider(world.hunters, world.random, world.wave);
  }
  scatterWavePattern(world.pantry, world.random, world.wave);
  world.banner = `Wave ${world.wave} — ${waveName(world.wave)}`;
  world.bannerTimer = 2.5;
}

/** A spider hit: lose a life and the combo, flash invulnerable, say why. */
function takeHit(world, spider) {
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.invulnerable = MOTH.invulnerable;
  world.lastDeath = 'A spider caught you in the dark.';
  world.moth.x = FIELD.width / 2;
  world.moth.y = FIELD.height / 2;
  world.moth.vx = 0;
  world.moth.vy = 0;
  if (world.lives <= 0) return EVENT_OVER;
  return EVENT_HIT;
}

/**
 * Advance the world one fixed step. `steer` is the moth's steering vector;
 * `attract` is true while the title screen idles the garden behind it.
 * Returns a bitmask of EVENT_* flags.
 */
export function stepWorld(world, steer, attract, dt = STEP) {
  world.time += dt;
  let events = EVENT_NONE;

  // The banner and the popups fade on their own clock.
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  for (const popup of world.popups) popup.age += dt;
  world.popups = world.popups.filter((popup) => popup.age < 1.1);

  // The combo chain ticks down; when it lapses, the multiplier falls back to x1.
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.invulnerable > 0) world.invulnerable -= dt;

  // On the title screen the moth drifts and the garden lives, but nothing scores.
  if (attract) {
    moveMoth(world.moth, { x: Math.sin(world.time * 0.4) * 0.4, y: Math.cos(world.time * 0.3) * 0.3 }, dt);
    agePantry(world.pantry, world.random, world.wave, dt);
    moveHunters(world.hunters, world.random, world.moth, dt);
    return EVENT_NONE;
  }

  // Between waves the garden waits; the breather counts down to the next one.
  if (world.breather > 0) {
    world.breather -= dt;
    moveMoth(world.moth, steer, dt);
    if (world.breather <= 0) {
      startWave(world);
      events |= EVENT_WAVE;
    }
    return events;
  }

  moveMoth(world.moth, steer, dt);

  // A moonpetal blooms when its timer runs out, always beside a spider.
  const nearest = nearestSpider(world.hunters, world.moth);
  if (agePantry(world.pantry, world.random, world.wave, dt)) {
    bloomPetal(world.pantry, world.random, nearest.spider);
  }
  moveHunters(world.hunters, world.random, world.moth, dt);
  ageWebs(world.hunters, dt);

  // Webs slow the moth and break its combo: step in one and you feel it.
  for (const web of world.hunters.webs) {
    if (Math.hypot(world.moth.x - web.x, world.moth.y - web.y) < web.radius + 6) {
      if (world.moth.slowed <= 0 && world.combo > 0) {
        addPopup(world, world.moth.x, world.moth.y - 30, 'WEBBED!', '#8fa3d9');
      }
      world.moth.slowed = MOTH.webSlow;
      world.combo = 0;
      world.comboTimer = 0;
    }
  }

  // Eating: a spore or a petal within reach is gone, scored, and chained.
  for (const item of world.pantry.items) {
    if (!item.active) continue;
    const distance = Math.hypot(world.moth.x - item.x, world.moth.y - item.y);
    if (distance > MOTH.radius + (item.kind === 'petal' ? PETAL.radius : 9) + 4) continue;
    item.active = false;
    if (item.kind === 'petal') {
      world.score += PETAL.points;
      world.petals += 1;
      addPopup(world, item.x, item.y - 16, `+${PETAL.points} MOONPETAL`, '#ffd23e');
      events |= EVENT_PETAL;
    } else {
      world.combo = Math.min(world.combo + 1, 8);
      world.bestCombo = Math.max(world.bestCombo, world.combo);
      world.comboTimer = 2.5;
      const points = itemPoints(item, world.combo);
      world.score += points;
      world.eatenThisWave += 1;
      addPopup(world, item.x, item.y - 16, world.combo > 1 ? `+${points} x${world.combo}` : `+${points}`, '#7dffb0');
      events |= EVENT_EAT;
    }
  }
  world.pantry.items = world.pantry.items.filter((item) => item.active);

  // A spider brushing past at speed, inside the warning ring but not touching,
  // is a near miss: one point, at most once every two seconds.
  if (world.nearMissTimer > 0) world.nearMissTimer -= dt;
  if (nearest.spider && nearest.distance < SPIDER.warnRadius && nearest.distance > SPIDER.radius + MOTH.radius + 10) {
    const speed = Math.hypot(world.moth.vx, world.moth.vy);
    if (speed > 300 && world.invulnerable <= 0 && world.nearMissTimer <= 0) {
      world.nearMisses += 1;
      world.nearMissTimer = 2;
      world.score += 1;
      addPopup(world, world.moth.x, world.moth.y - 30, '+1 CLOSE!', '#ff9d45');
    }
  }

  // A spider touch costs a life — unless the moth is still flashing.
  if (world.invulnerable <= 0) {
    for (const spider of world.hunters.spiders) {
      if (!spider.active) continue;
      const distance = Math.hypot(world.moth.x - spider.x, world.moth.y - spider.y);
      if (distance < SPIDER.radius + MOTH.radius - 4) {
        leaveWeb(world.hunters, spider);
        events |= takeHit(world, spider);
        break;
      }
    }
  }
  if (events & EVENT_OVER) return events;

  // The wave is done when its spore quota is eaten: bonus, breather, banner.
  if (world.eatenThisWave >= quotaFor(world.wave)) {
    const bonus = waveBonus(world.wave, world.lives);
    world.score += bonus;
    addPopup(world, FIELD.width / 2, 200, `WAVE CLEAR  +${bonus}`, '#ffd23e');
    world.breather = WAVE.breather;
    events |= EVENT_WAVE;
  }
  return events;
}

/** The wave's progress as a fraction, for the progress bar under the score. */
export function waveProgress(world) {
  return Math.min(1, world.eatenThisWave / quotaFor(world.wave));
}

/** The combo multiplier shown beside the score (x1 when no chain is running). */
export function comboMultiplier(world) {
  return Math.max(1, world.combo);
}
