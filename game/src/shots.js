// The screenshot scenes behind ?shot=start|play|risk|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame. The play pilot steers toward
// the nearest spore and away from spiders; the end pilot is careless, so it is
// caught out once the garden fills with spiders, as a hurried player is.
import { STEP } from './config.js';
import { EVENT_OVER, resetWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const END_LIMIT_SECONDS = 600;

/** Steer toward `target` while keeping clear of any spider in the way. */
function steerToward(world, target, caution) {
  const moth = world.moth;
  let x = target.x - moth.x;
  let y = target.y - moth.y;
  const length = Math.hypot(x, y) || 1;
  x /= length;
  y /= length;
  for (const spider of world.hunters.spiders) {
    if (!spider.active) continue;
    const dx = moth.x - spider.x;
    const dy = moth.y - spider.y;
    const distance = Math.hypot(dx, dy);
    if (distance < caution && distance > 1) {
      const push = (caution - distance) / caution;
      x += (dx / distance) * push * 1.6;
      y += (dy / distance) * push * 1.6;
    }
  }
  const total = Math.hypot(x, y) || 1;
  return { x: x / total, y: y / total };
}

/** The nearest glowing thing worth eating, petals first. */
function nearestFood(world) {
  let best = null;
  let bestDistance = Infinity;
  for (const item of world.pantry.items) {
    if (!item.active) continue;
    const distance = Math.hypot(item.x - world.moth.x, item.y - world.moth.y)
      - (item.kind === 'petal' ? 500 : 0);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = item;
    }
  }
  return best;
}

/** A careful pilot: chase food, keep a wide berth around every spider. */
function carefulPilot(world) {
  const food = nearestFood(world);
  if (!food) return { x: 0, y: 0 };
  return steerToward(world, food, 150);
}

/** A careless pilot: chase food, but barely notice the spiders. */
function carelessPilot(world) {
  const food = nearestFood(world);
  if (!food) return { x: 0, y: 0 };
  return steerToward(world, food, 40);
}

/**
 * The risk pilot: when a moonpetal is blooming, circle it at a safe ring
 * (~180 px) instead of eating it — close enough to show the prize and the
 * spider guarding it — and otherwise play carefully. The frame is still the
 * real game, steered; the pilot only chooses where to fly.
 */
function riskPilot(world) {
  const petal = world.pantry.items.find((item) => item.active && item.kind === 'petal');
  if (!petal) return carefulPilot(world);
  const moth = world.moth;
  const dx = petal.x - moth.x;
  const dy = petal.y - moth.y;
  const distance = Math.hypot(dx, dy) || 1;
  if (distance > 280) return steerToward(world, petal, 150);
  // Orbit the petal: fly tangentially, drifting back to a 180 px ring.
  const ring = 180;
  const radial = ((ring - distance) / ring) * 1.4;
  const vx = -dy / distance + (dx / distance) * radial;
  const vy = dx / distance + (dy / distance) * radial;
  const length = Math.hypot(vx, vy) || 1;
  return steerToward(world, { x: moth.x + (vx / length) * 120, y: moth.y + (vy / length) * 120 }, 150);
}

/** Step the world forward for `seconds`, steered by `pilot`, and say if it ended. */
function playFor(world, seconds, pilot, stepFn) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    const events = stepFn(world, pilot(world), false, STEP);
    if (events & EVENT_OVER) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play, risk or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 * The risk scene runs longer so a golden moonpetal is blooming beside a
 * spider when the frame is taken.
 */
export function stageShot(name, world, stepFn) {
  resetWorld(world);
  if (name !== 'play' && name !== 'risk' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      stepFn(world, { x: 0, y: 0 }, true, STEP);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'risk') {
    // Play until a moonpetal is blooming with the moth circling it, however
    // long the wave breathers delay the bloom — at most two and a half minutes.
    for (let index = 0; index < 150 / STEP; index += 1) {
      const events = stepFn(world, riskPilot(world), false, STEP);
      if (events & EVENT_OVER) return { screen: SCREEN_OVER, best: world.score };
      const petal = world.pantry.items.find((item) => item.active && item.kind === 'petal');
      if (petal && Math.hypot(petal.x - world.moth.x, petal.y - world.moth.y) < 300) {
        return { screen: SCREEN_PLAY, best: world.score };
      }
    }
    return { screen: SCREEN_PLAY, best: world.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const pilot = name === 'end' ? carelessPilot : carefulPilot;
  const over = playFor(world, limit, pilot, stepFn);
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}
